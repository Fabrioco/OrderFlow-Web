import { Addon, Product } from "@/types/supabase";
import { CheckCircleIcon, XIcon } from "@phosphor-icons/react";
import { Dispatch, SetStateAction } from "react";

export default function CustomizeModal({
  customizingProduct,
  setCustomizingProduct,
  addons,
  selectedAddons,
  setSelectedAddons,
  confirmAddToCart,
  button_text_color,
  primary_color,
}: {
  customizingProduct: Product | null;
  setCustomizingProduct: (product: Product | null) => void;
  addons: Addon[];
  selectedAddons: Addon[];
  setSelectedAddons: Dispatch<SetStateAction<Addon[]>>;
  confirmAddToCart: () => void;
  button_text_color?: string;
  primary_color?: string;
}) {
  const brand = primary_color || "#F59A15";
  const brandText = button_text_color || "#17110D";
  const total =
    Number(customizingProduct?.price) +
    selectedAddons.reduce((acc, addon) => acc + Number(addon.price), 0);

  return (
    <div className="fixed inset-x-0 top-0 bottom-[var(--menu-bottom-nav-height)] z-[80] flex items-end justify-center px-3 py-3 sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={() => setCustomizingProduct(null)}
      />

      <div className="menu-fade relative flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-[2rem] border border-menu-border/60 bg-menu-surface shadow-2xl">
        <div className="relative shrink-0 overflow-hidden">
          <div className="relative h-28 w-full sm:h-36">
            {customizingProduct?.image_url ? (
              <img
                src={customizingProduct.image_url}
                alt={customizingProduct.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-5xl"
                style={{
                  background: `linear-gradient(135deg, ${brand}35, var(--color-menu-surface-deep))`,
                }}
              >
                {customizingProduct?.categories?.emoji || "🍽️"}
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-menu-surface via-menu-surface/20 to-black/30" />

            <button
              type="button"
              onClick={() => setCustomizingProduct(null)}
              aria-label="Fechar adicionais"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur transition hover:bg-black/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <XIcon size={17} weight="bold" />
            </button>
          </div>

          <div className="relative -mt-6 px-5 sm:px-6">
            <h3 className="line-clamp-2 text-xl font-extrabold tracking-tight text-menu-text">
              {customizingProduct?.name}
            </h3>
            <p className="mt-1 text-xs text-menu-text-secondary">
              Escolha os adicionais para montar do seu jeito.
            </p>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4 sm:px-6">
          {addons.length === 0 ? (
            <p className="py-8 text-center text-sm text-menu-text-secondary">
              Nenhum adicional disponível.
            </p>
          ) : (
            addons.map((addon) => {
              const isSelected = selectedAddons.some(
                (item) => item.id === addon.id,
              );

              return (
                <button
                  type="button"
                  key={addon.id}
                  onClick={() => {
                    setSelectedAddons((prev) =>
                      isSelected
                        ? prev.filter((item) => item.id !== addon.id)
                        : [...prev, addon],
                    );
                  }}
                  className={`flex w-full items-center justify-between gap-4 rounded-2xl border-2 p-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70 ${
                    isSelected
                      ? "border-transparent"
                      : "border-menu-border/50 bg-menu-surface-deep/60 hover:border-menu-border"
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: brand,
                          backgroundColor: `${brand}14`,
                        }
                      : undefined
                  }
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-bold text-menu-text">
                      {addon.name}
                    </span>
                    <span
                      className="mt-0.5 text-xs font-extrabold"
                      style={{ color: brand }}
                    >
                      +{" "}
                      {Number(addon.price).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </span>
                  </div>

                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-all ${
                      isSelected ? "" : "border-menu-border"
                    }`}
                    style={
                      isSelected
                        ? {
                            backgroundColor: brand,
                            borderColor: brand,
                          }
                        : undefined
                    }
                  >
                    {isSelected && (
                      <CheckCircleIcon
                        size={16}
                        weight="fill"
                        style={{ color: brandText }}
                      />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="shrink-0 border-t border-menu-border/50 bg-menu-footer p-4 sm:p-5">
          <button
            type="button"
            onClick={confirmAddToCart}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold uppercase tracking-wider transition-all hover:brightness-110 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
            style={{
              backgroundColor: brand,
              color: brandText,
              boxShadow: `0 10px 30px ${brand}35`,
            }}
          >
            Adicionar à sacola
            <span className="opacity-50">•</span>
            {total.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </button>
        </div>
      </div>
    </div>
  );
}
