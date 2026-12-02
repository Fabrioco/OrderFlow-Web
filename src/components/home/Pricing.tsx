import { PricingCard } from "./PricingCard";

export function PricingGrid() {
  return (
    <section
      id="precos"
      className="py-24 px-6 relative scroll-mt-24"
    >
      <div className="text-center mb-16">
        <span className="text-[10px] uppercase tracking-[0.3em] font-black text-accent-hover">
          Preço
        </span>
        <h2 className="text-4xl md:text-5xl font-bold mt-4 tracking-tight text-text">
          Um plano simples, sem surpresa.
        </h2>
      </div>

      <div className="max-w-md mx-auto">
        <PricingCard
          title="Essencial"
          price="29,90"
          highlighted
          features={[
            "14 dias grátis sem cartão",
            "Sem taxa por pedido",
            "Sem fidelidade",
            "Pedidos em tempo real",
            "Cardápio digital",
            "Métricas",
          ]}
          buttonText="Testar grátis por 14 dias"
        />
      </div>
    </section>
  );
}
