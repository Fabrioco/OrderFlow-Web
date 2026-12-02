"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  BuildingStorefrontIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { createClient } from "@/utils/supabase/client";

const NAV_ITEMS = [
  {
    href: "/admin",
    label: "Painel",
    icon: ChartBarIcon,
  },
  {
    href: "/admin/tenants",
    label: "Lojas",
    icon: BuildingStorefrontIcon,
  },
  {
    href: "/admin/revenue",
    label: "Receita",
    icon: CurrencyDollarIcon,
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function handleLogout() {
    const confirm = window.confirm("Deseja realmente sair?");
    if (!confirm) return;

    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-border bg-bg/95 backdrop-blur lg:hidden">
        <div className="flex h-full items-center justify-between px-4">
          <Brand />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
            aria-expanded={open}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-text-secondary transition-colors hover:bg-surface-alt hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
          >
            <Bars3Icon className="h-5 w-5" />
          </button>
        </div>
      </header>

      <aside className="fixed left-0 top-0 z-50 hidden h-screen w-64 flex-col border-r border-border bg-surface p-4 py-6 lg:flex">
        <div className="mb-8 px-2">
          <Brand />
        </div>

        <nav aria-label="Navegação administrativa" className="flex-1 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/admin"
                ? pathname === "/admin"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover ${
                  active
                    ? "border-accent/30 bg-accent/10 text-accent-hover"
                    : "border-transparent text-text-secondary hover:bg-surface-alt hover:text-text"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${active ? "text-accent-hover" : "text-text-muted"}`}
                />
                {label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-auto flex min-h-11 items-center gap-3 rounded-xl border border-transparent px-3 text-sm font-medium text-text-secondary transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
        >
          <ArrowRightOnRectangleIcon className="h-5 w-5 text-danger" />
          Sair
        </button>
      </aside>

      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/60"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu administrativo"
            className="relative flex h-dvh w-72 max-w-[calc(100vw-2rem)] flex-col border-r border-border bg-surface p-4 py-5"
          >
            <div className="mb-8 flex items-center justify-between px-2">
              <Brand />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar menu"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-text-secondary transition-colors hover:bg-surface-alt hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <nav
              aria-label="Navegação administrativa"
              className="flex-1 space-y-1"
            >
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active =
                  href === "/admin"
                    ? pathname === "/admin"
                    : pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover ${
                      active
                        ? "border-accent/30 bg-accent/10 text-accent-hover"
                        : "border-transparent text-text-secondary hover:bg-surface-alt hover:text-text"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${active ? "text-accent-hover" : "text-text-muted"}`}
                    />
                    {label}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-auto flex min-h-11 items-center gap-3 rounded-xl border border-transparent px-3 text-sm font-medium text-text-secondary transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5 text-danger" />
              Sair
            </button>
          </aside>
        </div>
      )}
    </>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-xs font-black text-accent-contrast">
        OF
      </div>
      <div>
        <p className="text-base font-bold leading-none text-text">
          The Order Flow
        </p>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-text-secondary">
          Superadmin
        </p>
      </div>
    </div>
  );
}
