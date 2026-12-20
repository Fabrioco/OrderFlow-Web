"use client";
import {
  Receipt,
  CookingPot,
  Gear,
  Question,
  UserSwitchIcon,
  MoonIcon,
  SunIcon,
  BookOpenIcon,
  CashRegisterIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { useOrderBadge } from "@/contexts/OrderBadgeContext";
import { useTheme } from "@/contexts/ThemeProvider";
import { useEffect, useState } from "react";

export function Sidebar({
  tenantName,
  tenantLogoUrl,
}: {
  tenantName: string;
  tenantLogoUrl: string | null;
}) {
  const pathname = usePathname();
  const supabase = createClient();
  const { theme, toggle } = useTheme();
  const { pendingCount } = useOrderBadge();

  const [role, setRole] = useState<string | null>(null);

  const segments = pathname.split("/");
  const slug = segments[1];

  const menuItems = [
    {
      icon: Receipt,
      label: "Pedidos",
      path: `/${slug}/painel/pedidos`,
    },
    {
      icon: CookingPot,
      label: "Cardápio",
      path: `/${slug}/painel/cardapio`,
    },
    {
      icon: BookOpenIcon,
      label: "Histórico",
      path: `/${slug}/painel/historico`,
    },
    {
      icon: CashRegisterIcon,
      label: "Comanda",
      path: `/${slug}/painel/pdv`,
    },
    {
      icon: Gear,
      label: "Ajustes",
      path: `/${slug}/painel/configuracoes`,
    },
    ...(role === "admin"
      ? [
          {
            icon: UserSwitchIcon,
            label: "Admin",
            path: `/admin`,
          },
        ]
      : []),
  ];

  useEffect(() => {
    async function loadUserRole() {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData.user?.id;
        if (!userId) return;
        const { data, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .single();
        if (error) throw error;
        setRole(data.role);
      } catch (err) {
        console.error("Erro ao buscar role:", err);
      }
    }
    loadUserRole();
  }, [supabase]);

  const mobileMenuItems = menuItems.filter((item) => item.path !== "/admin");


  return (
    <>
      {/* ── DESKTOP SIDEBAR (lg+) ── */}
      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col bg-surface border-r border-border p-6 lg:flex z-40">
        <div className="mb-8 text-2xl font-bold tracking-tight text-text flex flex-col">
          <span className="text-text">{tenantName}</span>
        </div>

        <div className="flex items-center gap-2 mb-6">
          {tenantLogoUrl ? (
            <img
              src={tenantLogoUrl}
              alt={tenantName}
              className="h-8 w-8 rounded-lg object-cover"
            />
          ) : (
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center text-primary-foreground font-bold text-base"
              style={{ backgroundColor: "var(--primary)" }}
            >
              {tenantName[0]?.toUpperCase()}
            </div>
          )}
          <span className="font-semibold text-text">{tenantName}</span>
        </div>

        <nav className="flex-1 space-y-1">
          {menuItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.label}
                href={item.path}
                className={`flex items-center gap-3 rounded-xl px-4 py-3.5 min-h-[48px] transition-all duration-200 border ${
                  isActive
                    ? "bg-primary/15 text-primary border-primary/30 shadow-sm"
                    : "text-text-muted border-transparent hover:bg-surface-2 hover:text-text"
                }`}
              >
                <item.icon
                  size={24}
                  weight={isActive ? "fill" : "duotone"}
                  className={isActive ? "text-primary" : "text-text-muted"}
                />
                <span className="text-base font-semibold text-text tracking-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-border pt-6">
          {/* Toggle tema — desktop */}
          <Link
            href={`/${slug}/painel/configuracoes`}
            onClick={(e) => {
              e.preventDefault();
              toggle();
            }}
            className="flex items-center gap-3 min-h-[48px] px-4 py-3 rounded-xl border border-transparent hover:bg-surface-2 transition-colors group"
          >
            {theme === "dark" ? (
              <SunIcon size={20} className="text-primary" />
            ) : (
              <MoonIcon size={20} className="text-text-muted" />
            )}
            <span className="text-base font-semibold text-text">
              {theme === "dark" ? "Tema claro" : "Tema escuro"}
            </span>
          </Link>

          <Link
            href={`/${slug}/suporte`}
            className="flex items-center gap-3 min-h-[48px] px-4 py-3 rounded-xl border border-transparent hover:bg-surface-2 transition-colors group"
          >
            <Question size={20} className="group-hover:text-primary" />
            <span className="text-base font-semibold text-text">
              Suporte
            </span>
          </Link>
        </div>
      </aside>
      {/* ── MOBILE BOTTOM TAB BAR (sm/md) ── */}
      <nav className="fixed bottom-0 left-0 right-0 h-20 bg-surface/80 backdrop-blur-xl border-t border-border flex items-center justify-around px-4 lg:hidden z-[100] pb-safe">
        {mobileMenuItems.map((item) => {
          const isActive = pathname === item.path;
          const isOrders = item.path.endsWith("/painel/pedidos");
          const badgeLabel =
            isOrders && pendingCount > 0
              ? `Pedidos, ${pendingCount} ${pendingCount === 1 ? "pendente" : "pendentes"}`
              : item.label;

          return (
            <Link
              key={item.label}
              href={item.path}
              aria-label={badgeLabel}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[48px] flex-col items-center gap-1 rounded-2xl px-3 py-2.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 motion-reduce:transition-none ${
                isActive ? "text-primary" : "text-text-muted hover:text-text"
              }`}
            >
              <div
                className={`relative rounded-xl p-2 transition-colors ${isActive ? "bg-primary/20 border-2 border-primary" : "bg-transparent"}`}
              >
                <item.icon size={24} weight={isActive ? "fill" : "duotone"} />
                {isOrders && pendingCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-warning px-1.5 text-xs font-bold leading-none text-white">
                    {pendingCount > 9 ? "9+" : pendingCount}
                  </span>
                )}
              </div>
              <span className={`text-xs font-bold tracking-tight ${
                isActive ? "text-primary" : "text-text-muted"
              }`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>{" "}
    </>
  );
}
