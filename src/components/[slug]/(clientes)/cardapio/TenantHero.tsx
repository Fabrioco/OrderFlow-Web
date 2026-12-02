import {
  InstagramLogoIcon,
  StorefrontIcon,
  WhatsappLogoIcon,
} from "@phosphor-icons/react";

type Props = {
  name?: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  description?: string | null;
  primaryColor?: string | null;
  instagram_url?: string | null;
  whatsapp_url?: string | null;
  isOpen?: boolean;
};

export function TenantHero({
  name,
  logoUrl,
  bannerUrl,
  description,
  primaryColor,
  instagram_url,
  whatsapp_url,
  isOpen = true,
}: Props) {
  const brand = primaryColor ?? "#F59A15";

  return (
    <header className="relative overflow-hidden border-b border-menu-border/40">
      <div className="relative h-36 w-full overflow-hidden sm:h-44 md:h-52">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: bannerUrl
              ? `url(${bannerUrl})`
              : `linear-gradient(135deg, ${brand} 0%, #5A260E 55%, #111010 100%)`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-menu-bg via-menu-bg/35 to-black/20" />
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: `radial-gradient(circle at 18% 20%, ${brand}55, transparent 24rem)`,
          }}
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-5 sm:px-6 lg:px-8">
        <div className="-mt-11 flex items-end gap-4 sm:-mt-14">
          <div
            className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[1.6rem] border-4 border-menu-bg bg-menu-surface shadow-2xl shadow-black/30 sm:h-24 sm:w-24"
            style={{ boxShadow: `0 18px 45px ${brand}2e` }}
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`Logo ${name ?? "da loja"}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{
                  background: `linear-gradient(135deg, ${brand}, #5A260E)`,
                  color: "#fff",
                }}
              >
                <StorefrontIcon size={34} weight="duotone" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 pb-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-menu-border/60 bg-menu-surface/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-menu-text backdrop-blur"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isOpen ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                {isOpen ? "Aberto agora" : "Fechado"}
              </span>
            </div>

            <h1 className="truncate text-2xl font-extrabold tracking-tight text-menu-text sm:text-3xl md:text-4xl">
              {name}
            </h1>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="max-w-2xl text-sm leading-relaxed text-menu-text-secondary">
              {description ||
                "Escolha seus favoritos e faça seu pedido em poucos toques."}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {instagram_url && (
                <a
                  href={`https://instagram.com/${instagram_url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-menu-border/60 bg-menu-surface/70 px-3.5 text-xs font-semibold text-menu-text backdrop-blur transition hover:border-menu-accent/40 hover:bg-menu-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
                >
                  <InstagramLogoIcon size={16} className="text-pink-400" />
                  <span className="max-w-36 truncate">@{instagram_url}</span>
                </a>
              )}

              {whatsapp_url && (
                <a
                  href={`https://wa.me/55${whatsapp_url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full border border-menu-border/60 bg-menu-surface/70 px-3.5 text-xs font-semibold text-menu-text backdrop-blur transition hover:border-menu-accent/40 hover:bg-menu-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
                >
                  <WhatsappLogoIcon size={16} className="text-emerald-400" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>

          <div className="hidden shrink-0 rounded-2xl border border-menu-border/50 bg-menu-surface/60 px-4 py-3 backdrop-blur sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-menu-text-secondary">
              Pedido online
            </p>
            <p className="mt-1 text-sm font-bold text-menu-text">
              Cardápio digital
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
