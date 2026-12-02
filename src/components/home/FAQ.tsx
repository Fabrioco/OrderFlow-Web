import { CaretDownIcon } from "@phosphor-icons/react";
import {
  CONTACT_EMAIL,
  INSTAGRAM_HANDLE,
  INSTAGRAM_URL,
  getWhatsAppUrl,
} from "@/constants/contact";

const FAQ_ITEMS = [
  {
    question: "Preciso de cartão para testar?",
    answer: "Não. São 14 dias grátis, sem cartão de crédito.",
  },
  {
    question: "Existe taxa por pedido?",
    answer:
      "Não cobramos comissão sobre os seus pedidos. Você paga apenas R$ 29,90/mês pelo plano Essencial.",
  },
  {
    question: "E a taxa do Pix ou do cartão?",
    // TODO(confirmar com o dono)
    answer:
      "Se você usar um meio de pagamento online, a taxa dele (Pix, cartão etc.) é cobrada pelo próprio meio de pagamento, não pelo The Order Flow.",
  },
  {
    question: "Posso cancelar quando quiser?",
    answer: "Sim. Não há fidelidade, cancele quando quiser.",
  },
  {
    question: "Funciona no celular?",
    answer:
      "Sim. O painel e o cardápio funcionam no navegador do celular, do tablet e do computador.",
  },
  {
    question: "Como falo com vocês?",
    answer: (
      <>
        Pelo{" "}
        <a
          href={getWhatsAppUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent-hover font-medium hover:underline"
        >
          WhatsApp
        </a>
        , pelo e-mail{" "}
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="text-accent-hover font-medium hover:underline"
        >
          {CONTACT_EMAIL}
        </a>{" "}
        ou pelo Instagram{" "}
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent-hover font-medium hover:underline"
        >
          {INSTAGRAM_HANDLE}
        </a>
        .
      </>
    ),
  },
];

export function FAQ() {
  return (
    <section id="faq" className="py-24 px-6 max-w-3xl mx-auto scroll-mt-24">
      <div className="text-center mb-14">
        <span className="text-[10px] uppercase tracking-[0.3em] font-black text-accent-hover">
          Perguntas frequentes
        </span>
        <h2 className="text-4xl md:text-5xl font-bold mt-4 tracking-tight text-text">
          Dúvidas? A gente responde.
        </h2>
      </div>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item) => (
          <details
            key={item.question}
            className="group rounded-2xl border border-border bg-surface overflow-hidden"
          >
            <summary className="flex items-center justify-between gap-4 p-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
              <span className="font-bold text-text">{item.question}</span>
              <CaretDownIcon
                size={18}
                weight="bold"
                className="shrink-0 text-accent transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="px-5 pb-5 text-sm text-text/85 leading-relaxed">
              {item.answer}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
