"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  BanknotesIcon,
  CalendarDaysIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  ReceiptPercentIcon,
  UserGroupIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { formatDistanceToNow, startOfDay, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { OrdersLineChart } from "@/components/admin/OrdersLineChart";
import { TenantAvatar } from "@/components/admin/TenantAvatar";
import {
  calculateMRRFromPlans,
  formatCurrency,
  getActivePaidPlans,
  getLatestSubscriptionByTenant,
  getPlanLabel,
  getPlanPrice,
  isPaidPlan,
  PLAN_ORDER,
} from "@/lib/plans";
import {
  buildOrderSeries,
  formatNumber,
  getPaymentMethodBreakdown,
  getSalesByTenant,
  getSalesPeriodStats,
  getTrialDaysLeft,
} from "@/lib/admin/metrics";
import type { AdminRevenueData } from "@/lib/admin/data";

const EMPTY_DATA: AdminRevenueData = {
  tenants: [],
  subscriptions: [],
  subscriptionsAvailable: false,
  orders: [],
};

const PAYMENT_LABELS: Record<string, string> = {
  pix: "PIX",
  cash: "Dinheiro",
  credit_card: "Crédito",
  debit_card: "Débito",
  not_required: "Presencial",
  card_on_delivery: "Cartão na entrega",
};

type RevenueTab = "platform" | "sales";

export default function AdminRevenuePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<AdminRevenueData>(EMPTY_DATA);
  const [tab, setTab] = useState<RevenueTab>("platform");
  const [period, setPeriod] = useState<7 | 30 | 90>(30);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(false);

      try {
        const response = await fetch("/api/admin/revenue", {
          cache: "no-store",
        });

        if (!response.ok) throw new Error("Falha ao carregar receita.");
        const result = (await response.json()) as AdminRevenueData;

        if (!cancelled) setData(result);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError(true);
          toast.error("Erro ao carregar dados de receita.");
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

  const now = new Date();
  const tenantMap = new Map(data.tenants.map((tenant) => [tenant.id, tenant]));
  const activePaidPlans = getActivePaidPlans(
    data.tenants,
    data.subscriptions,
    now,
  );
  const paidTenantIds = new Set(activePaidPlans.map((plan) => plan.tenantId));
  const mrr = calculateMRRFromPlans(activePaidPlans);
  const trials = data.tenants.filter(
    (tenant) => !tenant.is_blocked && getTrialDaysLeft(tenant, now) !== null,
  );
  const trialsExpiring = trials.filter((tenant) => {
    const daysLeft = getTrialDaysLeft(tenant, now);
    return daysLeft !== null && daysLeft <= 3;
  });
  // TODO(backend): conversão por coorte exige trial_converted_at ou eventos
  // de assinatura. Por enquanto exibimos uma aproximação pelo estado atual.
  const trialCohort = data.tenants.filter(
    (tenant) => !!tenant.trial_started_at,
  );
  const convertedTrials = trialCohort.filter((tenant) =>
    paidTenantIds.has(tenant.id),
  ).length;
  const conversionRate = trialCohort.length
    ? Math.round((convertedTrials / trialCohort.length) * 100)
    : null;

  const latestSubscriptions = [
    ...getLatestSubscriptionByTenant(data.subscriptions).values(),
  ];
  const cancellations30d = latestSubscriptions.filter(
    (subscription) =>
      subscription.status === "cancelled" &&
      new Date(subscription.updated_at).getTime() >=
        startOfDay(subDays(now, 29)).getTime(),
  ).length;

  const nextRenewals = activePaidPlans
    .filter((plan) => !!plan.expiresAt)
    .sort(
      (a, b) =>
        new Date(a.expiresAt!).getTime() - new Date(b.expiresAt!).getTime(),
    )
    .slice(0, 5);

  const revenueByPlan = PLAN_ORDER.filter(isPaidPlan)
    .map((plan) => {
      const plans = activePaidPlans.filter((item) => item.plan === plan);

      return {
        plan,
        label: getPlanLabel(plan),
        count: plans.length,
        revenue: plans.length * getPlanPrice(plan),
      };
    })
    .filter((row) => row.count > 0);

  const salesStats = getSalesPeriodStats(data.orders, period, now);
  const series = buildOrderSeries(data.orders, period, now);
  const periodStart = startOfDay(subDays(now, period - 1)).getTime();
  const periodOrders = data.orders.filter(
    (order) => new Date(order.created_at).getTime() >= periodStart,
  );
  const periodSales = getSalesByTenant(periodOrders, data.tenants);
  const periodTotal = periodSales.reduce((total, row) => total + row.total, 0);
  const topPeriodSale = periodSales[0];
  const topPeriodShare =
    topPeriodSale && periodTotal
      ? Math.round((topPeriodSale.total / periodTotal) * 100)
      : 0;
  const paymentMethods = getPaymentMethodBreakdown(periodOrders);
  const paymentTotal = paymentMethods.reduce((total, [, count]) => total + count, 0);

  function exportCSV() {
    const header = ["Loja", "Qtd. pedidos", "Volume total", "Ticket médio"];
    const rows = periodSales.map((sale) => [
      sale.name,
      sale.count,
      sale.total.toFixed(2).replace(".", ","),
      (sale.total / sale.count).toFixed(2).replace(".", ","),
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `receita-${period}d.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <main className="flex w-full justify-center py-24">
        <CircleNotchIcon
          size={32}
          className="animate-spin text-accent"
          aria-label="Carregando"
        />
      </main>
    );
  }

  if (error) {
    return (
      <main className="w-full">
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <ExclamationTriangleIcon className="mx-auto h-8 w-8 text-warning" />
          <h2 className="mt-4 text-lg font-bold text-text">
            Não foi possível carregar a receita.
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
      </main>
    );
  }

  return (
    <main className="w-full">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-hover">
          Visão financeira
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Receita
        </h1>
        <p className="mt-2 max-w-xl text-sm text-text-secondary">
          Receita da plataforma e vendas das lojas, separadas.
        </p>
      </div>

      <div
        role="group"
        aria-label="Tipo de receita"
        className="mb-6 inline-flex w-fit rounded-xl border border-border bg-surface p-1"
      >
        <button
          type="button"
          aria-pressed={tab === "platform"}
          onClick={() => setTab("platform")}
          className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover ${
            tab === "platform"
              ? "bg-accent/15 text-accent-hover"
              : "text-text-secondary hover:bg-surface-alt hover:text-text"
          }`}
        >
          Plataforma
        </button>
        <button
          type="button"
          aria-pressed={tab === "sales"}
          onClick={() => setTab("sales")}
          className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover ${
            tab === "sales"
              ? "bg-accent/15 text-accent-hover"
              : "text-text-secondary hover:bg-surface-alt hover:text-text"
          }`}
        >
          Vendas das lojas
        </button>
      </div>

      {tab === "platform" ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="MRR"
              value={formatCurrency(mrr)}
              helper={`${formatNumber(activePaidPlans.length)} ${
                activePaidPlans.length === 1
                  ? "assinatura ativa"
                  : "assinaturas ativas"
              }`}
              icon={<CurrencyDollarIcon className="h-5 w-5" />}
              tooltip="Receita recorrente mensal estimada pelo plano ativo de cada loja."
            />
            <StatCard
              label="Trials ativos"
              value={formatNumber(trials.length)}
              helper={
                trialsExpiring.length
                  ? `${trialsExpiring.length} vencem em até 3 dias`
                  : "Nenhum vencendo agora"
              }
              icon={<ClockIcon className="h-5 w-5" />}
            />
            <StatCard
              label="Conversão trial → pago"
              value={conversionRate === null ? "—" : `${conversionRate}%`}
              helper="Aproximação pelo estado atual"
              icon={<UserGroupIcon className="h-5 w-5" />}
              tooltip="Lojas com assinatura paga ativa e trial iniciado sobre o total de lojas que já iniciaram trial."
            />
            <StatCard
              label="Cancelamentos (30d)"
              value={
                data.subscriptionsAvailable
                  ? formatNumber(cancellations30d)
                  : "—"
              }
              helper={
                data.subscriptionsAvailable
                  ? "Assinaturas canceladas no período"
                  : "Histórico de assinaturas indisponível"
              }
              icon={<XCircleIcon className="h-5 w-5" />}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-5">
            <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:col-span-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-text">
                    MRR por plano
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Assinaturas pagas ativas agrupadas por plano.
                  </p>
                </div>
                <BanknotesIcon className="h-5 w-5 text-accent-hover" />
              </div>

              {revenueByPlan.length === 0 ? (
                <EmptyState text="Nenhuma assinatura paga ativa no momento." />
              ) : (
                <div className="mt-6 space-y-4">
                  {revenueByPlan.map((row) => {
                    const percentage = mrr
                      ? Math.round((row.revenue / mrr) * 100)
                      : 0;

                    return (
                      <div key={row.plan}>
                        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                          <span className="font-semibold text-text">
                            {row.label}
                          </span>
                          <span className="text-text-secondary">
                            {formatCurrency(row.revenue)} · {row.count}{" "}
                            {row.count === 1 ? "loja" : "lojas"}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <p className="mt-1 text-xs text-text-muted">
                          {percentage}% do MRR
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:col-span-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-text">
                    Próximos vencimentos
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Assinaturas ativas por data de expiração.
                  </p>
                </div>
                <CalendarDaysIcon className="h-5 w-5 text-accent-hover" />
              </div>

              {nextRenewals.length === 0 ? (
                <EmptyState text="Nenhum vencimento próximo." />
              ) : (
                <ul className="mt-5 divide-y divide-border">
                  {nextRenewals.map((plan) => {
                    const tenant = tenantMap.get(plan.tenantId);

                    return (
                      <li
                        key={plan.tenantId}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <TenantAvatar
                            name={tenant?.name ?? "Loja"}
                            id={plan.tenantId}
                            className="h-8 w-8 text-[9px]"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-text">
                              {tenant?.name ?? "Loja removida"}
                            </p>
                            <p className="text-xs text-text-secondary">
                              {getPlanLabel(plan.plan)} ·{" "}
                              {formatCurrency(getPlanPrice(plan.plan))}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-right text-xs text-text-secondary">
                          {formatDistanceToNow(new Date(plan.expiresAt!), {
                            addSuffix: true,
                            locale: ptBR,
                          })}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          {trialsExpiring.length > 0 && (
            <section className="mt-6 rounded-2xl border border-warning/25 bg-warning/5 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-text">
                    Trials vencendo
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Lojas que precisam de acompanhamento nos próximos dias.
                  </p>
                </div>
                <span className="rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
                  {trialsExpiring.length}
                </span>
              </div>
              <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {trialsExpiring.map((tenant) => {
                  const daysLeft = getTrialDaysLeft(tenant, now);

                  return (
                    <li key={tenant.id}>
                      <Link
                        href={`/admin/tenants/${tenant.id}`}
                        className="flex min-h-11 items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
                      >
                        <TenantAvatar
                          name={tenant.name}
                          id={tenant.id}
                          className="h-8 w-8 text-[9px]"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-text">
                            {tenant.name}
                          </span>
                          <span className="block text-xs text-text-secondary">
                            {daysLeft === 0
                              ? "Vence hoje"
                              : `Vence em ${daysLeft} ${
                                  daysLeft === 1 ? "dia" : "dias"
                                }`}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Período das vendas"
              className="inline-flex w-fit rounded-xl border border-border bg-surface p-1"
            >
              {([7, 30, 90] as const).map((days) => (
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

            <button
              type="button"
              onClick={exportCSV}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-text-secondary transition-colors hover:border-accent/40 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
            >
              <ArrowDownTrayIcon className="h-4 w-4" />
              Exportar CSV
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="GMV"
              value={formatCurrency(salesStats.gmv)}
              helper={
                <MetricVariation
                  change={salesStats.gmvChange}
                  previous={formatCurrency(salesStats.previousGmv)}
                />
              }
              icon={<CurrencyDollarIcon className="h-5 w-5" />}
              tooltip="Volume total de pedidos não cancelados no período."
            />
            <StatCard
              label="Pedidos"
              value={formatNumber(salesStats.count)}
              helper={
                <MetricVariation
                  change={salesStats.countChange}
                  previous={`${formatNumber(salesStats.previousCount)} anteriores`}
                />
              }
              icon={<ReceiptPercentIcon className="h-5 w-5" />}
            />
            <StatCard
              label="Ticket médio"
              value={formatCurrency(salesStats.average)}
              helper="Por pedido não cancelado"
              icon={<BanknotesIcon className="h-5 w-5" />}
            />
            <StatCard
              label="Cancelamentos"
              value={formatNumber(salesStats.cancelled)}
              helper="Pedidos cancelados no período"
              icon={<XCircleIcon className="h-5 w-5" />}
            />
          </div>

          {topPeriodShare >= 50 && topPeriodSale && (
            <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-warning/25 bg-warning/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-text">
                <span className="font-semibold">
                  {topPeriodSale.name} concentra {topPeriodShare}%
                </span>{" "}
                do GMV nos últimos {period} dias.
              </p>
              <Link
                href={`/admin/tenants/${topPeriodSale.id}`}
                className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-accent-hover hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
              >
                Ver loja
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <section className="mt-6 rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-text">
                  Pedidos nos últimos {period} dias
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  {formatNumber(
                    series.reduce((total, point) => total + point.value, 0),
                  )}{" "}
                  pedidos no período
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
                <span className="h-2 w-2 rounded-full bg-accent" />
                Pedidos por {period === 90 ? "semana" : "dia"}
              </div>
            </div>

            <OrdersLineChart
              data={series}
              periodLabel={`${period} dias`}
              unitLabel={period === 90 ? "semana" : "dia"}
            />
          </section>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-5">
            <section className="rounded-2xl border border-border bg-surface lg:col-span-3">
              <div className="border-b border-border px-5 py-5 sm:px-6">
                <h2 className="text-base font-bold text-text">
                  Lojas com maior volume
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  Últimos {period} dias.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px]">
                  <thead>
                    <tr className="border-b border-border">
                      {[
                        "#",
                        "Loja",
                        "Pedidos",
                        "Volume",
                        "Ticket médio",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-normal text-text-secondary first:pl-5 sm:first:pl-6"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {periodSales.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-16 text-center text-sm text-text-secondary"
                        >
                          Nenhum pedido no período.
                        </td>
                      </tr>
                    ) : (
                      periodSales.slice(0, 8).map((sale, index) => (
                        <tr
                          key={sale.id}
                          className="transition-colors hover:bg-surface-alt/40"
                        >
                          <td className="py-4 pl-5 pr-4 text-sm font-semibold text-text-muted sm:pl-6">
                            {String(index + 1).padStart(2, "0")}
                          </td>
                          <td className="px-4 py-4">
                            <Link
                              href={`/admin/tenants/${sale.id}`}
                              className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
                            >
                              <TenantAvatar
                                name={sale.name}
                                id={sale.id}
                                className="h-8 w-8 text-[9px]"
                              />
                              <span className="text-sm font-semibold text-text hover:underline">
                                {sale.name}
                              </span>
                            </Link>
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-text">
                            {formatNumber(sale.count)}
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-text">
                            {formatCurrency(sale.total)}
                          </td>
                          <td className="px-4 py-4 text-sm text-text-secondary">
                            {formatCurrency(sale.total / sale.count)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:col-span-2">
              <h2 className="text-base font-bold text-text">
                Métodos de pagamento
              </h2>
              <p className="mt-1 text-xs text-text-secondary">
                Últimos {period} dias.
              </p>

              {paymentMethods.length === 0 ? (
                <EmptyState text="Nenhum pedido no período." />
              ) : (
                <div className="mt-6 space-y-4">
                  {paymentMethods.map(([method, count]) => {
                    const percentage = paymentTotal
                      ? Math.round((count / paymentTotal) * 100)
                      : 0;

                    return (
                      <div key={method}>
                        <div className="mb-1.5 flex justify-between gap-3 text-xs">
                          <span className="font-semibold text-text">
                            {PAYMENT_LABELS[method] ?? method}
                          </span>
                          <span className="text-text-secondary">
                            {formatNumber(count)} ({percentage}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <p className="mt-10 text-center text-xs text-text-muted">
        © 2026 The Order Flow
      </p>
    </main>
  );
}

function StatCard({
  label,
  value,
  helper,
  icon,
  tooltip,
}: {
  label: string;
  value: string;
  helper: React.ReactNode;
  icon: React.ReactNode;
  tooltip?: string;
}) {
  return (
    <div
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
      title={tooltip}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-secondary">
          {label}
        </p>
        <span className="text-accent-hover">{icon}</span>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-text">{value}</p>
      <div className="mt-2 min-h-5 text-xs text-text-secondary">{helper}</div>
    </div>
  );
}

function MetricVariation({
  change,
  previous,
}: {
  change: number | null;
  previous: string;
}) {
  if (change === null) {
    return <span>Sem base no período anterior</span>;
  }

  const positive = change >= 0;
  const Icon = positive ? ArrowTrendingUpIcon : ArrowTrendingDownIcon;

  return (
    <span
      className={`inline-flex items-center gap-1 ${positive ? "text-success" : "text-danger"}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {Math.abs(change)}% vs. {previous}
    </span>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <p className="mt-6 rounded-xl border border-border bg-surface-alt/40 px-4 py-6 text-center text-sm text-text-secondary">
      {text}
    </p>
  );
}

function csvCell(value: string | number | null) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}
