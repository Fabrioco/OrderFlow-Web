export function CategoryNav({
  categories,
  activeCategory,
  setActiveCategory,
  button_text_color,
  primary_color,
}: {
  categories: string[];
  activeCategory: string;
  setActiveCategory: (c: string) => void;
  button_text_color?: string;
  primary_color?: string;
}) {
  const brand = primary_color || "#F59A15";
  const brandText = button_text_color || "#17110D";

  return (
    <nav className="sticky top-0 z-40 border-b border-menu-border/30 bg-menu-bg/85 py-3 backdrop-blur-xl">
      <div className="no-scrollbar mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 sm:px-6 lg:px-8">
        {categories.map((cat) => {
          const active = activeCategory === cat;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              aria-pressed={active}
              style={
                active
                  ? {
                      backgroundColor: brand,
                      color: brandText,
                      borderColor: brand,
                      boxShadow: `0 8px 24px ${brand}38`,
                    }
                  : undefined
              }
              className={`min-h-10 whitespace-nowrap rounded-full border px-4 text-[11px] font-extrabold uppercase tracking-[0.14em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-menu-accent/70 ${
                active
                  ? "border-transparent"
                  : "border-menu-border/60 bg-menu-surface/60 text-menu-text-secondary hover:border-menu-border hover:text-menu-text"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
