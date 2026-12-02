"use client";

import { CSSProperties, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";

// Componentes
import { CategoryNav } from "@/components/[slug]/(clientes)/cardapio/CategoryNav";
import { ProductGrid } from "@/components/[slug]/(clientes)/cardapio/ProductGrid";
import { CartSummary } from "@/components/[slug]/(clientes)/cardapio/CartSummary";
import DrawerHeader from "@/components/[slug]/(clientes)/cardapio/CartDrawer/DrawerHeader";
import DrawerCart from "@/components/[slug]/(clientes)/cardapio/CartDrawer/DrawerCart";
import DrawerInfo from "@/components/[slug]/(clientes)/cardapio/CartDrawer/DrawerInfo";
import CustomizeModal from "@/components/[slug]/(clientes)/cardapio/CustomizeModal";

// Hooks e Types
import { useCart } from "@/hooks/useCart";
import { CustomerForm } from "@/types/customerForm";
import { Addon, DeliveryZone, Product, Step, Tenant } from "@/types/supabase";
import { TenantHero } from "@/components/[slug]/(clientes)/cardapio/TenantHero";

function MenuSkeleton() {
  return (
    <main
      className="min-h-screen overflow-x-hidden bg-menu-bg pb-32 text-menu-text"
      aria-busy="true"
      aria-label="Carregando cardápio"
    >
      <div className="h-36 w-full animate-pulse bg-menu-surface-deep sm:h-44 md:h-52" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="-mt-11 flex items-end gap-4 sm:-mt-14">
          <div className="h-20 w-20 shrink-0 animate-pulse rounded-[1.6rem] border-4 border-menu-bg bg-menu-surface sm:h-24 sm:w-24" />
          <div className="min-w-0 flex-1 space-y-3 pb-2">
            <div className="h-4 w-24 animate-pulse rounded-full bg-menu-surface" />
            <div className="h-8 w-56 max-w-full animate-pulse rounded-lg bg-menu-surface" />
          </div>
        </div>

        <div className="mt-5 h-4 w-72 max-w-full animate-pulse rounded bg-menu-surface/70" />

        <div className="mt-6 flex gap-2 overflow-hidden">
          {[80, 96, 70, 110].map((width, index) => (
            <div
              key={index}
              className="h-10 shrink-0 animate-pulse rounded-full bg-menu-surface"
              style={{ width }}
            />
          ))}
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-7xl grid-cols-1 gap-4 px-4 sm:px-6 md:grid-cols-2 md:gap-6 lg:grid-cols-3 lg:px-8">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="overflow-hidden rounded-[1.75rem] border border-menu-border/40 bg-menu-surface"
          >
            <div className="aspect-[4/3] animate-pulse bg-menu-surface-deep" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-3/4 animate-pulse rounded bg-menu-surface-deep" />
              <div className="h-3 w-full animate-pulse rounded bg-menu-surface-deep/70" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-menu-surface-deep/70" />
              <div className="flex items-center justify-between pt-3">
                <div className="h-6 w-20 animate-pulse rounded bg-menu-surface-deep" />
                <div className="h-11 w-11 animate-pulse rounded-2xl bg-menu-surface-deep" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

const BLANK_FORM: CustomerForm = {
  name: "",
  phone: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  payment_method: "",
  observation: "",
};

export default function MenuPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const supabase = createClient();

  // Estados de Dados
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loading, setLoading] = useState(true);

  // Estados de UI/Fluxo
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [step, setStep] = useState<Step>("cart");
  const [form, setForm] = useState<CustomerForm>(BLANK_FORM);
  const [processing, setProcessing] = useState(false);

  const [savedCustomer, setSavedCustomer] = useState<CustomerForm | null>(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);

  // Estado de Customização (Modal)
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(
    null,
  );
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);

  // Hook do Carrinho (Lógica extraída)
  const {
    cart,
    add: addToCart,
    remove: removeFromCart,
    total: cartTotal,
  } = useCart();

  /* ── Fetch Inicial ── */

  useEffect(() => {
    const saved = localStorage.getItem("customer_data");

    if (saved) {
      const parsed = JSON.parse(saved);
      setSavedCustomer(parsed);
      setShowCustomerModal(true);
    }
  }, []);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const { data: tenantData, error: tErr } = await supabase
          .from("tenants")
          .select(
            "id, name, slug, is_open, description, logo_url, payment_methods, pix_key, pix_key_type, banner_url, primary_color, button_text_color, instagram_url, whatsapp_url",
          )
          .eq("slug", slug)
          .single();

        if (tErr || !tenantData) throw new Error("Lanchonete não encontrada");
        setTenant(tenantData as Tenant);

        const [{ data: prods }, { data: dz }, { data: ads }] =
          await Promise.all([
            supabase
              .from("products")
              .select(
                "id, name, description, price, image_url, categories(name, emoji)",
              )
              .eq("tenant_id", tenantData.id)
              .eq("is_available", true)
              .order("sort_order"),
            supabase
              .from("delivery_zones")
              .select("id, neighborhood, fee")
              .eq("tenant_id", tenantData.id)
              .order("neighborhood"),
            supabase
              .from("addons")
              .select("id, name, price, is_available")
              .eq("tenant_id", tenantData.id)
              .eq("is_available", true)
              .order("name"),
          ]);

        setProducts((prods as unknown as Product[]) ?? []);
        setZones((dz as DeliveryZone[]) ?? []);
        setAddons((ads as Addon[]) ?? []);
      } catch (err: any) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (slug) fetchData();
  }, [slug, supabase]);

  useEffect(() => {
    if (customizingProduct) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    // cleanup (importante)
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [customizingProduct]);

  /* ── Handlers de Produto ── */
  function handleProductClick(product: Product) {
    const isBeverage = product.categories?.name === "Bebidas";

    if (isBeverage || addons.length === 0) {
      // Bebida ou sem adicionais: adiciona direto
      addToCart(product, []);
      toast.success(`${product.name} adicionado!`);
    } else {
      // Outros com adicionais: abre o modal
      setCustomizingProduct(product);
      setSelectedAddons([]);
    }
  }

  function handleReuseData() {
    if (!savedCustomer) return;

    setForm((prev) => ({
      ...prev,
      ...savedCustomer,
    }));

    setShowCustomerModal(false);
  }

  function handleIgnoreData() {
    setShowCustomerModal(false);
  }

  function confirmAddToCart() {
    if (!customizingProduct) return;
    addToCart(customizingProduct, selectedAddons);
    setCustomizingProduct(null);
    setSelectedAddons([]);
  }

  /* ── Checkout ── */
  const selectedZone = zones.find((z) => z.neighborhood === form.neighborhood);
  const deliveryFee = selectedZone?.fee ?? 0;
  const totalFinal = cartTotal + deliveryFee;
  async function handleCheckout() {
    if (
      !form.name ||
      !form.phone ||
      !form.neighborhood ||
      !form.payment_method
    ) {
      return toast.error("Preencha todos os campos obrigatórios");
    }
    if (!tenant) return;

    const customer_phone = form.phone.replace(/\D/g, "");
    localStorage.setItem("customer_phone", customer_phone);

    setProcessing(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: tenant.id,
          order_data: {
            tenantSlug: slug,
            customer_name: form.name,
            customer_phone: form.phone,
            payment_method: form.payment_method,
            subtotal: cartTotal,
            delivery_fee: deliveryFee,
            total: totalFinal,
            observation: form.observation || null,
            delivery_address: {
              street: form.street,
              number: form.number,
              neighborhood: form.neighborhood,
              complement: form.complement,
            },
          },
          items: cart.map((i) => ({
            id: i.id,
            title: i.name,
            unit_price: i.price,
            quantity: i.quantity,
            selected_addons: i.selected_addons,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok)
        throw new Error(
          (typeof json.error === "string" && json.error) ||
            json.error?.message ||
            "Erro ao processar pedido",
        );

      toast.success("Pedido realizado!");
      localStorage.setItem(
        "customer_data",
        JSON.stringify({
          name: form.name,
          phone: form.phone,
          street: form.street,
          number: form.number,
          complement: form.complement,
          neighborhood: form.neighborhood,
        }),
      );
      router.push(`/${slug}/meus-pedidos/${json.orderId}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  }

  /* ── Filtros ── */
  const categories = [
    "Todos",
    ...Array.from(
      new Set(products.map((p) => p.categories?.name).filter(Boolean)),
    ),
  ] as string[];
  const filteredProds =
    activeCategory === "Todos"
      ? products
      : products.filter((p) => p.categories?.name === activeCategory);

  if (loading) return <MenuSkeleton />;

  if (!tenant)
    return (
      <main className="flex min-h-screen items-center justify-center bg-menu-bg px-6 text-menu-text">
        <div className="w-full max-w-sm rounded-3xl border border-menu-border/60 bg-menu-surface p-7 text-center shadow-2xl">
          <h1 className="text-xl font-extrabold tracking-tight">
            Cardápio indisponível
          </h1>
          <p className="mt-2 text-sm text-menu-text-secondary">
            Não foi possível carregar esta loja agora. Tente novamente em instantes.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 min-h-12 w-full rounded-2xl bg-menu-accent px-5 text-sm font-extrabold uppercase tracking-wider text-menu-accent-on"
          >
            Tentar novamente
          </button>
        </div>
      </main>
    );

  return (
    <main
      className="menu-premium relative min-h-screen overflow-x-hidden bg-menu-bg pb-[calc(7rem+env(safe-area-inset-bottom))] font-sans text-menu-text selection:bg-menu-accent/30"
      style={{ "--menu-brand": tenant.primary_color ?? "#F59A15" } as CSSProperties}
    >
      <div className="pointer-events-none fixed inset-0 opacity-[0.025] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />

      <TenantHero
        name={tenant.name}
        description={tenant.description}
        logoUrl={tenant.logo_url}
        bannerUrl={tenant.banner_url}
        primaryColor={tenant.primary_color}
        instagram_url={tenant.instagram_url}
        whatsapp_url={tenant.whatsapp_url}
        isOpen={tenant.is_open}
      />

      <CategoryNav
        categories={categories}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        primary_color={tenant.primary_color ?? "#F59A15"}
        button_text_color={tenant.button_text_color ?? "#17110D"}
      />

      <section className="mx-auto mt-7 max-w-7xl px-4 sm:px-6 lg:px-8">
        {!tenant.is_open && (
          <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5 text-center">
            <p className="text-sm font-extrabold text-menu-text">
              Fechado no momento
            </p>
            <p className="mt-0.5 text-xs text-menu-text-secondary">
              Você pode conferir o cardápio, mas os pedidos estão pausados.
            </p>
          </div>
        )}

        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-menu-text-secondary">
              Cardápio
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-menu-text sm:text-2xl">
              {activeCategory === "Todos" ? "Destaques" : activeCategory}
            </h2>
          </div>

          <span className="shrink-0 rounded-full border border-menu-border/60 bg-menu-surface/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-menu-text-secondary">
            {filteredProds.length} {filteredProds.length === 1 ? "item" : "itens"}
          </span>
        </div>

        <ProductGrid
          products={filteredProds}
          onClick={handleProductClick}
          tenant={tenant}
        />
      </section>

      {cart.length > 0 && !isCartOpen && (
        <CartSummary
          cartCount={cart.length}
          cartTotal={cartTotal}
          openCart={() => setIsCartOpen(true)}
          primary_color={tenant.primary_color ?? "#F59A15"}
          button_text_color={tenant.button_text_color ?? "#17110D"}
        />
      )}

      {isCartOpen && (
        <div className="fixed inset-0 z-[110] flex justify-end">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            onClick={() => setIsCartOpen(false)}
          />
          <div className="menu-fade relative flex h-full w-full max-w-md flex-col border-l border-menu-border/50 bg-menu-surface shadow-2xl">
            <DrawerHeader
              step={step}
              setStep={setStep}
              setIsCartOpen={setIsCartOpen}
            />

            {step === "cart" ? (
              <DrawerCart
                cart={cart}
                cartTotal={cartTotal}
                addToCart={(item) => addToCart(item, item.selected_addons ?? [])}
                removeFromCart={removeFromCart}
                setStep={setStep}
                primary_color={tenant.primary_color ?? "#F59A15"}
                button_text_color={tenant.button_text_color ?? "#17110D"}
              />
            ) : (
              <DrawerInfo
                cartTotal={cartTotal}
                handleCheckout={handleCheckout}
                deliveryFee={deliveryFee}
                form={form}
                processing={processing}
                selectedZone={selectedZone}
                setForm={setForm}
                tenant={tenant}
                totalFinal={totalFinal}
                zones={zones}
              />
            )}
          </div>
        </div>
      )}

      {customizingProduct && (
        <CustomizeModal
          addons={addons}
          confirmAddToCart={confirmAddToCart}
          customizingProduct={customizingProduct}
          selectedAddons={selectedAddons}
          setCustomizingProduct={setCustomizingProduct}
          setSelectedAddons={setSelectedAddons}
          button_text_color={tenant.button_text_color ?? "#17110D"}
          primary_color={tenant.primary_color ?? "#F59A15"}
        />
      )}

      {showCustomerModal && savedCustomer && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center">
          {/* Overlay */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          {/* Modal */}
          <div className="menu-fade relative z-10 w-[calc(100%-2rem)] max-w-md rounded-3xl border border-menu-border/60 bg-menu-surface p-6 shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-menu-text-secondary">
              Olá, {savedCustomer.name}
            </p>

            <h2 className="mt-2 text-xl font-extrabold tracking-tight">
              Esses são seus dados?
            </h2>

            <div className="mt-4 space-y-1 rounded-2xl border border-menu-border/50 bg-menu-surface-deep/60 p-4 text-sm text-menu-text">
              <p>
                {savedCustomer.street}, {savedCustomer.number}
              </p>
              <p>{savedCustomer.neighborhood}</p>
              <p className="text-menu-text-secondary">{savedCustomer.phone}</p>
            </div>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={handleIgnoreData}
                className="min-h-12 flex-1 rounded-2xl border border-menu-border/70 px-4 text-sm font-bold text-menu-text-secondary transition hover:text-menu-text focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
              >
                Não
              </button>

              <button
                type="button"
                onClick={handleReuseData}
                style={{
                  backgroundColor: tenant.primary_color ?? "#F59A15",
                  color: tenant.button_text_color ?? "#17110D",
                }}
                className="min-h-12 flex-1 rounded-2xl px-4 text-sm font-extrabold transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
              >
                Sim, usar dados
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
