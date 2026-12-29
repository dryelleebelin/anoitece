"use client";

/** Último recurso: nem o layout abriu, então não há folha de estilo nem fonte da loja. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          padding: "12vh 24px",
          background: "#bda6d6",
          color: "#1d1230",
          font: "18px/1.5 system-ui, sans-serif",
        }}
      >
        <title>A página não abriu | Anoitece</title>
        <main>
          <h1 style={{ margin: 0, font: "400 48px/1 serif" }}>A página não abriu</h1>
          <p style={{ margin: "20px 0 28px" }}>
            A falha é nossa, e sua sacola continua guardada. Tente de novo em instantes.
          </p>
          <button
            type="button"
            onClick={retry}
            style={{
              minHeight: 58,
              padding: "0 28px",
              border: 0,
              borderRadius: 99,
              background: "#1d1230",
              color: "#bda6d6",
              font: "inherit",
              cursor: "pointer",
            }}
          >
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
