import Link from "next/link";
import { getWhatsAppUrl } from "@/constants/contact";
import { DashboardDemo } from "./DashboardDemo";

export function Hero() {
  return (
    <section
      className="pt-44 pb-20 px-6 text-center max-w-5xl mx-auto relative"
      id="hero"
    >
      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-accent/40 bg-accent/10 text-sm md:text-base tracking-[0.18em] font-bold text-text mb-8">
        <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
        14 dias grátis · sem cartão
      </div>

      <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight mb-8 leading-[1.1]">
        Receba os pedidos da sua lanchonete em{" "}
        <span className="text-gradient">tempo real</span>, sem pagar taxa por
        pedido.
      </h1>

      <p className="text-text/85 text-lg md:text-xl max-w-2xl mx-auto mb-12 leading-relaxed">
        Cardápio digital, pedidos e métricas no mesmo painel. A partir de R$
        29,90/mês, sem fidelidade.
      </p>

      <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
        <Link
          href="/register"
          prefetch
          className="w-full sm:w-auto px-8 py-4 rounded-xl font-bold text-lg bg-linear-to-br from-[#C084FC] to-accent hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-accent/20 text-menu-text"
        >
          Testar grátis por 14 dias
        </Link>
        <a
          href={getWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 rounded-xl font-bold text-lg border border-success/40 bg-surface hover:border-success/70 hover:bg-success/10 transition-all text-text"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
            className="h-5 w-5 shrink-0 fill-current text-success"
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
          </svg>
          Falar no WhatsApp
        </a>
      </div>

      <p className="mt-6 text-text-secondary text-sm font-medium">
        Sem cartão de crédito. Cancele quando quiser.
      </p>

      <div className="mt-24">
        <p className="sr-only">
          Demonstração animada do painel de pedidos.
        </p>
        <DashboardDemo />
      </div>
    </section>
  );
}
