import {
  ChartBarIcon,
  SquaresFourIcon,
  TimerIcon,
} from "@phosphor-icons/react";
import { FeatureCard } from "./FeatureCard";

export function FeaturesGrid() {
  return (
    <section
      className="py-24 px-6 max-w-6xl mx-auto scroll-mt-24"
      id="features"
    >
      <div className="text-center mb-14">
        <span className="text-[10px] uppercase tracking-[0.3em] font-black text-accent-hover">
          Soluções
        </span>
        <h2 className="text-4xl md:text-5xl font-bold mt-4 tracking-tight text-text">
          O essencial para o seu dia a dia.
        </h2>
      </div>

      <div className="grid gap-2 md:grid-cols-2 md:gap-x-8">
        <FeatureCard
          icon={<TimerIcon size={24} weight="duotone" />}
          title="Pedidos em tempo real"
          desc="Veja cada pedido chegar e acompanhe do preparo até a entrega."
        />
        <FeatureCard
          icon={<SquaresFourIcon size={24} weight="duotone" />}
          title="Cardápio fácil de editar"
          desc="Mude preço, foto e disponibilidade em segundos."
        />
        <div className="md:col-span-2">
          <FeatureCard
            icon={<ChartBarIcon size={24} weight="duotone" />}
            title="Os números do seu dia"
            desc="Faturamento, pratos mais vendidos e ticket médio direto no painel."
          />
        </div>
      </div>
    </section>
  );
}
