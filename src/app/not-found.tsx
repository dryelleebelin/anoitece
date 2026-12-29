import type { Metadata } from "next";
import Link from "next/link";
import { LampPage } from "@/features/lamp-page/lamp-page";
import action from "@/styles/action.module.css";

export const metadata: Metadata = { title: "Página não encontrada | Anoitece" };

export default function NotFound() {
  return (
    <LampPage
      title="Página não encontrada"
      text="O endereço pode estar errado, ou a peça saiu do catálogo."
      actions={
        <Link className={action.action} href="/">
          Ir para a loja
        </Link>
      }
    />
  );
}
