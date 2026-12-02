"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  ArrowTopRightOnSquareIcon,
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  ClockIcon,
  CreditCardIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  PhoneIcon,
  ReceiptPercentIcon,
  ShoppingBagIcon,
  Squares2X2Icon,
  UsersIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  format,
  formatDistanceToNow,
  startOfDay,
  subDays,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { OrdersLineChart } from "@/components/admin/OrdersLineChart";
import { TenantAvatar } from "@/components/admin/TenantAvatar";
import { formatCurrency, getPlanLabel, getPlanPrice } from "@/lib/plans";
import {
  buildOrderSeries,
  formatNumber,
  getPaymentMethodBreakdown,
  getSubscriptionSummary,
  type SubscriptionTone,
} from "@/lib/admin/metrics";
import type { AdminTenantDetailData } from "@/lib/admin/data";

const PAYMENT_LABELS: Record<string, string> = {
  pix: "PIX",
  cash: "Dinheiro",
  credit_card: "Crédito",
  debit_card: "Débito",
  not_required: "Presencial",
  card_on_delivery: "Cartão na entrega",
};

const TONE_BG: Record<SubscriptionTone, string> = {
  success: "border-success/25 bg-success/10 text-success",
  info: "border-info/25 bg-info/10 text-info",
  warning: "border-warning/25 bg-warning/10 text-warning",
  danger: "border-danger/25 bg-danger/10 text-danger",
  neutral: "border-border bg-surface-alt text-text-secondary",
};

export default function AdminTenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<AdminTenantDetailData | null>(null);
  const [period, setPeriod] = useState<7 | 30 | 90>(30);

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError(false);
      setNotFound(false);

      try {
        const response = await fetch(`/api/admin/tenants/${id}`, {
          cache: "no-store",
        });

        if (response.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }

        if (!response.ok) throw new Error("Falha ao carregar loja.");
        const result = (await response.json()) as AdminTenantDetailData;

        if (!cancelled) setData(result);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError(true);
          toast.error("Erro ao carregar a loja.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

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

  if (notFound) {
    return (
      <main className="w-full">
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <ExclamationTriangleIcon className="mx-auto h-8 w-8 text-warning" />
          <h1 className="mt-4 text-lg font-bold text-text">
            Loja não encontrada.
          </h1>
          <Link
            href="/admin/tenants"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface-alt px-4 text-sm font-semibold text-text transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Voltar para Lojas
          </Link>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="w-full">
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <ExclamationTriangleIcon className="mx-auto h-8 w-8 text-warning" />
          <h1 className="mt-4 text-lg font-bold text-text">
            Não foi possível carregar a loja.
          </h1>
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

  const {
    tenant,
    subscriptions,
    subscriptionHistoryAvailable,
    orders,
    products,
    users,
  } = data;
  const now = new Date();
  const latestSubscription = subscriptions[0];
  const subscriptionExpiresAt =
    latestSubscription?.expires_at ?? tenant.plan_expires_at;
  const subscriptionSummary = getSubscriptionSummary(
    tenant,
    latestSubscription,
    now,
  );
  const periodStart = startOfDay(subDays(now, period - 1)).getTime();
  const periodOrders = orders.filter(
    (order) => new Date(order.created_at).getTime() >= periodStart,
  );
  const validOrders = periodOrders.filter(
    (order) => order.status !== "cancelled",
  );
  const cancelledOrders = periodOrders.length - validOrders.length;
  const gmv = validOrders.reduce(
    (total, order) => total + Number(order.total ?? 0),
    0,
  );
  const averageTicket = validOrders.length ? gmv / validOrders.length : 0;
  const series = buildOrderSeries(orders, period, now);
  const paymentMethods = getPaymentMethodBreakdown(periodOrders);
  const paymentTotal = paymentMethods.reduce(
    (total, [, count]) => total + count,
    0,
  );

  const productSales = new Map<
    string,
    { name: string; quantity: number; revenue: number }
  >();

  for (const order of validOrders) {
    for (const item of order.order_items) {
      const current = productSales.get(item.id) ?? {
        name: item.product_name,
        quantity: 0,
        revenue: 0,
      };

      current.quantity += item.quantity;
      current.revenue += item.quantity * Number(item.unit_price);
      productSales.set(item.id, current);
    }
  }

  const topProducts = [...productSales.values()]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const lastOrder =
    orders.find((order) => order.status !== "cancelled")?.created_at ?? null;
  const lastSignIn = users
    .map((user) => user.last_sign_in_at)
    .filter((value): value is string => !!value)
    .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];

  const checklist = [
    {
      label: "Cardápio com produtos",
      ok: products.length > 0,
      detail:
        products.length > 0
          ? `${formatNumber(products.length)} ${
              products.length === 1 ? "produto" : "produtos"
            }`
          : "Nenhum produto cadastrado",
    },
    {
      label: "Endereço cadastrado",
      ok: !!tenant.address,
      detail: tenant.address ?? "Endereço ausente",
    },
    {
      label: "WhatsApp cadastrado",
      ok: !!tenant.whatsapp_url,
      detail: tenant.whatsapp_url ? "Disponível" : "WhatsApp ausente",
    },
    {
      label: "Telefone cadastrado",
      ok: !!tenant.phone,
      detail: tenant.phone ?? "Telefone ausente",
    },
    {
      label: "Forma de pagamento",
      ok: !!tenant.payment_methods?.length,
      detail: tenant.payment_methods?.length
        ? `${tenant.payment_methods.length} ${
            tenant.payment_methods.length === 1 ? "método" : "métodos"
          }`
        : "Nenhum método configurado",
    },
  ];

  return (
    <main className="w-full">
      <Link
        href="/admin/tenants"
        className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-text-secondary transition-colors hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Voltar para Lojas
      </Link>

      <section className="mt-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <TenantAvatar
              name={tenant.name}
              id={tenant.id}
              className="h-14 w-14 text-base"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-bold tracking-tight text-text sm:text-3xl">
                  {tenant.name}
                </h1>
                <span className="rounded-lg border border-border bg-surface-alt px-2.5 py-1 text-xs font-medium text-text">
                  {getPlanLabel(tenant.plan)}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${TONE_BG[subscriptionSummary.tone]}`}
                >
                  {subscriptionSummary.label}
                </span>
              </div>
              <p className="mt-1 text-sm text-text-secondary">
                /{tenant.slug}
                {tenant.city ? ` · ${tenant.city}` : ""}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-text-secondary">
                <span
                  className={`inline-flex items-center gap-2 font-medium ${
                    tenant.is_open ? "text-success" : "text-text-secondary"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      tenant.is_open ? "bg-success" : "bg-text-muted"
                    }`}
                  />
                  {tenant.is_open ? "Loja aberta" : "Loja fechada"}
                </span>
                <span>
                  Criada em{" "}
                  {format(new Date(tenant.created_at), "dd MMM yyyy", {
                    locale: ptBR,
                  })}
                </span>
                <span>
                  Último pedido:{" "}
                  {lastOrder
                    ? formatDistanceToNow(new Date(lastOrder), {
                        addSuffix: true,
                        locale: ptBR,
                      })
                    : "nenhum"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/${tenant.slug}/painel/pedidos`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface-alt px-4 text-sm font-semibold text-text transition-colors hover:border-accent/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
            >
              Abrir painel
              <ArrowTopRightOnSquareIcon className="h-4 w-4" />
            </Link>
            <Link
              href={`/${tenant.slug}/cardapio`}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text-secondary transition-colors hover:border-accent/40 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
            >
              Ver cardápio
              <ArrowTopRightOnSquareIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="GMV"
          value={formatCurrency(gmv)}
          helper={`Últimos ${period} dias`}
          icon={<CurrencyDollarIcon className="h-5 w-5" />}
        />
        <StatCard
          label="Pedidos"
          value={formatNumber(validOrders.length)}
          helper={`${formatNumber(cancelledOrders)} cancelados`}
          icon={<ShoppingBagIcon className="h-5 w-5" />}
        />
        <StatCard
          label="Ticket médio"
          value={formatCurrency(averageTicket)}
          helper="Por pedido não cancelado"
          icon={<ReceiptPercentIcon className="h-5 w-5" />}
        />
        <StatCard
          label="Assinatura"
          value={formatCurrency(getPlanPrice(tenant.plan))}
          helper={
            subscriptionExpiresAt
              ? `Vence ${formatDistanceToNow(
                  new Date(subscriptionExpiresAt),
                  { addSuffix: true, locale: ptBR },
                )}`
              : "Sem vencimento registrado"
          }
          icon={<CreditCardIcon className="h-5 w-5" />}
        />
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-bold text-text">Desempenho</h2>
        <div
          role="group"
          aria-label="Período do desempenho"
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
      </div>

      <section className="mt-3 rounded-2xl border border-border bg-surface p-5 sm:p-6">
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
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:col-span-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-text">
                Produtos mais vendidos
              </h2>
              <p className="mt-1 text-xs text-text-secondary">
                Últimos {period} dias.
              </p>
            </div>
            <Squares2X2Icon className="h-5 w-5 text-accent-hover" />
          </div>

          {topProducts.length === 0 ? (
            <EmptyState text="Nenhuma venda no período." />
          ) : (
            <ul className="mt-5 divide-y divide-border">
              {topProducts.map((product, index) => (
                <li
                  key={`${product.name}-${index}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-alt text-xs font-bold text-text-muted">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text">
                        {product.name}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {formatNumber(product.quantity)}{" "}
                        {product.quantity === 1 ? "unidade" : "unidades"}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-text">
                    {formatCurrency(product.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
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

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="text-base font-bold text-text">
            Checklist da loja
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            Configurações mínimas para vender.
          </p>

          <ul className="mt-5 divide-y divide-border">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-start gap-3 py-3">
                {item.ok ? (
                  <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                ) : (
                  <XCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text">
                    {item.label}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-text-secondary">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {/* TODO(backend): exibir tempo médio de preparo quando os eventos
              de mudança de status dos pedidos forem registrados. */}
          <p className="mt-4 rounded-xl border border-border bg-surface-alt/40 px-3 py-2 text-xs text-text-secondary">
            Tempo médio de preparo ainda não mensurado.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-text">
                Assinatura e equipe
              </h2>
              <p className="mt-1 text-xs text-text-secondary">
                Histórico recente e acessos.
              </p>
            </div>
            <UsersIcon className="h-5 w-5 text-accent-hover" />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-surface-alt/40 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-secondary">
                Último acesso
              </p>
              <p className="mt-1 text-sm font-semibold text-text">
                {lastSignIn
                  ? formatDistanceToNow(new Date(lastSignIn), {
                      addSuffix: true,
                      locale: ptBR,
                    })
                  : "Sem registro"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface-alt/40 p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-secondary">
                Equipe
              </p>
              <p className="mt-1 text-sm font-semibold text-text">
                {formatNumber(users.length)}{" "}
                {users.length === 1 ? "usuário" : "usuários"}
              </p>
            </div>
          </div>

          {users.length > 0 && (
            <ul className="mt-4 space-y-2">
              {users.map((user) => (
                <li
                  key={user.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-text">
                      {user.email ?? "Usuário sem e-mail"}
                    </p>
                    <p className="text-xs text-text-secondary">{user.role}</p>
                  </div>
                  <span className="shrink-0 text-xs text-text-secondary">
                    {user.last_sign_in_at
                      ? formatDistanceToNow(new Date(user.last_sign_in_at), {
                          addSuffix: true,
                          locale: ptBR,
                        })
                      : "Nunca"}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 border-t border-border pt-4">
            <h3 className="text-sm font-bold text-text">
              Histórico de assinatura
            </h3>
            {subscriptions.length === 0 ? (
              <p className="mt-2 text-xs text-text-secondary">
                {subscriptionHistoryAvailable
                  ? "Nenhuma assinatura registrada."
                  : "Histórico de assinaturas indisponível no banco atual."}
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {subscriptions.slice(0, 4).map((subscription) => (
                  <li
                    key={subscription.id}
                    className="flex items-start gap-3 text-xs"
                  >
                    <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                    <div className="min-w-0">
                      <p className="font-semibold text-text">
                        {getPlanLabel(subscription.plan)} ·{" "}
                        <span className="font-normal text-text-secondary">
                          {subscription.status === "active"
                            ? "Ativa"
                            : subscription.status === "cancelled"
                              ? "Cancelada"
                              : "Expirada"}
                        </span>
                      </p>
                      <p className="mt-0.5 text-text-secondary">
                        Criada em{" "}
                        {format(
                          new Date(subscription.created_at),
                          "dd/MM/yyyy",
                        )}
                        {subscription.expires_at
                          ? ` · vence em ${format(
                              new Date(subscription.expires_at),
                              "dd/MM/yyyy",
                            )}`
                          : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <ContactItem
          icon={<MapPinIcon className="h-4 w-4" />}
          label="Endereço"
          value={tenant.address ?? "Não informado"}
        />
        <ContactItem
          icon={<PhoneIcon className="h-4 w-4" />}
          label="Telefone"
          value={tenant.phone ?? "Não informado"}
        />
        <ContactItem
          icon={<ChatBubbleLeftRightIcon className="h-4 w-4" />}
          label="WhatsApp"
          value={tenant.whatsapp_url ?? "Não informado"}
        />
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-text-secondary transition-colors hover:border-accent/40 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-hover"
        >
          <ArrowPathIcon className="h-4 w-4" />
          Atualizar dados
        </button>
      </div>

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

function ContactItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs text-text-secondary">
      <span className="text-accent-hover">{icon}</span>
      <span className="font-semibold text-text">{label}:</span>
      <span className="max-w-[240px] truncate" title={value}>
        {value}
      </span>
    </div>
  );
}
