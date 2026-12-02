import { Step } from "@/types/supabase";
import { CaretLeftIcon, XIcon } from "@phosphor-icons/react";

export default function DrawerHeader({
  setIsCartOpen,
  step,
  setStep,
}: {
  setIsCartOpen: (open: boolean) => void;
  step: Step;
  setStep: (step: Step) => void;
}) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-4 border-b border-menu-border/40 px-5 py-5 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {step !== "cart" && (
          <button
            type="button"
            onClick={() => setStep("cart")}
            aria-label="Voltar para a sacola"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-menu-border/60 text-menu-text-secondary transition hover:bg-menu-surface-deep hover:text-menu-text focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
          >
            <CaretLeftIcon size={17} weight="bold" />
          </button>
        )}

        <div className="min-w-0">
          <h2 className="truncate text-lg font-extrabold tracking-tight text-menu-text">
            {step === "cart" ? "Sua sacola" : "Seus dados"}
          </h2>

          <div className="mt-2 flex items-center gap-1.5">
            {(["cart", "info"] as Step[]).map((s) => (
              <div
                key={s}
                className={`h-1 rounded-full transition-all duration-300 ${
                  s === step
                    ? "w-7 bg-menu-accent"
                    : "w-3 bg-menu-border"
                }`}
              />
            ))}
            <span className="ml-1 text-[9px] font-bold uppercase tracking-[0.16em] text-menu-text-secondary">
              {step === "cart" ? "1 de 2" : "2 de 2"}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setIsCartOpen(false)}
        aria-label="Fechar sacola"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-menu-border/60 text-menu-text-secondary transition hover:bg-menu-surface-deep hover:text-menu-text focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70"
      >
        <XIcon size={18} weight="bold" />
      </button>
    </div>
  );
}
