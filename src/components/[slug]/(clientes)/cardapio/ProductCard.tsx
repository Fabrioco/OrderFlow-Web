import { useState } from "react";
import { Product, Tenant } from "@/types/supabase";
import { PlusIcon } from "@phosphor-icons/react";

export function ProductCard({
  product,
  tenant,
  handleProductClick,
}: {
  product: Product;
  tenant: Tenant;
  handleProductClick: (product: Product) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const brand = tenant.primary_color || "#F59A15";
  const brandText = tenant.button_text_color || "#17110D";

  return (
    <button
      type="button"
      onClick={() => {
        if (!tenant.is_open) return;
        handleProductClick(product);
      }}
      disabled={!tenant.is_open}
      className="group flex h-full w-full flex-col overflow-hidden rounded-[1.75rem] border border-menu-border/60 bg-menu-surface text-left shadow-[0_18px_45px_-30px_rgba(0,0,0,0.9)] transition-all duration-300 hover:-translate-y-1 hover:border-menu-accent/40 hover:shadow-[0_24px_55px_-30px_rgba(0,0,0,0.95)] focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-menu-surface-deep">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center text-5xl"
            style={{
              background: `linear-gradient(135deg, ${brand}22, var(--color-menu-surface-deep))`,
            }}
          >
            {product.categories?.emoji || "🍽️"}
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

        {product.categories?.name && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-md">
            {product.categories.emoji && <span>{product.categories.emoji}</span>}
            {product.categories.name}
          </span>
        )}

        {!tenant.is_open && (
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
            Indisponível
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="line-clamp-2 text-base font-extrabold leading-tight tracking-tight text-menu-text transition-colors group-hover:text-menu-accent">
          {product.name}
        </h3>

        {product.description && (
          <>
            <p
              className={`mt-1.5 text-xs leading-relaxed text-menu-text-secondary ${
                expanded ? "" : "line-clamp-2"
              }`}
            >
              {product.description}
            </p>

            {product.description.length > 80 && (
              <span
                onClick={(event) => {
                  event.stopPropagation();
                  setExpanded((prev) => !prev);
                }}
                className="mt-1 inline-block cursor-pointer text-[11px] font-bold"
                style={{ color: brand }}
              >
                {expanded ? "ver menos" : "ver mais"}
              </span>
            )}
          </>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <span className="text-lg font-extrabold tracking-tight text-menu-text">
            {Number(product.price).toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}
          </span>

          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-all duration-200 group-hover:brightness-110 group-hover:scale-105"
            style={{ backgroundColor: brand, color: brandText }}
          >
            <PlusIcon size={19} weight="bold" />
          </span>
        </div>
      </div>
    </button>
  );
}
