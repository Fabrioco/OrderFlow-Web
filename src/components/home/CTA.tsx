import { CaretRightIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { getWhatsAppUrl } from "@/constants/contact";

export function CTA() {
  return (
    <section className="py-40 px-6 text-center relative">
      <div className="relative z-10">
        <h2 className="text-4xl md:text-6xl font-bold mb-10 tracking-tight text-text">
          Comece a receber pedidos <br /> hoje.
        </h2>
        <Link
          href="/register"
          className="group px-8 sm:px-12 py-4 sm:py-5 w-fit max-w-full rounded-2xl text-lg sm:text-xl font-bold bg-linear-to-r from-[#C084FC] to-accent hover:shadow-[0_0_40px_rgba(139,92,246,0.4)] transition-all flex items-center gap-3 mx-auto text-menu-text"
        >
          Testar grátis por 14 dias
          <CaretRightIcon
            size={24}
            weight="bold"
            className="group-hover:translate-x-1 transition-transform"
          />
        </Link>
        <p className="mt-6 text-text-secondary text-sm font-medium">
          Teste grátis por 14 dias. Sem cartão de crédito.
        </p>
        <p className="mt-3 text-sm">
          <a
            href={getWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center min-h-11 px-2 text-accent-hover font-medium hover:underline"
          >
            Prefere conversar? Fale no WhatsApp
          </a>
        </p>
      </div>
    </section>
  );
}
