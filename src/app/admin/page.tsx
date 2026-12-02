"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  BuildingStorefrontIcon,
  CheckCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  ShoppingBagIcon,
} from "@heroicons/react/24/outline";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { OrdersLineChart } from "@/components/admin/OrdersLineChart";
import { TenantAvatar } from "@/components/admin/TenantAvatar";
import {
  calculateMRRFromPlans,
  formatCurrency,
  getActivePaidPlans,
  getPlanLabel,
} from "@/lib/plans";
import {
  buildOrderSeries,
  formatNumber,
  getAttentionItems,
  getOrderPeriodStats,
  getTenantProductCounts,
  getTrialDaysLeft,
} from "@/lib/admin/metrics";
import type { AdminOverviewData } from "@/lib/admin/data";

const EMPTY_DATA: AdminOverviewData = {
  tenants: [],
  subscriptions: [],
  orders: [],
  products: [],
};

const PLAN_STYLE: Record<string, string> = {
  free: "border-border bg-surface-alt",
  essencial: "border-accent/30 bg-accent/10",
  basico: "border-info/30 bg-info/10",
  pro: "border-success/30 bg-success/10",
};

const ATTENTION_STYLE = {
  warning: {
    icon: "text-warning",
    border: "border-warning/25 bg-warning/10",
  },
  danger: {
    icon: "text-danger",
    border: "border-danger/25 bg-danger/10",
  },
  info: {
    icon: "text-info",
    border: "border-info/25 bg-info/10",
  },
};

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<AdminOverviewData>(EMPTY_DATA);
  const [period, setPeriod] = useState<7 | 30>(30);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(false);

      try {
        const response = await fetch("/api/admin/overview", {
          cache: "no-store",
        });

        if (!response.ok) throw new Error("Falha ao carregar a visão geral.");
        const result = (await response.json()) as AdminOverviewData;

        if (!cancelled) setData(result);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError(true);
          toast.error("Erro ao carregar a visão geral.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const metrics = useMemo(() => {
    // TODO(backend): tenant_metrics_snapshots para exibir variação de MRR,
    // assinaturas ativas e trials sem recalcular apenas o estado atual.
    const now = new Date();
    const activePaidPlans = getActivePaidPlans(
      data.tenants,
      data.subscriptions,
      now,
    );
    const trialTenants = data.tenants.filter(
      (tenant) =>
        !tenant.is_blocked && getTrialDaysLeft(tenant, now) !== null,
    );
    const orderStats = getOrderPeriodStats(data.orders, now, 7);
    const series = buildOrderSeries(data.orders, period, now);
    const productCounts = getTenantProductCounts(data.products);
    const attention = getAttentionItems({
      tenants: data.tenants,
      orders: data.orders,
      productCounts,
      productsAvailable: true,
      now,
    });

    return {
      mrr: calculateMRRFromPlans(activePaidPlans),
      activeSubscriptions: activePaidPlans.length,
      trials: trialTenants.length,
      orderStats,
      series,
      chartTotal: series.reduce((sum, point) => sum + point.value, 0),
      attention,
    };
  }, [data, period]);

  const recentTenants = data.tenants.slice(0, 5);

  return (
    <main className="w-full">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-hover">
            Superadmin
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Visão geral
          </h1>
          <p className="mt-2 max-w-xl text-sm text-text-secondary">
            Acompanhe lojas, assinaturas e pedidos da plataforma.
          </p>
        </div>

        <div
          role="group"
          aria-label="Período do gráfico"
          className="inline-flex w-fit rounded-xl border border-border bg-surface p-1"
        >
          {([7, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={period === days}
              onClick={() => setPeriod(days)}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover ${
                period === days
                  ? "bg-accent/15 text-accent-hover"
                  : "text-text-secondary hover:bg-surface-alt hover:text-text"
              }`}
            >
              {days} dias
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <CircleNotchIcon
            size={32}
            className="animate-spin text-accent"
            aria-label="Carregando"
          />
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-border bg-surface p-8 text-center">
          <ExclamationTriangleIcon className="mx-auto h-8 w-8 text-warning" />
          <h2 className="mt-4 text-lg font-bold text-text">
            Não foi possível carregar a visão geral.
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Tente novamente em alguns instantes.
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface-alt px-4 text-sm font-semibold text-text transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
          >
            <ArrowPathIcon className="h-4 w-4" />
            Tentar novamente
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="MRR"
              value={formatCurrency(metrics.mrr)}
              helper={`${formatNumber(metrics.activeSubscriptions)} ${
                metrics.activeSubscriptions === 1
                  ? "assinatura ativa"
                  : "assinaturas ativas"
              }`}
              icon={<CurrencyDollarIcon className="h-5 w-5" />}
              compact
            />
            <StatCard
              label="Assinaturas ativas"
              value={formatNumber(metrics.activeSubscriptions)}
              helper="Assinaturas pagas válidas"
              icon={<BuildingStorefrontIcon className="h-5 w-5" />}
            />
            <StatCard
              label="Trials ativos"
              value={formatNumber(metrics.trials)}
              helper={`Teste gratuito de 14 dias`}
              icon={<ClockIcon className="h-5 w-5" />}
            />
            <StatCard
              label="Pedidos nos últimos 7 dias"
              value={formatNumber(metrics.orderStats.current)}
              helper={
                <OrderVariation
                  change={metrics.orderStats.change}
                  previous={metrics.orderStats.previous}
                />
              }
              icon={<ShoppingBagIcon className="h-5 w-5" />}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
            <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 xl:col-span-2">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-text">
                    Pedidos nos últimos {period} dias
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    {formatNumber(metrics.chartTotal)}{" "}
                    {metrics.chartTotal === 1
                      ? "pedido no período"
                      : "pedidos no período"}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  Pedidos por dia
                </div>
              </div>

              <OrdersLineChart
                data={metrics.series}
                periodLabel={`${period} dias`}
              />
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-text">
                    Precisam de atenção
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Pendências que podem travar vendas.
                  </p>
                </div>
                {metrics.attention.length > 0 && (
                  <span className="rounded-full border border-border bg-surface-alt px-2.5 py-1 text-xs font-semibold text-text-secondary">
                    {metrics.attention.length}
                  </span>
                )}
              </div>

              {metrics.attention.length === 0 ? (
                <div className="mt-6 rounded-xl border border-border bg-surface-alt/40 p-5 text-center">
                  <CheckCircleIcon className="mx-auto h-7 w-7 text-success" />
                  <p className="mt-3 text-sm font-semibold text-text">
                    Tudo em dia.
                  </p>
                </div>
              ) : (
                <ul className="mt-5 divide-y divide-border">
                  {metrics.attention.map((item) => {
                    const style = ATTENTION_STYLE[item.tone];
                    return (
                      <li key={`${item.tenant.id}-${item.kind}`}>
                        <Link
                          href={item.href}
                          className="group flex min-h-11 items-start gap-3 rounded-xl py-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
                        >
                          <span
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${style.border}`}
                          >
                            <ExclamationTriangleIcon
                              className={`h-4 w-4 ${style.icon}`}
                            />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-text">
                              {item.title}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-text-secondary">
                              {item.tenant.name}
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">
                              {item.detail}
                            </p>
                          </div>
                          <span className="flex min-h-11 shrink-0 items-center gap-1 text-xs font-semibold text-accent-hover group-hover:underline">
                            Ver loja
                            <ArrowRightIcon className="h-3.5 w-3.5" />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <section className="mt-6 rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-text">
                  Atividade recente
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  Últimas lojas cadastradas na plataforma.
                </p>
              </div>
              <Link
                href="/admin/tenants"
                className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-accent-hover hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
              >
                Ver todas as lojas
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentTenants.length === 0 ? (
              <p className="mt-6 rounded-xl border border-border bg-surface-alt/40 px-4 py-6 text-center text-sm text-text-secondary">
                Nenhuma loja cadastrada.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {recentTenants.map((tenant) => (
                  <li
                    key={tenant.id}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <TenantAvatar name={tenant.name} id={tenant.id} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text">
                          {tenant.name}
                        </p>
                        <p className="truncate text-xs text-text-secondary">
                          {tenant.slug}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 pl-12 sm:pl-0">
                      <span
                        className={`rounded-lg border px-2 py-1 text-[10px] font-semibold uppercase tracking-normal text-text ${PLAN_STYLE[tenant.plan] ?? PLAN_STYLE.free}`}
                      >
                        {getPlanLabel(tenant.plan)}
                      </span>
                      <span className="text-xs text-text-muted">
                        {format(new Date(tenant.created_at), "dd MMM yyyy", {
                          locale: ptBR,
                        })}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <p className="mt-10 text-center text-xs text-text-muted">
            © 2026 The Order Flow
          </p>
        </>
      )}
    </main>
  );
}

function StatCard({
  label,
  value,
  helper,
  icon,
  compact = false,
}: {
  label: string;
  value: string;
  helper: React.ReactNode;
  icon: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-secondary">
          {label}
        </p>
        <span className="text-accent-hover">{icon}</span>
      </div>
      <p
        className={`mt-4 font-bold tracking-tight text-text ${
          compact ? "text-2xl xl:text-3xl" : "text-3xl"
        }`}
      >
        {value}
      </p>
      <div className="mt-2 min-h-5 text-xs text-text-secondary">{helper}</div>
    </div>
  );
}

function OrderVariation({
  change,
  previous,
}: {
  change: number | null;
  previous: number;
}) {
  if (change === null) {
    return <span>Sem base nos 7 dias anteriores</span>;
  }

  const positive = change >= 0;
  const Icon = positive ? ArrowTrendingUpIcon : ArrowTrendingDownIcon;

  return (
    <span
      className={`inline-flex items-center gap-1 ${positive ? "text-success" : "text-danger"}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {Math.abs(change)}% vs. {formatNumber(previous)} anteriores
    </span>
  );
}
