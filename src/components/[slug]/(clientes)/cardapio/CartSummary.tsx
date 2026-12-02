import { ArrowRightIcon, ShoppingBagIcon } from "@phosphor-icons/react";

export function CartSummary({
  cartCount,
  cartTotal,
  openCart,
  primary_color,
  button_text_color,
}: {
  cartCount: number;
  cartTotal: number;
  openCart: () => void;
  primary_color: string;
  button_text_color: string;
}) {
  const accent = primary_color || "#F59A15";
  const textOnAccent = button_text_color || "#17110D";

  return (
    <div className="fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2">
      <button
        type="button"
        onClick={openCart}
        className="menu-reveal flex min-h-16 w-full items-center justify-between gap-3 rounded-[1.4rem] border border-white/10 px-5 py-3 text-left transition-all active:scale-[0.97] sm:px-6"
        style={{
          backgroundColor: accent,
          color: textOnAccent,
          boxShadow: `0 20px 55px ${accent}55`,
        }}
      >
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-black/10">
            <ShoppingBagIcon size={23} weight="fill" />

            <span
              className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-black"
              style={{ backgroundColor: textOnAccent, color: accent }}
            >
              {cartCount}
            </span>
          </div>

          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] opacity-70">
              {cartCount} {cartCount === 1 ? "item" : "itens"}
            </span>
            <span className="block text-sm font-extrabold uppercase tracking-wider">
              Ver sacola
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="text-base font-extrabold sm:text-lg">
            {cartTotal.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </span>

          <ArrowRightIcon size={18} weight="bold" />
        </div>
      </button>
    </div>
  );
}
