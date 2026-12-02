import Link from "next/link";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { useTheme } from "@/contexts/ThemeProvider";

export function Header() {
  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const { theme, toggle } = useTheme();

  const isDark = theme === "dark";

  return (
    <header className="fixed top-0 w-full h-20 flex items-center justify-between px-4 sm:px-6 md:px-12 backdrop-blur-md z-50 border-b border-border bg-bg/20">
      <div className="flex items-center gap-8">
        <span className="text-lg sm:text-xl font-bold tracking-tighter text-accent whitespace-nowrap">
          The Order Flow
        </span>
        <nav className="hidden md:flex gap-8 text-sm font-medium text-text-secondary">
          <button
            onClick={() => scrollTo("como-funciona")}
            className="inline-flex items-center min-h-11 hover:text-text transition-colors"
          >
            Plataforma
          </button>
          <button
            onClick={() => scrollTo("features")}
            className="inline-flex items-center min-h-11 hover:text-text transition-colors"
          >
            Soluções
          </button>
          <button
            onClick={() => scrollTo("precos")}
            className="inline-flex items-center min-h-11 hover:text-text transition-colors"
          >
            Preços
          </button>
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button
          onClick={toggle}
          aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
          className="flex flex-col items-center justify-center gap-1 px-2 sm:px-3 py-2 min-h-11 min-w-11 text-text-secondary hover:text-text transition-colors"
        >
          <div className="p-1.5 sm:p-2">
            {isDark ? (
              <SunIcon size={24} weight="duotone" className="text-amber-400" />
            ) : (
              <MoonIcon size={24} weight="duotone" />
            )}
          </div>
        </button>
        <Link
          href="/login"
          className="hidden sm:inline-flex items-center min-h-11 px-2 text-sm font-medium text-text-secondary hover:text-text transition-colors"
        >
          Entrar
        </Link>
        <Link
          href="/register"
          className="inline-flex items-center justify-center min-h-11 px-3 sm:px-5 py-2.5 rounded-lg font-bold text-xs sm:text-sm bg-accent text-menu-text hover:bg-accent-hover transition-all shadow-[0_0_20px_rgba(139,92,246,0.3)] whitespace-nowrap"
        >
          Testar grátis
        </Link>
      </div>
    </header>
  );
}
