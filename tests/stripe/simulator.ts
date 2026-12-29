import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { closedPage, payPage, type PayItem } from "./pay-page";
import { type FakeSession, signedEvent, SIMULATOR } from "./sessions";

/**
 * Faz o papel da Stripe nos testes, sem conta nem internet: abre, consulta e encerra
 * sessões, mostra uma página de pagamento e avisa a loja com eventos assinados.
 * Não substitui o teste com a Stripe de verdade, em modo de teste.
 */
const readBody = async (request: IncomingMessage) => {
  let body = "";
  for await (const chunk of request) body += String(chunk);
  return new URLSearchParams(body);
};

function itemsOf(form: URLSearchParams) {
  const items: PayItem[] = [];
  for (let i = 0; form.has(`line_items[${i}][quantity]`); i++) {
    const item = `line_items[${i}]`;
    if (form.get(`${item}[price_data][currency]`) !== "brl") throw new Error("Moeda inesperada");
    items.push({
      name: form.get(`${item}[price_data][product_data][name]`) ?? "",
      // "Luz de 2700 K. Marca fictícia..." fica só com a luz.
      detail:
        (form.get(`${item}[price_data][product_data][description]`) ?? "").split(".")[0] ?? "",
      quantity: Number(form.get(`${item}[quantity]`)),
      unitCents: Number(form.get(`${item}[price_data][unit_amount]`)),
    });
  }
  return items;
}

/**
 * O simulador guarda tudo na memória, e a Stripe nunca esquece uma sessão. O que veio de
 * uma execução anterior conta como expirado, para a loja abrir outra cobrança.
 */
const forgottenSession = (id: string): FakeSession => ({
  id,
  object: "checkout.session",
  amount_total: null,
  client_reference_id: null,
  currency: "brl",
  livemode: false,
  payment_status: "unpaid",
  status: "expired",
  success_url: null,
  cancel_url: null,
  url: null,
});

export function startSimulator(port: number, webhookUrl?: string): Promise<Server> {
  const sessions = new Map<string, FakeSession>();
  const itemsBySession = new Map<string, PayItem[]>();
  const byKey = new Map<string, string>();

  const notify = async (type: string, session: FakeSession) => {
    if (!webhookUrl) return;
    const { body, signature } = signedEvent(type, session);
    await fetch(webhookUrl, { method: "POST", body, headers: { "stripe-signature": signature } });
  };

  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? "/", SIMULATOR.url);
    if (pathname === "/favicon.ico") return response.writeHead(204).end();
    const json = (status: number, value: unknown) =>
      response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(value));
    const refuse = (message: string, status = 400) =>
      json(status, { error: { type: "invalid_request_error", message } });
    const form = request.method === "POST" ? await readBody(request) : new URLSearchParams();

    const [, area, id = ""] = /^\/(pagar|confirmar)\/([\w-]+)$/.exec(pathname) ?? [];
    if (area) {
      const session = sessions.get(id) ?? forgottenSession(id);
      if (area === "confirmar" && session.status === "complete") {
        session.payment_status = "paid";
        await notify("checkout.session.async_payment_succeeded", session);
        return json(200, {});
      }
      const items = itemsBySession.get(id) ?? [];
      const end = form.get("fim");
      if (!end || end === "recusado" || session.status !== "open") {
        return response
          .writeHead(200, { "content-type": "text/html; charset=utf-8" })
          .end(
            session.status === "open"
              ? payPage(session, items, end === "recusado")
              : closedPage(session, items),
          );
      }
      Object.assign(session, { status: "complete", url: null });
      if (end !== "processando") session.payment_status = "paid";
      if (end !== "sem-aviso") await notify("checkout.session.completed", session);
      return response.writeHead(303, { location: session.success_url ?? "/" }).end();
    }

    if (request.headers.authorization !== `Bearer ${SIMULATOR.secretKey}`) {
      return refuse("Chave inválida", 401);
    }
    const [, sessionId, action] =
      /^\/v1\/checkout\/sessions(?:\/([\w-]+))?(\/expire)?$/.exec(pathname) ?? [];

    if (!sessionId) {
      if (form.get("allowed_payment_method_types[0]") !== "card") return refuse("Só cartão");
      const key = String(request.headers["idempotency-key"]);
      const repeated = sessions.get(byKey.get(key) ?? "");
      if (repeated) return json(200, repeated);
      const newId = `cs_test_${randomUUID()}`;
      const items = itemsOf(form);
      const session: FakeSession = {
        id: newId,
        object: "checkout.session",
        amount_total: items.reduce((total, item) => total + item.quantity * item.unitCents, 0),
        client_reference_id: form.get("client_reference_id"),
        currency: "brl",
        livemode: false,
        payment_status: "unpaid",
        status: "open",
        success_url: form.get("success_url"),
        cancel_url: form.get("cancel_url"),
        url: `http://${request.headers.host}/pagar/${newId}`,
      };
      sessions.set(newId, session);
      itemsBySession.set(newId, items);
      byKey.set(key, newId);
      return json(200, session);
    }

    const session = sessions.get(sessionId) ?? forgottenSession(sessionId);
    if (action) {
      if (session.status !== "open") return refuse("Só dá para encerrar uma sessão aberta");
      Object.assign(session, { status: "expired", url: null });
      void notify("checkout.session.expired", session);
    }
    return json(200, session);
  });

  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}
