const PALETTE = [
  "border-accent/30 bg-accent/10 text-accent-hover",
  "border-info/30 bg-info/10 text-info",
  "border-success/30 bg-success/10 text-success",
  "border-warning/30 bg-warning/10 text-warning",
  "border-danger/30 bg-danger/10 text-danger",
];

export function getTenantInitials(name: string) {
  return name.trim().slice(0, 2).toUpperCase() || "LO";
}

export function TenantAvatar({
  name,
  id,
  className = "h-9 w-9 text-[10px]",
}: {
  name: string;
  id: string;
  className?: string;
}) {
  const hash = [...id].reduce((total, char) => total + char.charCodeAt(0), 0);
  const tone = PALETTE[hash % PALETTE.length];

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-xl border font-black ${tone} ${className}`}
    >
      {getTenantInitials(name)}
    </span>
  );
}
