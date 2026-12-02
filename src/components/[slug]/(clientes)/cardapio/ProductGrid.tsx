import { Product, Tenant } from "@/types/supabase";
import { ProductCard } from "./ProductCard";
import { PackageIcon } from "@phosphor-icons/react";

export function ProductGrid({
  products,
  onClick,
  tenant,
}: {
  products: Product[];
  onClick: (product: Product) => void;
  tenant: Tenant;
}) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-menu-border/70 bg-menu-surface/40 px-6 py-16 text-center">
        <PackageIcon size={34} className="text-menu-text-secondary/60" />
        <p className="mt-3 text-sm font-bold text-menu-text">
          Nenhum item disponível
        </p>
        <p className="mt-1 text-xs text-menu-text-secondary">
          Tente outra categoria ou volte mais tarde.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
      {products.map((product, index) => (
        <div
          key={product.id}
          className="menu-reveal"
          style={{ animationDelay: `${Math.min(index * 45, 270)}ms` }}
        >
          <ProductCard product={product} tenant={tenant} handleProductClick={onClick} />
        </div>
      ))}
    </div>
  );
}
