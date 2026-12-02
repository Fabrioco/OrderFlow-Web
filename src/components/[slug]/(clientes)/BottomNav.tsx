"use client";
import { House, Receipt, ClockClockwise } from "@phosphor-icons/react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/contexts/ThemeProvider";

export function BottomNav({
  slug,
  hasActiveOrder,
}: {
  slug: string;
  hasActiveOrder: boolean;
}) {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  const tabs = [
    {
      label: "Cardápio",
      icon: (
        <House
          size={23}
          weight={pathname === `/${slug}/cardapio` ? "fill" : "regular"}
        />
      ),
      href: `/${slug}/cardapio`,
      active: pathname === `/${slug}/cardapio`,
    },
    {
      label: "Meus Pedidos",
      icon: (
        <Receipt
          size={23}
          weight={
            pathname.includes("/meus-pedidos") && !pathname.includes("/status")
              ? "fill"
              : "regular"
          }
        />
      ),
      href: `/${slug}/meus-pedidos`,
      active:
        pathname.includes("/meus-pedidos") && !pathname.includes("/status"),
    },
  ];

  if (hasActiveOrder) {
    tabs.push({
      label: "Pedido Atual",
      icon: (
        <ClockClockwise
          size={23}
          weight="fill"
          className="animate-pulse text-menu-accent"
        />
      ),
      href: `/${slug}/meus-pedidos/atual`,
      active: pathname.includes("/status"),
    });
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-100 flex h-[var(--menu-bottom-nav-height)] items-center border-t border-menu-border/50 bg-menu-surface/90 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-2 backdrop-blur-2xl">
      <div className="mx-auto flex w-full max-w-lg items-center justify-around gap-1">
        {tabs.map((tab) => (
          <Link
            key={tab.label}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={`flex min-w-16 flex-col items-center gap-1 rounded-2xl px-3 py-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70 ${
              tab.active
                ? "text-menu-accent"
                : "text-menu-text-secondary/70 hover:text-menu-text-secondary"
            }`}
          >
            <span
              className={`flex h-8 w-10 items-center justify-center rounded-xl transition-all ${
                tab.active ? "bg-menu-accent/10" : ""
              }`}
            >
              {tab.icon}
            </span>
            <span className="text-[9px] font-extrabold uppercase tracking-[0.13em]">
              {tab.label}
            </span>
          </Link>
        ))}

        <button
          type="button"
          onClick={toggle}
          aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
          className="flex min-w-16 flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-menu-text-secondary/70 transition-all hover:text-menu-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
        >
          <span className="flex h-8 w-10 items-center justify-center rounded-xl transition-all">
            {isDark ? (
              <SunIcon size={23} weight="regular" className="text-amber-400" />
            ) : (
              <MoonIcon size={23} weight="regular" className="text-menu-accent" />
            )}
          </span>
          <span className="text-[9px] font-extrabold uppercase tracking-[0.13em]">
            {isDark ? "Claro" : "Escuro"}
          </span>
        </button>
      </div>
    </nav>
  );
}
