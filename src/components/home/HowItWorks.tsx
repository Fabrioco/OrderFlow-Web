import {
  SquaresFourIcon,
  TimerIcon,
  UserPlusIcon,
} from "@phosphor-icons/react";

const STEPS = [
  {
    title: "Crie sua conta (sem cartão)",
    description: "Teste grátis por 14 dias, sem cartão de crédito.",
    icon: <UserPlusIcon size={24} weight="duotone" />,
  },
  {
    title: "Monte seu cardápio",
    description:
      "Cadastre produtos e edite preço, foto e disponibilidade quando quiser.",
    icon: <SquaresFourIcon size={24} weight="duotone" />,
  },
  {
    title: "Receba pedidos em tempo real",
    description: "Acompanhe cada pedido do preparo até a entrega.",
    icon: <TimerIcon size={24} weight="duotone" />,
  },
];

export function HowItWorks() {
  return (
    <section
      id="como-funciona"
      className="py-24 px-6 max-w-6xl mx-auto scroll-mt-24"
    >
      <div className="text-center mb-14">
        <span className="text-[10px] uppercase tracking-[0.3em] font-black text-accent-hover">
          Como funciona
        </span>
        <h2 className="text-4xl md:text-5xl font-bold mt-4 tracking-tight text-text">
          Do cadastro ao primeiro pedido.
        </h2>
      </div>

      <ol className="grid md:grid-cols-3 gap-6">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className="p-8 rounded-2xl border border-border bg-surface"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                {step.icon}
              </div>
              <span
                aria-hidden="true"
                className="text-4xl font-black text-accent-hover"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
            </div>
            <h3 className="text-xl font-bold mb-2 text-text">{step.title}</h3>
            <p className="text-text/85 leading-relaxed text-sm">
              {step.description}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
