import {
  differenceInCalendarDays,
  format,
  startOfDay,
  subDays,
} from "date-fns";
import { isPaidPlan, type AdminSubscription } from "@/lib/plans";

export const TRIAL_DAYS = 14;

export type AdminTenant = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  is_open: boolean;
  created_at: string;
  city: string | null;
  phone: string | null;
  plan_expires_at: string | null;
  trial_started_at: string | null;
  is_blocked: boolean;
};

export type AdminOrder = {
  id: string;
  tenant_id: string;
  total?: number;
  status: string;
  payment_method?: string;
  created_at: string;
};

export type AdminProduct = {
  tenant_id: string;
};

export type DailyOrderPoint = {
  key: string;
  label: string;
  fullLabel: string;
  value: number;
};

export type SubscriptionTone =
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "neutral";

export type SubscriptionSummary = {
  kind:
    | "active"
    | "cancelled"
    | "expired"
    | "trial"
    | "trial_expired"
    | "none";
  label: string;
  tone: SubscriptionTone;
  daysLeft?: number;
};

export type AttentionTone = "warning" | "danger" | "info";

export type AttentionItem = {
  tenant: AdminTenant;
  kind: "products" | "trial" | "orders";
  title: string;
  detail: string;
  tone: AttentionTone;
  href: string;
  priority: number;
};

export function getTrialDaysLeft(tenant: AdminTenant, now = new Date()) {
  if (tenant.plan !== "free" || !tenant.trial_started_at) return null;

  const dayMs = 1000 * 60 * 60 * 24;
  const elapsedMs = now.getTime() - new Date(tenant.trial_started_at).getTime();

  if (elapsedMs > TRIAL_DAYS * dayMs) return null;

  return Math.min(
    TRIAL_DAYS,
    Math.max(0, Math.ceil((TRIAL_DAYS * dayMs - elapsedMs) / dayMs)),
  );
}

export function getSubscriptionSummary(
  tenant: AdminTenant,
  subscription: AdminSubscription | undefined,
  now = new Date(),
): SubscriptionSummary {
  if (subscription) {
    // TODO(backend): exibir "inadimplente" quando existir
    // subscriptions.status = 'past_due' ou subscriptions.payment_failed_at.
    const expired =
      !!subscription.expires_at &&
      new Date(subscription.expires_at).getTime() <= now.getTime();

    if (subscription.status === "active" && !expired) {
      return { kind: "active", label: "Ativa", tone: "success" };
    }

    if (subscription.status === "active" && expired) {
      return { kind: "expired", label: "Expirada", tone: "warning" };
    }

    if (subscription.status === "cancelled") {
      return { kind: "cancelled", label: "Cancelada", tone: "neutral" };
    }

    if (subscription.status === "expired") {
      return { kind: "expired", label: "Expirada", tone: "warning" };
    }
  }

  if (isPaidPlan(tenant.plan)) {
    const expired =
      !!tenant.plan_expires_at &&
      new Date(tenant.plan_expires_at).getTime() <= now.getTime();

    return expired
      ? { kind: "expired", label: "Expirada", tone: "warning" }
      : { kind: "active", label: "Ativa", tone: "success" };
  }

  const trialDaysLeft = getTrialDaysLeft(tenant, now);
  if (trialDaysLeft !== null) {
    return {
      kind: "trial",
      label:
        trialDaysLeft === 0
          ? "Trial vence hoje"
          : `Trial · ${trialDaysLeft} ${trialDaysLeft === 1 ? "dia" : "dias"}`,
      tone: "info",
      daysLeft: trialDaysLeft,
    };
  }

  if (tenant.plan === "free" && tenant.trial_started_at) {
    return { kind: "trial_expired", label: "Trial encerrado", tone: "warning" };
  }

  return { kind: "none", label: "Sem assinatura", tone: "neutral" };
}

export function getOrderPeriodStats(
  orders: AdminOrder[],
  now = new Date(),
  days = 7,
) {
  const currentStart = startOfDay(subDays(now, days - 1)).getTime();
  const previousStart = startOfDay(subDays(now, days * 2 - 1)).getTime();
  const currentEnd = now.getTime();

  let current = 0;
  let previous = 0;

  for (const order of orders) {
    if (order.status === "cancelled") continue;

    const createdAt = new Date(order.created_at).getTime();

    if (createdAt >= currentStart && createdAt <= currentEnd) {
      current += 1;
    } else if (createdAt >= previousStart && createdAt < currentStart) {
      previous += 1;
    }
  }

  return {
    current,
    previous,
    change:
      previous === 0 ? null : Math.round(((current - previous) / previous) * 100),
  };
}

export function buildDailyOrderSeries(
  orders: AdminOrder[],
  days: number,
  now = new Date(),
) {
  // TODO(backend): usar orders_daily (view) ou RPC
  // admin_orders_daily(start_date, end_date) para a série diária.
  const start = startOfDay(subDays(now, days - 1));

  const points: DailyOrderPoint[] = Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    return {
      key: format(date, "yyyy-MM-dd"),
      label: format(date, "dd/MM"),
      fullLabel: format(date, "dd/MM/yyyy"),
      value: 0,
    };
  });

  const byDay = new Map(points.map((point) => [point.key, point]));

  for (const order of orders) {
    if (order.status === "cancelled") continue;

    const key = format(new Date(order.created_at), "yyyy-MM-dd");
    const point = byDay.get(key);
    if (point) point.value += 1;
  }

  return points;
}

export function buildOrderSeries(
  orders: AdminOrder[],
  days: number,
  now = new Date(),
) {
  if (days <= 31) return buildDailyOrderSeries(orders, days, now);

  const start = startOfDay(subDays(now, days - 1));
  const weeks = Math.ceil(days / 7);

  const points: DailyOrderPoint[] = Array.from(
    { length: weeks },
    (_, index) => {
      const weekStart = new Date(start);
      weekStart.setDate(start.getDate() + index * 7);
      const bucketDays = Math.min(7, days - index * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + bucketDays - 1);

      return {
        key: format(weekStart, "yyyy-MM-dd"),
        label: format(weekStart, "dd/MM"),
        fullLabel: `${format(weekStart, "dd/MM")}–${format(weekEnd, "dd/MM")}`,
        value: 0,
      };
    },
  );

  for (const order of orders) {
    if (order.status === "cancelled") continue;

    const dayIndex = differenceInCalendarDays(
      new Date(order.created_at),
      start,
    );
    if (dayIndex < 0 || dayIndex >= days) continue;

    const point = points[Math.floor(dayIndex / 7)];
    if (point) point.value += 1;
  }

  return points;
}

export function getSalesPeriodStats(
  orders: AdminOrder[],
  days: number,
  now = new Date(),
) {
  const currentStart = startOfDay(subDays(now, days - 1)).getTime();
  const previousStart = startOfDay(subDays(now, days * 2 - 1)).getTime();
  const currentEnd = now.getTime();

  let gmv = 0;
  let count = 0;
  let cancelled = 0;
  let previousGmv = 0;
  let previousCount = 0;

  for (const order of orders) {
    const createdAt = new Date(order.created_at).getTime();
    const total = Number(order.total ?? 0);

    if (createdAt >= currentStart && createdAt <= currentEnd) {
      if (order.status === "cancelled") {
        cancelled += 1;
      } else {
        gmv += total;
        count += 1;
      }
    } else if (createdAt >= previousStart && createdAt < currentStart) {
      if (order.status !== "cancelled") {
        previousGmv += total;
        previousCount += 1;
      }
    }
  }

  return {
    gmv,
    count,
    cancelled,
    average: count ? gmv / count : 0,
    previousGmv,
    previousCount,
    gmvChange:
      previousGmv === 0
        ? null
        : Math.round(((gmv - previousGmv) / previousGmv) * 100),
    countChange:
      previousCount === 0
        ? null
        : Math.round(((count - previousCount) / previousCount) * 100),
  };
}

export function getTenantOrderHealth(
  orders: AdminOrder[],
  days = 7,
  now = new Date(),
) {
  const since = startOfDay(subDays(now, days - 1)).getTime();
  const health = new Map<string, { count: number; gmv: number }>();

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    if (new Date(order.created_at).getTime() < since) continue;

    const current = health.get(order.tenant_id) ?? { count: 0, gmv: 0 };
    current.count += 1;
    current.gmv += Number(order.total ?? 0);
    health.set(order.tenant_id, current);
  }

  return health;
}

export function getSalesByTenant(orders: AdminOrder[], tenants: AdminTenant[]) {
  const tenantMap = new Map(tenants.map((tenant) => [tenant.id, tenant]));
  const sales = new Map<
    string,
    { name: string; slug: string; count: number; total: number }
  >();

  for (const order of orders) {
    if (order.status === "cancelled") continue;

    const tenant = tenantMap.get(order.tenant_id);
    const current = sales.get(order.tenant_id) ?? {
      name: tenant?.name ?? "Loja removida",
      slug: tenant?.slug ?? "",
      count: 0,
      total: 0,
    };

    current.count += 1;
    current.total += Number(order.total ?? 0);
    sales.set(order.tenant_id, current);
  }

  return [...sales.entries()]
    .map(([id, sale]) => ({ id, ...sale }))
    .sort((a, b) => b.total - a.total);
}

export function getPaymentMethodBreakdown(orders: AdminOrder[]) {
  const methods = new Map<string, number>();

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    const method = order.payment_method ?? "not_required";
    methods.set(method, (methods.get(method) ?? 0) + 1);
  }

  return [...methods.entries()].sort(([, a], [, b]) => b - a);
}

export function getTenantProductCounts(products: AdminProduct[]) {
  const counts = new Map<string, number>();

  for (const product of products) {
    counts.set(product.tenant_id, (counts.get(product.tenant_id) ?? 0) + 1);
  }

  return counts;
}

export function getAttentionItems({
  tenants,
  orders,
  productCounts,
  productsAvailable,
  now = new Date(),
}: {
  tenants: AdminTenant[];
  orders: AdminOrder[];
  productCounts: Map<string, number>;
  productsAvailable: boolean;
  now?: Date;
}) {
  const recentStart = startOfDay(subDays(now, 6)).getTime();
  const tenantsWithRecentOrders = new Set(
    orders
      .filter(
        (order) =>
          order.status !== "cancelled" &&
          new Date(order.created_at).getTime() >= recentStart,
      )
      .map((order) => order.tenant_id),
  );

  const items: AttentionItem[] = [];

  for (const tenant of tenants) {
    if (tenant.is_blocked) continue;

    const trialDaysLeft = getTrialDaysLeft(tenant, now);

    if (
      productsAvailable &&
      (productCounts.get(tenant.id) ?? 0) === 0
    ) {
      items.push({
        tenant,
        kind: "products",
        title: "Cardápio sem produtos",
        detail: "Cadastre produtos para começar a vender.",
        tone: "warning",
        href: `/admin/tenants/${tenant.id}`,
        priority: 1,
      });
      continue;
    }

    if (trialDaysLeft !== null && trialDaysLeft <= 3) {
      items.push({
        tenant,
        kind: "trial",
        title:
          trialDaysLeft === 0
            ? "Trial vence hoje"
            : `Trial vence em ${trialDaysLeft} ${trialDaysLeft === 1 ? "dia" : "dias"}`,
        detail: "Envie um lembrete para a loja renovar o plano.",
        tone: "warning",
        href: `/admin/tenants/${tenant.id}`,
        priority: 2,
      });
      continue;
    }

    const createdAt = new Date(tenant.created_at).getTime();
    if (createdAt < recentStart && !tenantsWithRecentOrders.has(tenant.id)) {
      items.push({
        tenant,
        kind: "orders",
        title: "Sem pedidos nos últimos 7 dias",
        detail: "Vale conferir se o cardápio está divulgado.",
        tone: "danger",
        href: `/admin/tenants/${tenant.id}`,
        priority: 3,
      });
    }
  }

  return items
    .sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return differenceInCalendarDays(
        new Date(a.tenant.created_at),
        new Date(b.tenant.created_at),
      );
    })
    .slice(0, 6);
}

export function formatNumber(value: number) {
  return value.toLocaleString("pt-BR");
}
