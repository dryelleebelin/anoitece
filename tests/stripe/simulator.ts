import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type Server } from "node:http";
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

function totalOf(form: URLSearchParams) {
  let total = 0;
  for (let i = 0; form.has(`line_items[${i}][quantity]`); i++) {
    const item = `line_items[${i}]`;
    if (form.get(`${item}[price_data][currency]`) !== "brl") throw new Error("Moeda inesperada");
    total +=
      Number(form.get(`${item}[quantity]`)) * Number(form.get(`${item}[price_data][unit_amount]`));
  }
  return total;
}

const payPage = ({ amount_total, cancel_url }: FakeSession, declined: boolean) => `<!doctype html>
<html lang="pt-BR"><meta charset="utf-8"><title>Simulador de pagamento</title>
<h1>Simulador de pagamento</h1><p id="total">${amount_total}</p>
${declined ? '<p role="alert">Seu cartão foi recusado.</p>' : ""}
<form method="post">
<button name="fim" value="pago">Pagar</button>
<button name="fim" value="sem-aviso">Pagar sem avisar a loja</button>
<button name="fim" value="processando">Deixar em processamento</button>
<button name="fim" value="recusado">Usar cartão recusado</button>
</form><a href="${cancel_url}">Voltar</a></html>`;

export function startSimulator(port: number, webhookUrl?: string): Promise<Server> {
  const sessions = new Map<string, FakeSession>();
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
      const session = sessions.get(id);
      if (!session) return refuse("Sessão desconhecida", 404);
      if (area === "confirmar") {
        session.payment_status = "paid";
        await notify("checkout.session.async_payment_succeeded", session);
        return json(200, {});
      }
      const end = form.get("fim");
      if (!end || end === "recusado" || session.status !== "open") {
        return response
          .writeHead(200, { "content-type": "text/html; charset=utf-8" })
          .end(
            session.status === "open"
              ? payPage(session, end === "recusado")
              : "<!doctype html><title>Simulador</title>Sessão encerrada",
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
      const session: FakeSession = {
        id: newId,
        object: "checkout.session",
        amount_total: totalOf(form),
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
      byKey.set(key, newId);
      return json(200, session);
    }

    const session = sessions.get(sessionId);
    if (!session) return refuse("Sessão desconhecida", 404);
    if (action) {
      if (session.status !== "open") return refuse("Só dá para encerrar uma sessão aberta");
      Object.assign(session, { status: "expired", url: null });
      void notify("checkout.session.expired", session);
    }
    return json(200, session);
  });

  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}
