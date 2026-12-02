"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  BuildingStorefrontIcon,
  CheckCircleIcon,
  ClockIcon,
  CreditCardIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  MinusCircleIcon,
  ShoppingBagIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { TenantAvatar } from "@/components/admin/TenantAvatar";
import {
  calculateMRRFromPlans,
  formatCurrency,
  getActivePaidPlans,
  getLatestSubscriptionByTenant,
  getPlanLabel,
  isLegacyPlan,
  PLAN_FILTERS,
} from "@/lib/plans";
import {
  formatNumber,
  getAttentionItems,
  getSalesByTenant,
  getSubscriptionSummary,
  getTenantOrderHealth,
  getTenantProductCounts,
  getTrialDaysLeft,
  type SubscriptionTone,
} from "@/lib/admin/metrics";
import type { AdminTenantsData } from "@/lib/admin/data";

const PER_PAGE = 10;

const EMPTY_DATA: AdminTenantsData = {
  tenants: [],
  subscriptions: [],
  orders: [],
  products: [],
  lastOrders: {},
};

const TONE_BG: Record<SubscriptionTone, string> = {
  success: "border-success/25 bg-success/10",
  info: "border-info/25 bg-info/10",
  warning: "border-warning/25 bg-warning/10",
  danger: "border-danger/25 bg-danger/10",
  neutral: "border-border bg-surface-alt",
};

const TONE_ICON: Record<SubscriptionTone, string> = {
  success: "text-success",
  info: "text-info",
  warning: "text-warning",
  danger: "text-danger",
  neutral: "text-text-muted",
};

const TONE_ICONS = {
  success: CheckCircleIcon,
  info: ClockIcon,
  warning: ExclamationTriangleIcon,
  danger: XCircleIcon,
  neutral: MinusCircleIcon,
};

export default function AdminTenantsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<AdminTenantsData>(EMPTY_DATA);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(false);

      try {
        const response = await fetch("/api/admin/tenants", {
          cache: "no-store",
        });

        if (!response.ok) throw new Error("Falha ao carregar lojas.");
        const result = (await response.json()) as AdminTenantsData;

        if (!cancelled) setData(result);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError(true);
          toast.error("Erro ao carregar lojas.");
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

  const latestSubscriptions = useMemo(
    () => getLatestSubscriptionByTenant(data.subscriptions),
    [data.subscriptions],
  );

  const activePaidPlans = useMemo(
    () => getActivePaidPlans(data.tenants, data.subscriptions),
    [data.subscriptions, data.tenants],
  );

  const orderHealth = useMemo(
    () => getTenantOrderHealth(data.orders, 7),
    [data.orders],
  );

  const productCounts = useMemo(
    () => getTenantProductCounts(data.products),
    [data.products],
  );

  const attention = useMemo(
    () =>
      getAttentionItems({
        tenants: data.tenants,
        orders: data.orders,
        productCounts,
        productsAvailable: true,
      }),
    [data.orders, data.tenants, productCounts],
  );

  const salesByTenant = useMemo(
    () => getSalesByTenant(data.orders, data.tenants),
    [data.orders, data.tenants],
  );

  const totalSales = salesByTenant.reduce((total, row) => total + row.total, 0);
  const topSale = salesByTenant[0];
  const topShare =
    topSale && totalSales ? Math.round((topSale.total / totalSales) * 100) : 0;

  const filtered = data.tenants.filter((tenant) => {
    const query = search.trim().toLowerCase();
    const matchSearch =
      !query ||
      tenant.name.toLowerCase().includes(query) ||
      tenant.slug.toLowerCase().includes(query) ||
      (tenant.city ?? "").toLowerCase().includes(query);
    const matchPlan =
      planFilter === "all" ||
      tenant.plan === planFilter ||
      (planFilter === "legacy" && isLegacyPlan(tenant.plan));

    return matchSearch && matchPlan;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PER_PAGE,
    currentPage * PER_PAGE,
  );

  const stats = {
    total: data.tenants.length,
    withOrders: orderHealth.size,
    trials: data.tenants.filter(
      (tenant) =>
        !tenant.is_blocked && getTrialDaysLeft(tenant) !== null,
    ).length,
    activeSubscriptions: activePaidPlans.length,
    open: data.tenants.filter((tenant) => tenant.is_open).length,
  };

  const distribution = [
    {
      key: "free",
      label: "Free",
      count: data.tenants.filter((tenant) => tenant.plan === "free").length,
      tone: "bg-text-muted",
    },
    {
      key: "essencial",
      label: "Essencial",
      count: data.tenants.filter((tenant) => tenant.plan === "essencial").length,
      tone: "bg-accent",
    },
    {
      key: "legacy",
      label: "Legado (Básico/Pro)",
      count: data.tenants.filter((tenant) => isLegacyPlan(tenant.plan)).length,
      tone: "bg-warning",
    },
  ].filter((row) => row.key !== "legacy" || row.count > 0);

  function exportCSV() {
    const header = [
      "Loja",
      "Slug",
      "Plano",
      "Assinatura",
      "Pedidos 7d",
      "GMV 7d",
      "Loja aberta",
      "Último pedido",
    ];

    const rows = filtered.map((tenant) => {
      const subscription = latestSubscriptions.get(tenant.id);
      const health = orderHealth.get(tenant.id);
      const lastOrder = data.lastOrders[tenant.id];

      return [
        tenant.name,
        tenant.slug,
        getPlanLabel(tenant.plan),
        getSubscriptionSummary(tenant, subscription).label,
        health?.count ?? 0,
        (health?.gmv ?? 0).toFixed(2).replace(".", ","),
        tenant.is_open ? "Aberta" : "Fechada",
        lastOrder ? format(new Date(lastOrder), "dd/MM/yyyy HH:mm") : "",
      ];
    });

    const csv = [header, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "lojas.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="w-full">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-hover">
          Administração da plataforma
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Lojas
        </h1>
        <p className="mt-2 max-w-xl text-sm text-text-secondary">
          Saúde operacional, assinatura e atividade de cada loja.
        </p>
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
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <ExclamationTriangleIcon className="mx-auto h-8 w-8 text-warning" />
          <h2 className="mt-4 text-lg font-bold text-text">
            Não foi possível carregar as lojas.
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Lojas cadastradas"
              value={formatNumber(stats.total)}
              helper={`${formatNumber(stats.open)} abertas agora`}
              icon={<BuildingStorefrontIcon className="h-5 w-5" />}
            />
            <StatCard
              label="Com pedidos em 7 dias"
              value={formatNumber(stats.withOrders)}
              helper="Lojas com pelo menos 1 pedido"
              icon={<ShoppingBagIcon className="h-5 w-5" />}
            />
            <StatCard
              label="Trials ativos"
              value={formatNumber(stats.trials)}
              helper="Teste gratuito de 14 dias"
              icon={<ClockIcon className="h-5 w-5" />}
            />
            <StatCard
              label="Assinaturas ativas"
              value={formatNumber(stats.activeSubscriptions)}
              helper={`${formatCurrency(
                calculateMRRFromPlans(activePaidPlans),
              )} de MRR`}
              icon={<CreditCardIcon className="h-5 w-5" />}
            />
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:col-span-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-text">
                    Distribuição por plano
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Planos ativos e lojas legadas.
                  </p>
                </div>
                <span className="rounded-full border border-border bg-surface-alt px-2.5 py-1 text-xs font-semibold text-text-secondary">
                  {formatNumber(stats.total)}
                </span>
              </div>

              {distribution.length === 0 ? (
                <EmptyState text="Nenhuma loja cadastrada." />
              ) : (
                <div className="mt-6 space-y-4">
                  {distribution.map((row) => {
                    const percentage = stats.total
                      ? Math.round((row.count / stats.total) * 100)
                      : 0;

                    return (
                      <div key={row.key}>
                        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                          <span className="font-semibold text-text">
                            {row.label}
                          </span>
                          <span className="text-text-secondary">
                            {formatNumber(row.count)} · {percentage}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                          <div
                            className={`h-full rounded-full ${row.tone}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="flex flex-col rounded-2xl border border-border bg-surface p-5 sm:p-6">
              <div>
                <h2 className="text-base font-bold text-text">
                  Concentração de vendas
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  Últimos 30 dias.
                </p>
              </div>

              {!topSale ? (
                <EmptyState text="Nenhuma venda no período." />
              ) : (
                <div className="mt-6">
                  <p className="text-4xl font-bold tracking-tight text-text">
                    {topShare}%
                  </p>
                  <p className="mt-2 text-xs text-text-secondary">
                    do GMV está em{" "}
                    <Link
                      href={`/admin/tenants/${topSale.id}`}
                      className="font-semibold text-accent-hover hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
                    >
                      {topSale.name}
                    </Link>
                  </p>
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-alt">
                    <div
                      className={`h-full rounded-full ${
                        topShare >= 70
                          ? "bg-danger"
                          : topShare >= 50
                            ? "bg-warning"
                            : "bg-accent"
                      }`}
                      style={{ width: `${topShare}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs text-text-secondary">
                    {formatCurrency(topSale.total)} de{" "}
                    {formatCurrency(totalSales)}
                  </p>
                </div>
              )}

              <div className="mt-auto border-t border-border pt-4">
                <p className="text-xs text-text-secondary">
                  <span className="font-semibold text-text">
                    {formatNumber(stats.open)}
                  </span>{" "}
                  de {formatNumber(stats.total)} lojas abertas agora.
                </p>
              </div>
            </section>
          </div>

          {attention.length > 0 && (
            <section className="mt-6 rounded-2xl border border-warning/25 bg-warning/5 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-text">
                    Precisam de atenção
                  </h2>
                  <p className="mt-1 text-xs text-text-secondary">
                    Pendências que podem travar vendas.
                  </p>
                </div>
                <span className="rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
                  {attention.length}
                </span>
              </div>
              <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {attention.slice(0, 3).map((item) => (
                  <li key={`${item.tenant.id}-${item.kind}`}>
                    <Link
                      href={item.href}
                      className="flex min-h-11 items-start gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
                    >
                      <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-text">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-text-secondary">
                          {item.tenant.name}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-6 rounded-2xl border border-border bg-surface">
            <div className="flex flex-col gap-4 border-b border-border px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-bold text-text">
                  Lojas cadastradas
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  {formatNumber(filtered.length)} de{" "}
                  {formatNumber(data.tenants.length)} lojas
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    placeholder="Buscar loja..."
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    className="h-11 w-full rounded-xl border border-border bg-surface-alt pl-9 pr-4 text-sm text-text outline-none placeholder:text-text-muted focus:border-accent/50 focus:ring-2 focus:ring-accent/20 sm:w-56"
                  />
                </div>

                <select
                  value={planFilter}
                  onChange={(event) => {
                    setPlanFilter(event.target.value);
                    setPage(1);
                  }}
                  className="h-11 rounded-xl border border-border bg-surface-alt px-4 text-sm text-text outline-none focus:border-accent/50 focus:ring-2 focus:ring-accent/20"
                >
                  {PLAN_FILTERS.map((filter) => (
                    <option key={filter.value} value={filter.value}>
                      {filter.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={exportCSV}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface-alt px-4 text-xs font-semibold text-text-secondary transition-colors hover:border-accent/40 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
                >
                  <ArrowDownTrayIcon className="h-4 w-4" />
                  Exportar CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px]">
                <thead>
                  <tr className="border-b border-border">
                    {[
                      "Loja",
                      "Plano",
                      "Assinatura",
                      "Saúde 7d",
                      "Loja aberta",
                      "Último pedido",
                      "",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-normal text-text-secondary first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginated.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-16 text-center text-sm text-text-secondary"
                      >
                        Nenhuma loja encontrada.
                      </td>
                    </tr>
                  ) : (
                    paginated.map((tenant) => {
                      const subscription = latestSubscriptions.get(tenant.id);
                      const summary = getSubscriptionSummary(
                        tenant,
                        subscription,
                      );
                      const SubscriptionIcon = TONE_ICONS[summary.tone];
                      const health = orderHealth.get(tenant.id);
                      const lastOrder = data.lastOrders[tenant.id];

                      return (
                        <tr
                          key={tenant.id}
                          className="transition-colors hover:bg-surface-alt/40"
                        >
                          <td className="px-4 py-4 pl-5 sm:pl-6">
                            <div className="flex items-center gap-3">
                              <TenantAvatar
                                name={tenant.name}
                                id={tenant.id}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-text">
                                  {tenant.name}
                                </p>
                                <p className="truncate text-xs text-text-muted">
                                  {tenant.slug}
                                  {tenant.city ? ` · ${tenant.city}` : ""}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <span className="rounded-lg border border-border bg-surface-alt px-2.5 py-1 text-xs font-medium text-text">
                              {getPlanLabel(tenant.plan)}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${TONE_BG[summary.tone]}`}
                            >
                              <SubscriptionIcon
                                className={`h-3.5 w-3.5 ${TONE_ICON[summary.tone]}`}
                              />
                              <span className="text-text">{summary.label}</span>
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            {health ? (
                              <div>
                                <p className="text-sm font-semibold text-text">
                                  {formatNumber(health.count)}{" "}
                                  {health.count === 1 ? "pedido" : "pedidos"}
                                </p>
                                <p className="mt-0.5 text-xs text-text-secondary">
                                  {formatCurrency(health.gmv)}
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-text-muted">
                                Sem pedidos
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-2 text-xs font-medium ${
                                tenant.is_open
                                  ? "text-success"
                                  : "text-text-secondary"
                              }`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  tenant.is_open
                                    ? "bg-success"
                                    : "bg-text-muted"
                                }`}
                              />
                              {tenant.is_open ? "Aberta" : "Fechada"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-xs text-text-secondary">
                            {lastOrder
                              ? formatDistanceToNow(new Date(lastOrder), {
                                  addSuffix: true,
                                  locale: ptBR,
                                })
                              : "Sem pedidos"}
                          </td>
                          <td className="py-4 pr-5 sm:pr-6">
                            <Link
                              href={`/admin/tenants/${tenant.id}`}
                              className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-semibold text-accent-hover hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
                            >
                              Detalhes
                              <ArrowRightIcon className="h-3.5 w-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:px-6 md:flex-row md:items-center md:justify-between">
              <p className="text-xs text-text-secondary">
                Mostrando{" "}
                <span className="font-semibold text-text">
                  {filtered.length === 0
                    ? "0"
                    : `${(currentPage - 1) * PER_PAGE + 1}–${Math.min(
                        currentPage * PER_PAGE,
                        filtered.length,
                      )}`}
                </span>{" "}
                de {formatNumber(filtered.length)} lojas
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={currentPage === 1}
                  className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-text-secondary transition-colors hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Anterior
                </button>
                <span className="px-2 text-xs text-text-secondary">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  disabled={currentPage >= totalPages}
                  className="inline-flex min-h-11 items-center rounded-lg px-3 text-xs font-semibold text-text-secondary transition-colors hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Próximo →
                </button>
              </div>
            </div>
          </section>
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
}: {
  label: string;
  value: string;
  helper: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-secondary">
          {label}
        </p>
        <span className="text-accent-hover">{icon}</span>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-text">{value}</p>
      <p className="mt-2 min-h-5 text-xs text-text-secondary">{helper}</p>
    </div>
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
