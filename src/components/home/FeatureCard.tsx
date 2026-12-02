import React from "react";

export function FeatureCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="group flex items-start gap-4 rounded-xl p-4 transition-colors hover:bg-surface cursor-default">
      <div className="w-12 h-12 shrink-0 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-all text-accent">
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="text-xl font-bold mb-2 text-text">{title}</h3>
        <p className="text-text/85 leading-relaxed text-sm">{desc}</p>
      </div>
    </div>
  );
}
