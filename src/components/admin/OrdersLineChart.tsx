"use client";

import { useMemo, useState } from "react";
import type { DailyOrderPoint } from "@/lib/admin/metrics";

const CHART_TOP = 10;
const CHART_BOTTOM = 90;

export function OrdersLineChart({
  data,
  periodLabel,
  unitLabel = "dia",
}: {
  data: DailyOrderPoint[];
  periodLabel: string;
  unitLabel?: "dia" | "semana";
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const { points, maxValue, total, labelIndexes } = useMemo(() => {
    const max = Math.max(...data.map((point) => point.value), 1);
    const totalOrders = data.reduce((sum, point) => sum + point.value, 0);

    const mapped = data.map((point, index) => {
      const x = data.length <= 1 ? 50 : (index / (data.length - 1)) * 100;
      const y =
        CHART_BOTTOM -
        (point.value / max) * (CHART_BOTTOM - CHART_TOP);

      return { ...point, x, y };
    });

    const labelCount = Math.min(5, data.length);
    const indexes = Array.from({ length: labelCount }, (_, index) => {
      if (labelCount === 1) return 0;
      return Math.round((index / (labelCount - 1)) * (data.length - 1));
    });

    return {
      points: mapped,
      maxValue: max,
      total: totalOrders,
      labelIndexes: [...new Set(indexes)],
    };
  }, [data]);

  const linePoints = points.map((point) => `${point.x},${point.y}`).join(" ");
  const areaPoints = `0,${CHART_BOTTOM} ${linePoints} 100,${CHART_BOTTOM}`;
  const activePoint = activeIndex !== null ? points[activeIndex] : null;

  return (
    <figure
      className="relative mt-6"
      aria-label={`Pedidos por ${unitLabel} nos últimos ${periodLabel}. Total: ${total}.`}
    >
      <div className="flex gap-3">
        <div className="flex h-56 w-8 flex-col justify-between py-1 text-right text-[10px] font-medium text-text-muted sm:h-64">
          <span>{maxValue}</span>
          <span>{Math.round(maxValue / 2)}</span>
          <span>0</span>
        </div>

        <div className="relative h-56 min-w-0 flex-1 sm:h-64">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            {[CHART_TOP, (CHART_TOP + CHART_BOTTOM) / 2, CHART_BOTTOM].map(
              (y) => (
                <line
                  key={y}
                  x1="0"
                  x2="100"
                  y1={y}
                  y2={y}
                  stroke="var(--color-border)"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ),
            )}

            <polygon
              points={areaPoints}
              fill="var(--color-accent)"
              opacity="0.08"
            />

            <polyline
              points={linePoints}
              fill="none"
              stroke="var(--color-accent)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div className="absolute inset-0">
            {points.map((point, index) => (
              <button
                key={point.key}
                type="button"
                aria-label={`${point.fullLabel}: ${point.value} ${point.value === 1 ? "pedido" : "pedidos"}`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
                onFocus={() => setActiveIndex(index)}
                onBlur={() => setActiveIndex(null)}
                className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
              >
                <span
                  className={`block rounded-full border transition-transform ${
                    activeIndex === index
                      ? "h-2.5 w-2.5 scale-110 border-accent-hover bg-accent-hover"
                      : "h-2 w-2 border-accent bg-surface"
                  }`}
                />
              </button>
            ))}
          </div>

          {activePoint && (
            <div
              className="pointer-events-none absolute z-20 w-max -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-lg border border-border bg-surface-alt px-3 py-2 text-xs"
              style={{
                left: `${Math.min(88, Math.max(12, activePoint.x))}%`,
                top: `${Math.max(activePoint.y, 12)}%`,
              }}
            >
              <p className="font-semibold text-text">{activePoint.fullLabel}</p>
              <p className="mt-0.5 text-text-secondary">
                {activePoint.value}{" "}
                {activePoint.value === 1 ? "pedido" : "pedidos"}
              </p>
            </div>
          )}

          {total === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="rounded-lg border border-border bg-surface/90 px-3 py-2 text-xs text-text-secondary">
                Nenhum pedido no período.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="ml-11 mt-2 flex justify-between text-[10px] font-medium text-text-muted">
        {labelIndexes.map((index) => (
          <span key={data[index]?.key ?? index}>{data[index]?.label}</span>
        ))}
      </div>
    </figure>
  );
}
