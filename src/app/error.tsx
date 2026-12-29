"use client";

import { LampPage } from "@/features/lamp-page/lamp-page";
import action from "@/styles/action.module.css";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <>
      <title>A página não abriu | Anoitece</title>
      <LampPage
        title="A página não abriu"
        text="A falha é nossa, e sua sacola continua guardada. Tente de novo em instantes."
        actions={
          <button type="button" className={action.action} onClick={retry}>
            Tentar de novo
          </button>
        }
      />
    </>
  );
}
