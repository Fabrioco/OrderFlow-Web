export type AdminPlan = "free" | "essencial" | "basico" | "pro";

export type AdminSubscription = {
  id: string;
  tenant_id: string;
  plan: string;
  status: "active" | "cancelled" | "expired";
  started_at: string;
  expires_at: string | null;
  mp_payment_id: string | null;
  created_at: string;
  updated_at: string;
};

export const PLAN_ORDER: AdminPlan[] = [
  "free",
  "essencial",
  "basico",
  "pro",
];

export const ACTIVE_PLAN_ORDER: AdminPlan[] = ["free", "essencial"];

export const LEGACY_PLAN_IDS = ["basico", "pro"] as const;

export const CHECKOUT_PLAN_IDS = ["essencial"] as const;

export const PLAN_FILTERS = [
  { value: "all", label: "Todos os planos" },
  { value: "free", label: "Free" },
  { value: "essencial", label: "Essencial" },
  { value: "legacy", label: "Legado" },
] as const;

export const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  essencial: "Essencial",
  basico: "Básico (legado)",
  pro: "Pro (legado)",
};

export const PLAN_PRICES: Record<string, number> = {
  free: 0,
  essencial: 29.9,
  basico: 39.9,
  pro: 79.9,
};

export const PLAN_DESCRIPTIONS: Record<string, string> = {
  free: "Teste gratuito",
  essencial: "Plano ativo",
  basico: "Plano legado",
  pro: "Plano legado",
};

export function getPlanLabel(plan: string) {
  return PLAN_LABELS[plan] ?? plan;
}

export function getPlanPrice(plan: string) {
  return PLAN_PRICES[plan] ?? 0;
}

export function isPaidPlan(plan: string) {
  return getPlanPrice(plan) > 0;
}

export function isLegacyPlan(plan: string) {
  return (LEGACY_PLAN_IDS as readonly string[]).includes(plan);
}

export function isCheckoutPlan(plan: unknown): plan is "essencial" {
  return (
    typeof plan === "string" &&
    (CHECKOUT_PLAN_IDS as readonly string[]).includes(plan)
  );
}

/**
 * Assinaturas pagas que estão válidas agora. O preço é derivado do catálogo
 * canônico de planos porque a tabela `subscriptions` não armazena valor.
 */
export function getPaidActiveSubscriptions(
  subscriptions: AdminSubscription[],
  now = new Date(),
) {
  const byTenant = new Map<string, AdminSubscription>();

  for (const subscription of subscriptions) {
    if (subscription.status !== "active") continue;
    if (!isPaidPlan(subscription.plan)) continue;

    const expiresAt = subscription.expires_at
      ? new Date(subscription.expires_at)
      : null;
    if (expiresAt && expiresAt.getTime() <= now.getTime()) continue;

    const current = byTenant.get(subscription.tenant_id);
    if (
      !current ||
      new Date(subscription.created_at).getTime() >
        new Date(current.created_at).getTime()
    ) {
      byTenant.set(subscription.tenant_id, subscription);
    }
  }

  return [...byTenant.values()];
}

export type SubscriptionTenant = {
  id: string;
  plan: string;
  plan_expires_at: string | null;
  is_blocked: boolean;
};

export type ActivePaidPlan = {
  tenantId: string;
  plan: string;
  source: "subscription" | "tenant";
  expiresAt: string | null;
};

/**
 * Planos pagos vigentes por loja. Usa a assinatura quando existe e cai para
 * `tenants.plan` em lojas antigas que ainda não têm registro de assinatura.
 */
export function getActivePaidPlans(
  tenants: SubscriptionTenant[],
  subscriptions: AdminSubscription[],
  now = new Date(),
) {
  const plans = new Map<string, ActivePaidPlan>();

  for (const subscription of getPaidActiveSubscriptions(subscriptions, now)) {
    plans.set(subscription.tenant_id, {
      tenantId: subscription.tenant_id,
      plan: subscription.plan,
      source: "subscription",
      expiresAt: subscription.expires_at,
    });
  }

  const tenantsWithSubscription = new Set(
    subscriptions.map((subscription) => subscription.tenant_id),
  );

  for (const tenant of tenants) {
    if (plans.has(tenant.id)) continue;
    if (tenantsWithSubscription.has(tenant.id)) continue;
    if (tenant.is_blocked || !isPaidPlan(tenant.plan)) continue;

    const expired =
      !!tenant.plan_expires_at &&
      new Date(tenant.plan_expires_at).getTime() <= now.getTime();
    if (expired) continue;

    plans.set(tenant.id, {
      tenantId: tenant.id,
      plan: tenant.plan,
      source: "tenant",
      expiresAt: tenant.plan_expires_at,
    });
  }

  return [...plans.values()];
}

export function calculateMRRFromPlans(plans: { plan: string }[]) {
  return plans.reduce((total, plan) => total + getPlanPrice(plan.plan), 0);
}

export function getLatestSubscriptionByTenant(
  subscriptions: AdminSubscription[],
) {
  const byTenant = new Map<string, AdminSubscription>();

  for (const subscription of subscriptions) {
    const current = byTenant.get(subscription.tenant_id);
    if (
      !current ||
      new Date(subscription.created_at).getTime() >
        new Date(current.created_at).getTime()
    ) {
      byTenant.set(subscription.tenant_id, subscription);
    }
  }

  return byTenant;
}

export function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
