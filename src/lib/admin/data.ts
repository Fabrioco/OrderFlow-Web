import { startOfDay, subDays } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminSubscription } from "@/lib/plans";
import type {
  AdminOrder,
  AdminProduct,
  AdminTenant,
} from "@/lib/admin/metrics";

const TENANT_SELECT =
  "id, name, slug, plan, is_open, created_at, city, phone, plan_expires_at, trial_started_at, is_blocked";

const TENANT_DETAIL_SELECT =
  `${TENANT_SELECT}, description, logo_url, whatsapp_url, address, payment_methods`;

const SUBSCRIPTION_SELECT =
  "id, tenant_id, plan, status, started_at, expires_at, mp_payment_id, created_at, updated_at";

const ORDER_SELECT =
  "id, tenant_id, total, status, payment_method, created_at";

export type AdminOverviewData = {
  tenants: AdminTenant[];
  subscriptions: AdminSubscription[];
  orders: AdminOrder[];
  products: AdminProduct[];
};

export type AdminTenantsData = {
  tenants: AdminTenant[];
  subscriptions: AdminSubscription[];
  orders: AdminOrder[];
  products: AdminProduct[];
  lastOrders: Record<string, string | null>;
};

export type AdminRevenueData = {
  tenants: AdminTenant[];
  subscriptions: AdminSubscription[];
  subscriptionsAvailable: boolean;
  orders: AdminOrder[];
};

export type AdminTenantDetailTenant = AdminTenant & {
  description: string | null;
  logo_url: string | null;
  whatsapp_url: string | null;
  address: string | null;
  payment_methods: string[] | null;
};

export type AdminOrderItem = {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
};

export type AdminOrderDetail = AdminOrder & {
  order_number: number;
  order_items: AdminOrderItem[];
};

export type AdminTenantUser = {
  id: string;
  email: string | null;
  role: string;
  last_sign_in_at: string | null;
};

export type AdminTenantDetailData = {
  tenant: AdminTenantDetailTenant;
  subscriptions: AdminSubscription[];
  subscriptionHistoryAvailable: boolean;
  orders: AdminOrderDetail[];
  products: { id: string; name: string; is_available: boolean }[];
  users: AdminTenantUser[];
};

type QueryError = { code?: string; message: string } | null;

function ensureArray<T>(result: { data: T[] | null; error: QueryError }) {
  if (result.error) throw new Error(result.error.message);
  return (result.data ?? []) as T[];
}

function isMissingSubscriptionsTable(error: QueryError) {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;

  const message = error.message.toLowerCase();
  return (
    message.includes("subscriptions") &&
    (message.includes("does not exist") ||
      message.includes("schema cache") ||
      message.includes("could not find"))
  );
}

function parseSubscriptions(result: {
  data: unknown[] | null;
  error: QueryError;
}) {
  if (result.error) {
    if (isMissingSubscriptionsTable(result.error)) {
      console.warn(
        "Tabela public.subscriptions indisponível; usando fallback por tenants.",
      );
      return { subscriptions: [] as AdminSubscription[], available: false };
    }

    throw new Error(result.error.message);
  }

  return {
    subscriptions: (result.data ?? []) as AdminSubscription[],
    available: true,
  };
}

export async function loadAdminOverview(
  admin: SupabaseClient,
): Promise<AdminOverviewData> {
  const since = startOfDay(subDays(new Date(), 29)).toISOString();

  const [tenantsResult, subscriptionsResult, ordersResult, productsResult] =
    await Promise.all([
      admin
        .from("tenants")
        .select(TENANT_SELECT)
        .order("created_at", { ascending: false }),
      admin
        .from("subscriptions")
        .select(SUBSCRIPTION_SELECT)
        .order("created_at", { ascending: false }),
      admin
        .from("orders")
        .select(ORDER_SELECT)
        .gte("created_at", since)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false }),
      admin.from("products").select("tenant_id"),
    ]);

  const subscriptions = parseSubscriptions(subscriptionsResult);

  return {
    tenants: ensureArray(tenantsResult) as AdminTenant[],
    subscriptions: subscriptions.subscriptions,
    orders: ensureArray(ordersResult) as AdminOrder[],
    products: ensureArray(productsResult) as AdminProduct[],
  };
}

export async function loadAdminTenants(
  admin: SupabaseClient,
): Promise<AdminTenantsData> {
  const since = startOfDay(subDays(new Date(), 29)).toISOString();

  const [tenantsResult, subscriptionsResult, ordersResult, productsResult] =
    await Promise.all([
      admin
        .from("tenants")
        .select(TENANT_SELECT)
        .order("created_at", { ascending: false }),
      admin
        .from("subscriptions")
        .select(SUBSCRIPTION_SELECT)
        .order("created_at", { ascending: false }),
      admin
        .from("orders")
        .select(ORDER_SELECT)
        .gte("created_at", since)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false }),
      admin.from("products").select("tenant_id"),
    ]);

  const tenants = ensureArray(tenantsResult) as AdminTenant[];
  const subscriptions = parseSubscriptions(subscriptionsResult).subscriptions;
  const orders = ensureArray(ordersResult) as AdminOrder[];
  const products = ensureArray(productsResult) as AdminProduct[];

  // TODO(backend): trocar por tenant_metrics.last_order_at (view) ou RPC
  // admin_tenant_last_orders(tenant_ids) para evitar uma consulta por loja.
  const lastOrderEntries = await Promise.all(
    tenants.map(async (tenant) => {
      const { data, error } = await admin
        .from("orders")
        .select("created_at")
        .eq("tenant_id", tenant.id)
        .neq("status", "cancelled")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error("Erro ao buscar último pedido:", error);
        return [tenant.id, null] as const;
      }

      return [tenant.id, data?.created_at ?? null] as const;
    }),
  );

  return {
    tenants,
    subscriptions,
    orders,
    products,
    lastOrders: Object.fromEntries(lastOrderEntries),
  };
}

export async function loadAdminRevenue(
  admin: SupabaseClient,
): Promise<AdminRevenueData> {
  const since = startOfDay(subDays(new Date(), 179)).toISOString();

  const [tenantsResult, subscriptionsResult, ordersResult] = await Promise.all([
    admin
      .from("tenants")
      .select(TENANT_SELECT)
      .order("created_at", { ascending: false }),
    admin
      .from("subscriptions")
      .select(SUBSCRIPTION_SELECT)
      .order("created_at", { ascending: false }),
    admin
      .from("orders")
      .select(ORDER_SELECT)
      .gte("created_at", since)
      .order("created_at", { ascending: false }),
  ]);

  const subscriptions = parseSubscriptions(subscriptionsResult);

  return {
    tenants: ensureArray(tenantsResult) as AdminTenant[],
    subscriptions: subscriptions.subscriptions,
    subscriptionsAvailable: subscriptions.available,
    orders: ensureArray(ordersResult) as AdminOrder[],
  };
}

export async function loadAdminTenantDetail(
  admin: SupabaseClient,
  tenantId: string,
): Promise<AdminTenantDetailData | null> {
  const since = startOfDay(subDays(new Date(), 89)).toISOString();

  const { data: tenant, error: tenantError } = await admin
    .from("tenants")
    .select(TENANT_DETAIL_SELECT)
    .eq("id", tenantId)
    .maybeSingle();

  if (tenantError) throw new Error(tenantError.message);
  if (!tenant) return null;

  const [subscriptionsResult, ordersResult, productsResult, usersResult] =
    await Promise.all([
      admin
        .from("subscriptions")
        .select(SUBSCRIPTION_SELECT)
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false }),
      admin
        .from("orders")
        .select(
          "id, tenant_id, order_number, status, payment_method, total, created_at, order_items(id, product_name, quantity, unit_price)",
        )
        .eq("tenant_id", tenantId)
        .gte("created_at", since)
        .order("created_at", { ascending: false }),
      admin
        .from("products")
        .select("id, name, is_available")
        .eq("tenant_id", tenantId)
        .order("name"),
      admin
        .from("tenant_users")
        .select("user_id, role")
        .eq("tenant_id", tenantId),
    ]);

  const subscriptions = parseSubscriptions(subscriptionsResult);
  const orders = ensureArray(ordersResult) as unknown as AdminOrderDetail[];
  const products = ensureArray(productsResult) as {
    id: string;
    name: string;
    is_available: boolean;
  }[];

  const memberships = (usersResult.data ?? []) as {
    user_id: string;
    role: string;
  }[];

  const users = await Promise.all(
    memberships.map(async (membership) => {
      const { data, error } = await admin.auth.admin.getUserById(
        membership.user_id,
      );

      if (error || !data.user) {
        return {
          id: membership.user_id,
          email: null,
          role: membership.role,
          last_sign_in_at: null,
        };
      }

      return {
        id: membership.user_id,
        email: data.user.email ?? null,
        role: membership.role,
        last_sign_in_at: data.user.last_sign_in_at ?? null,
      };
    }),
  );

  return {
    tenant: tenant as AdminTenantDetailTenant,
    subscriptions: subscriptions.subscriptions,
    subscriptionHistoryAvailable: subscriptions.available,
    orders,
    products,
    users,
  };
}
