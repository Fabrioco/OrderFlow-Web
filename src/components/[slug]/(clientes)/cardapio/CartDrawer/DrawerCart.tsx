import { CartItem, Step } from "@/types/supabase";
import { ArrowRightIcon, MinusIcon, PlusIcon } from "@phosphor-icons/react";

export default function DrawerCart({
  cart,
  removeFromCart,
  setStep,
  cartTotal,
  addToCart,
  primary_color,
  button_text_color,
}: {
  setStep: (step: Step) => void;
  cart: CartItem[];
  removeFromCart: (id: string) => void;
  cartTotal: number;
  addToCart: (item: CartItem) => void;
  primary_color?: string;
  button_text_color?: string;
}) {
  const accent = primary_color || "#F59A15";
  const textOnAccent = button_text_color || "#17110D";

  return (
    <>
      <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        {cart.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-bold text-menu-text">Sua sacola está vazia</p>
            <p className="mt-1 text-xs text-menu-text-secondary">
              Adicione itens do cardápio para continuar.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {cart.map((item) => {
              const addonsTotal = item.selected_addons.reduce(
                (sum, addon) => sum + Number(addon.price),
                0,
              );
              const lineTotal = (Number(item.price) + addonsTotal) * item.quantity;

              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-menu-border/50 bg-menu-surface-deep/60 p-3"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-menu-surface text-2xl">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      item.categories?.emoji || "🍽️"
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm font-extrabold tracking-tight text-menu-text">
                      {item.name}
                    </h4>

                    {item.selected_addons.length > 0 && (
                      <p className="mt-0.5 line-clamp-1 text-[10px] text-menu-text-secondary">
                        + {item.selected_addons.map((addon) => addon.name).join(", ")}
                      </p>
                    )}

                    <p className="mt-1 text-sm font-extrabold" style={{ color: accent }}>
                      {lineTotal.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1 rounded-xl border border-menu-border/60 bg-menu-surface p-1">
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Remover uma unidade de ${item.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-menu-surface-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
                      style={{ color: accent }}
                    >
                      <MinusIcon size={13} weight="bold" />
                    </button>

                    <span className="w-5 text-center text-xs font-extrabold">
                      {item.quantity}
                    </span>

                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      aria-label={`Adicionar uma unidade de ${item.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg transition hover:bg-menu-surface-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
                      style={{ color: accent }}
                    >
                      <PlusIcon size={13} weight="bold" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="shrink-0 space-y-4 border-t border-menu-border/40 bg-menu-footer px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-6">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-menu-text-secondary">
            Subtotal
          </span>

          <span className="text-base font-extrabold text-menu-text">
            {cartTotal.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setStep("info")}
          className="flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl text-sm font-extrabold uppercase tracking-wider transition-all hover:brightness-110 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
          style={{
            backgroundColor: accent,
            color: textOnAccent,
            boxShadow: `0 10px 30px ${accent}40`,
          }}
        >
          Continuar <ArrowRightIcon size={18} weight="bold" />
        </button>
      </div>
    </>
  );
}
