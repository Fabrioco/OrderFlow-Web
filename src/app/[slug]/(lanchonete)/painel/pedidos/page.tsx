"use client";

import { createClient } from "@/utils/supabase/client";
import {
  Timer,
  ArrowClockwise,
  Receipt,
  X,
  WhatsappLogo,
  MapPin,
  Bell,
  BellSlash,
  PrinterIcon,
  WifiHigh,
  WifiSlash,
  WifiLow,
  Phone,
  CheckCircleIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { format, startOfDay } from "date-fns";
import { toast } from "sonner";
import { useTenant } from "@/hooks/useTenant";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";
import { useSound } from "@/hooks/useSound";
import { useOrderBadge } from "@/contexts/OrderBadgeContext";
import { Order } from "@/types/supabase";
import { PAYMENT_LABELS } from "@/constants/payment-methods";
import {
  ORDERS_ELAPSED_REFRESH_MS,
  ORDERS_PENDING_DANGER_MS,
  ORDERS_PENDING_WARNING_MS,
} from "@/constants/orders-panel";
import Link from "next/link";

/* ── Types ───────────────────────────────────────────────────── */

type OrderStatus =
  | "pending"
  | "accepted"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

/* ── Status helpers ──────────────────────────────────────────── */

const STATUS_NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "accepted",
  accepted: "preparing",
  preparing: "out_for_delivery",
  out_for_delivery: "delivered",
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pendente",
  accepted: "Aceito",
  preparing: "Em preparo",
  out_for_delivery: "Na entrega",
  delivered: "Entregue",
  cancelled: "Cancelado",
};

const STATUS_ACTION: Partial<Record<OrderStatus, string>> = {
  pending: "Aceitar pedido",
  accepted: "Iniciar preparo",
  preparing: "Saiu para entrega",
  out_for_delivery: "Marcar entregue",
};

const STATUS_TOAST: Record<OrderStatus, string> = {
  pending: "Pedido pendente.",
  accepted: "Pedido aceito!",
  preparing: "Pedido em preparo!",
  out_for_delivery: "Pedido saiu para entrega!",
  delivered: "Pedido entregue!",
  cancelled: "Pedido cancelado.",
};

type OrderFilter = "all" | "pending" | "accepted" | "preparing" | "out_for_delivery";

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-warning/15 text-warning border-warning/30",
  accepted: "bg-text-muted/10 border-text-muted/30 text-text-muted",
  preparing: "bg-info/15 text-info border-info/30",
  out_for_delivery: "bg-success/15 text-success border-success/30",
  delivered: "bg-success/15 text-success border-success/30",
  cancelled: "bg-danger/15 text-danger border-danger/30",
};

/* ── Tipos ───────────────────────── */

type ConnectionStatus =
  | "connecting"
  | "live"
  | "reconnecting"
  | "polling"
  | "failed";

/* ── Constantes ───────────────────── */

const MAX_RETRIES = 6;
const BASE_DELAY = 1000;
const MAX_DELAY = 32000;
const POLLING_INTERVAL = 30000;

function formatCurrency(value: number) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function getPaymentLabel(method: string) {
  return PAYMENT_LABELS[method]?.label ?? method;
}

function getElapsedMinutes(createdAt: string, now: number) {
  return Math.max(
    0,
    Math.floor((now - new Date(createdAt).getTime()) / 60000),
  );
}

type PendingUrgency = {
  tone: "normal" | "warning" | "danger";
  label: string | null;
  classes: string;
};

function getPendingUrgency(
  status: OrderStatus,
  createdAt: string,
  now: number,
): PendingUrgency | null {
  if (status !== "pending") return null;

  const elapsed = now - new Date(createdAt).getTime();

  if (elapsed >= ORDERS_PENDING_DANGER_MS) {
    return {
      tone: "danger",
      label: "Urgente",
      classes: "border-danger/50 bg-danger/15 text-text",
    };
  }

  if (elapsed >= ORDERS_PENDING_WARNING_MS) {
    return {
      tone: "warning",
      label: "Atenção",
      classes: "border-warning/50 bg-warning/15 text-text",
    };
  }

  return {
    tone: "normal",
    label: null,
    classes: "border-border bg-surface-2 text-text-muted",
  };
}

function showOrderToast(
  message: string,
  tone: "success" | "error" = "success",
) {
  const Icon = tone === "success" ? CheckCircleIcon : XCircleIcon;

  toast.custom(
    (id) => (
      <div
        role="status"
        className={`flex w-[min(92vw,22rem)] items-start gap-3 rounded-2xl border bg-surface p-4 text-sm font-semibold text-text shadow-xl ${
          tone === "success" ? "border-success/40" : "border-danger/40"
        }`}
      >
        <Icon
          size={20}
          weight="fill"
          aria-hidden="true"
          className={tone === "success" ? "mt-0.5 text-success" : "mt-0.5 text-danger"}
        />
        <span className="min-w-0 flex-1 break-words">{message}</span>
        <button
          type="button"
          onClick={() => toast.dismiss(id)}
          aria-label="Fechar aviso"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-alt hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
        >
          <X size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>
    ),
    { duration: 4000 },
  );
}

/* ── Component ───────────────────────────────────────────────── */

export default function Dashboard() {
  const {
    play: playSound,
    enable: enableSound,
    disable: disableSound,
    unlock: unlockSound,
    enabled: soundEnabled,
    unlocked: soundUnlocked,
    loaded: soundLoaded,
  } = useSound();
  const { slug } = useParams<{ slug: string }>();
  const { tenant } = useTenant(slug);
  const { setPendingCount } = useOrderBadge();
  const supabase = createClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [connStatus, setConnStatus] = useState<ConnectionStatus>("connecting");
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [now, setNow] = useState(() => Date.now());
  const [undoStatus, setUndoStatus] = useState<{
    orderId: string;
    previousStatus: OrderStatus;
    orderNumber: number;
    actionLabel: string;
  } | null>(null);

  const tenantId = tenant?.id ?? null;

  // Refs para controlar reconexão sem re-render desnecessário
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const isMountedRef = useRef(true);
  const lastEventRef = useRef(Date.now());
  const fetchingRef = useRef(false); // ✅ faltava

  function removeChannel() {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
  }

  function startPolling() {
    if (pollingTimerRef.current) return;

    setConnStatus("polling");

    pollingTimerRef.current = setInterval(() => {
      fetchOrders();
    }, POLLING_INTERVAL);
  }

  const fetchOrders = useCallback(async () => {
    if (!tenantId || fetchingRef.current) return;

    fetchingRef.current = true;

    try {
      const todayStart = startOfDay(new Date()).toISOString();

      const { data, error } = await supabase
        .from("orders")
        .select(
          `
        *,
        customers(name, phone),
        order_items(*),
        bills (
          table_id,
          tables (number, label)
        )
      `,
        )
        .eq("tenant_id", tenantId)
        .gte("created_at", todayStart)
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (isMountedRef.current) {
        setOrders((data as Order[]) ?? []);
      }
    } catch (err) {
      console.error("Erro ao buscar pedidos:", err);
    } finally {
      fetchingRef.current = false;
      if (isMountedRef.current) setLoading(false);
    }
  }, [tenantId, supabase]);
  const subscribeRealtime = useCallback(() => {
    if (!tenantId) return;

    removeChannel();

    const channel = supabase
      .channel(`orders-${tenantId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `tenant_id=eq.${tenantId}`,
        },
        (payload) => {
          lastEventRef.current = Date.now();
          fetchOrders();

          if (payload.eventType === "INSERT") {
            playSound();
          }
        },
      )
      .subscribe((status, err) => {
        if (!isMountedRef.current) return;

        if (status === "SUBSCRIBED") {
          retryCountRef.current = 0;
          setConnStatus("live");
          stopPolling();
          return;
        }

        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || err) {
          const attempt = retryCountRef.current;

          if (attempt >= MAX_RETRIES) {
            setConnStatus("failed");
            startPolling();
            toast.error("Realtime caiu. Usando polling.");
            return;
          }

          const delay = getRetryDelay(attempt);
          retryCountRef.current++;

          setConnStatus("reconnecting");

          retryTimerRef.current = setTimeout(() => {
            subscribeRealtime();
          }, delay);
        }
      });

    channelRef.current = channel;
  }, [tenantId, fetchOrders, playSound, supabase]);

  useEffect(() => {
    const interval = setInterval(() => {
      const diff = Date.now() - lastEventRef.current;

      if (diff > 45000) {
        console.warn("Realtime zumbi detectado");

        retryCountRef.current = 0;
        setConnStatus("reconnecting");

        removeChannel();
        subscribeRealtime();
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [subscribeRealtime]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (connStatus === "live") {
        fetchOrders();
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [connStatus, fetchOrders]);

  useEffect(() => {
    function offline() {
      setConnStatus("failed");
      startPolling();
    }

    function online() {
      setConnStatus("connecting");
      stopPolling();
      subscribeRealtime();
    }

    window.addEventListener("offline", offline);
    window.addEventListener("online", online);

    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, [subscribeRealtime]);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), ORDERS_ELAPSED_REFRESH_MS);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    fetchOrders();
    subscribeRealtime();

    return () => {
      isMountedRef.current = false;

      removeChannel();
      stopPolling();

      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, [tenantId]);

  // Auto-dismiss undo toast after 6 seconds
  useEffect(() => {
    if (!undoStatus) return;
    const timer = setTimeout(() => setUndoStatus(null), 6000);
    return () => clearTimeout(timer);
  }, [undoStatus]);

  function stopPolling() {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }
  }

  /* ── Calcular delay com backoff exponencial + jitter ── */
  function getRetryDelay(attempt: number): number {
    const exp = Math.min(BASE_DELAY * 2 ** attempt, MAX_DELAY);
    // jitter aleatório de ±20% para evitar thundering herd
    const jitter = exp * 0.2 * (Math.random() * 2 - 1);
    return Math.round(exp + jitter);
  }

  /* ── Update status ── */
  const handleUpdateStatus = useCallback(
    async (orderId: string, currentStatus: OrderStatus, skipToast = false) => {
      const next = STATUS_NEXT[currentStatus];
      if (!next) return;

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: next } : o)),
      );

      const { error } = await supabase
        .from("orders")
        .update({ status: next })
        .eq("id", orderId);

      if (error) {
        showOrderToast("Erro ao atualizar pedido.", "error");
        await fetchOrders();
      } else if (!skipToast) {
        showOrderToast(STATUS_TOAST[next]);
      }
    },
    [supabase, fetchOrders],
  );

  /* ── Cancel ── */
  const handleCancelOrder = useCallback(
    async (orderId: string) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "cancelled" } : o)),
      );

      const { error } = await supabase
        .from("orders")
        .update({ status: "cancelled" })
        .eq("id", orderId);

      if (error) {
        showOrderToast("Erro ao cancelar pedido.", "error");
        await fetchOrders();
      } else {
        showOrderToast(STATUS_TOAST.cancelled);
      }
    },
    [supabase, fetchOrders],
  );

  /* ── Derived ── */
  const pendingOrdersCount = orders.filter(
    (o) => o.status === "pending",
  ).length;
  const acceptedOrdersCount = orders.filter(
    (o) => o.status === "accepted",
  ).length;
  const preparingOrdersCount = orders.filter(
    (o) => o.status === "preparing",
  ).length;
  const outForDeliveryCount = orders.filter(
    (o) => o.status === "out_for_delivery",
  ).length;

  const active = orders
    .filter((o) => !["delivered", "cancelled"].includes(o.status))
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    );
  const done = orders
    .filter((o) => ["delivered", "cancelled"].includes(o.status))
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );

  const filteredActive =
    filter === "all"
      ? active
      : filter === "accepted"
        ? active.filter((o) => o.status === "accepted")
        : filter === "preparing"
          ? active.filter((o) => o.status === "preparing")
          : active.filter((o) => o.status === filter);

  const soldOrders = orders.filter((o) => o.status === "delivered");
  const soldCount = soldOrders.length;
  const soldTotal = soldOrders.reduce((acc, order) => {
    const itemsTotal = order.order_items.reduce((sum, item) => {
      const addonsTotal =
        item.selected_addons?.reduce(
          (sumAddon, addon) => sum + Number(addon.price),
          0,
        ) ?? 0;
      return sum + (Number(item.unit_price) + addonsTotal) * Number(item.quantity);
    }, 0);
    return acc + itemsTotal + Number(order.delivery_fee ?? 0) - Number(order.discount_amount ?? 0);
  }, 0);

  useEffect(() => {
    setPendingCount(pendingOrdersCount);
  }, [pendingOrdersCount, setPendingCount]);

  useEffect(() => {
    return () => setPendingCount(0);
  }, [setPendingCount]);

  const filterOptions: { id: OrderFilter; label: string; count: number }[] = [
    { id: "all", label: "Todos", count: active.length },
    { id: "pending", label: "Pendentes", count: pendingOrdersCount },
    { id: "accepted", label: "Aceitos", count: acceptedOrdersCount },
    { id: "preparing", label: "Em preparo", count: preparingOrdersCount },
    { id: "out_for_delivery", label: "Na entrega", count: outForDeliveryCount },
  ];

  if (!tenant) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-accent" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-bg text-text selection:bg-accent/30 font-sans relative">
      <div className="bg-noise pointer-events-none" />
      <div className="fixed top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-accent/5 blur-[120px] rounded-full pointer-events-none" />

      <section className="relative p-4 pt-6 md:p-12 lg:ml-64">
        <header className="mb-2 flex flex-col gap-2">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold tracking-tight text-text">
              {tenant.name} · Pedidos de hoje
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ConnectionBadge
              status={connStatus}
              onRetry={() => {
                retryCountRef.current = 0;
                setConnStatus("connecting");
                stopPolling();
                toast.dismiss("realtime-failed");
                subscribeRealtime();
              }}
            />
            {soundLoaded &&
              (soundEnabled ? (
                <button
                  type="button"
                  onClick={disableSound}
                  aria-label="Desligar som de novos pedidos"
                  title="Desligar som de novos pedidos"
                  className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border border-border bg-surface-2 text-xs font-bold text-text transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 motion-reduce:transition-none"
                >
                  <Bell size={18} weight="fill" aria-hidden="true" className="text-success" />
                  <span className="text-xs font-medium text-success">Som ativado</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={enableSound}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-bold text-text transition-colors hover:border-primary/50 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 active:scale-95 motion-reduce:transition-none"
                >
                  <BellSlash size={18} weight="duotone" aria-hidden="true" />
                  <span className="text-xs hidden sm:inline">Ativar som</span>
                  <span className="text-xs sm:hidden">Som</span>
                </button>
              ))}
          </div>
        </header>

        {soundLoaded && !soundEnabled && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-full max-w-2xl p-6 rounded-2xl border-2 border-warning bg-warning/15 p-5 shadow-xl text-center md:text-left lg:left-auto">
            <div className="flex flex-col md:flex-row items-center md:items-center gap-4 md:gap-6">
              <BellSlash
                size={32}
                weight="duotone"
                className="shrink-0 text-warning"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-bold text-text">🔔 Som desligado. Toque aqui para ativar o aviso de novos pedidos</p>
                <p className="text-sm text-text-muted">
                  Você não ouvirá o alerta sonoro ao receber novos pedidos na cozinha.
                </p>
              </div>
              <button
                type="button"
                onClick={enableSound}
                className="min-h-[48px] rounded-xl bg-warning px-6 text-base font-bold text-white transition-colors hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-warning/70 active:scale-95 motion-reduce:transition-none shrink-0"
              >
                Ativar aviso sonoro
              </button>
            </div>
          </div>
        )}

        <div className="mb-6 space-y-3 md:hidden relative">
          <div
            className="flex gap-2 overflow-x-auto pb-2 pr-2 snap-x snap-mandatory scrollbar-hide"
            role="group"
            aria-label="Filtrar pedidos"
          >
            <div className="absolute inset-0 pointer-events-none z-10 bg-gradient-to-r from-bg via-transparent to-transparent" />
            {filterOptions.map((option) => {
              const isActive = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilter(option.id)}
                  aria-pressed={isActive}
                  className={`snap-start flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl border px-4 text-base font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 motion-reduce:transition-none ${
                    isActive
                      ? "border-primary/40 bg-primary/10 text-text"
                      : "border-border bg-surface-2 text-text-muted hover:text-text"
                  }`}
                >
                  {option.label}
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-surface-2 text-text-muted"
                    }`}
                  >
                    {option.count}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="absolute inset-0 pointer-events-none z-10 bg-gradient-to-l from-bg via-transparent to-transparent" />
        </div>

        {/* Resumo do dia */}
        <div className="mb-6 rounded-2xl border-2 border-success/30 bg-success/5 p-4 md:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success">
                <CheckCircleIcon size={24} weight="fill" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-success">Vendidos hoje</p>
                <p className="text-sm text-text-muted">
                  {soldCount === 0
                    ? "Nenhum pedido entregue ainda hoje."
                    : `${soldCount} ${soldCount === 1 ? "pedido entregue" : "pedidos entregues"}.`}
                </p>
              </div>
            </div>
            <div className="flex items-end gap-2 sm:text-right">
              <span className="text-3xl font-extrabold tracking-tight text-text">
                {formatCurrency(soldTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Linha compacta única de contadores no mobile em vez de 4 cards gigantes */}
        <div className="mb-6 grid grid-cols-4 gap-2 md:hidden">
          <div className={`p-3 rounded-xl border text-center ${pendingOrdersCount > 0 ? "border-warning bg-warning/15 text-warning" : "border-border bg-surface text-text-muted"}`}>
            <span className="block text-xs font-semibold uppercase">Pendentes</span>
            <span className="text-xl font-bold">{pendingOrdersCount}</span>
          </div>
          <div className="p-3 rounded-xl border border-border bg-surface text-center text-text">
            <span className="block text-xs font-semibold uppercase text-text-muted">Aceitos</span>
            <span className="text-xl font-bold">{acceptedOrdersCount}</span>
          </div>
          <div className="p-3 rounded-xl border border-border bg-surface text-center text-text">
            <span className="block text-xs font-semibold uppercase text-text-muted">Preparo</span>
            <span className="text-xl font-bold">{preparingOrdersCount}</span>
          </div>
          <div className="p-3 rounded-xl border border-border bg-surface text-center text-text">
            <span className="block text-xs font-semibold uppercase text-text-muted">Entrega</span>
            <span className="text-xl font-bold">{outForDeliveryCount}</span>
          </div>
        </div>

        <div className="mb-12 hidden grid-cols-1 gap-6 sm:grid-cols-2 md:mb-16 md:grid lg:grid-cols-4">
          <StatCard
            label="Pendentes"
            value={pendingOrdersCount.toString()}
            highlighted={pendingOrdersCount > 0}
            tone={pendingOrdersCount > 0 ? "warning" : "normal"}
          />
          <StatCard
            label="Aceitos"
            value={acceptedOrdersCount.toString()}
          />
          <StatCard
            label="Em Preparo"
            value={preparingOrdersCount.toString()}
          />
          <StatCard
            label="Na Entrega"
            value={outForDeliveryCount.toString()}
          />
        </div>

        <div className="mb-4 flex items-center justify-between gap-3 md:mb-8">
          <h2 className="text-xl font-bold tracking-tight text-text md:text-2xl">
            Monitor da Cozinha
          </h2>
          <div className="flex shrink-0 items-center gap-3">
            {connStatus === "polling" || connStatus === "failed" ? (
              <span className="text-sm font-bold text-warning">
                Polling 30s
              </span>
            ) : null}
            <button
              type="button"
              onClick={fetchOrders}
              className="flex min-h-[48px] items-center gap-2 rounded-xl border border-border bg-surface-2 px-4 text-base font-bold text-primary transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
              <ArrowClockwise
                size={20}
                className={loading ? "animate-spin motion-reduce:animate-none" : ""}
                aria-hidden="true"
              />{" "}
              Atualizar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-6 xl:grid-cols-3">
            {filteredActive.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                now={now}
                onUpdateStatus={handleUpdateStatus}
                onCancel={handleCancelOrder}
                setUndoStatus={setUndoStatus}
                slug={slug}
              />
            ))}

          {filteredActive.length === 0 && !loading && (
            <div className="col-span-full flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-border py-20 text-center lg:py-28">
              <Receipt
                size={64}
                weight="thin"
                className="mb-6 opacity-40"
                aria-hidden="true"
              />
              <p className="text-xl text-text-muted">
                Nenhum pedido na fila agora.
              </p>
              <p className="mt-2 text-sm text-text-muted">
                Novos pedidos aparecem aqui automaticamente.
              </p>
            </div>
          )}
        </div>

        {done.length > 0 && (
          <>
            <h2 className="mb-6 mt-12 text-xl font-bold tracking-tight text-text-secondary md:mt-16">
              Finalizados hoje
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
              {done.slice(0, 9).map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  now={now}
                  onUpdateStatus={handleUpdateStatus}
                  onCancel={handleCancelOrder}
                  setUndoStatus={setUndoStatus}
                  compact
                  slug={slug}
                />
              ))}
            </div>
          </>
        )}
      </section>
      {soundLoaded && soundEnabled && !soundUnlocked && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[200] lg:left-[calc(50%+8rem)]">
          <button
            onClick={unlockSound}
            className="flex items-center gap-3 min-h-[48px] px-5 py-2 rounded-2xl bg-warning text-white font-bold text-base shadow-2xl shadow-warning/40 hover:brightness-110 active:scale-95 transition-all animate-bounce"
          >
            <Bell size={20} weight="fill" />
            Toque aqui para ativar as notificações sonoras
          </button>
        </div>
      )}

      {undoStatus && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[200] w-full max-w-md p-4"
        >
          <div
            className="flex items-center gap-2 rounded-2xl border border-warning bg-warning/10 px-4 py-3 shadow-xl text-left"
          >
            <span className="text-sm font-semibold text-text">
              Pedido #{String(undoStatus.orderNumber).padStart(4, "0")} enviado{" "}
              {undoStatus.actionLabel.toLowerCase()}
            </span>
            <button
              type="button"
              onClick={() => {
                handleUpdateStatus(
                  undoStatus.orderId,
                  undoStatus.previousStatus,
                  true,
                );
                setUndoStatus(null);
              }}
              className="ml-auto text-sm font-bold text-warning hover:underline"
            >
              Desfazer
            </button>
          </div>
        </div>
      )}

      <PwaInstallBanner />
    </main>
  );
}

/* ── ConnectionBadge ─────────────────────────────────────────── */

function ConnectionBadge({
  status,
  onRetry,
}: {
  status: ConnectionStatus;
  onRetry: () => void;
}) {
  const map: Record<
    ConnectionStatus,
    { icon: React.ReactNode; label: string; cls: string }
  > = {
    connecting: {
      icon: <WifiLow size={18} className="animate-pulse text-warning" />,
      label: "Conectando...",
      cls: "border-warning/30 text-warning bg-warning/15",
    },
    live: {
      icon: <WifiHigh size={18} className="text-success" />,
      label: "Conectado",
      cls: "border-success/30 text-success bg-success/15",
    },
    reconnecting: {
      icon: <WifiLow size={18} className="animate-pulse text-warning" />,
      label: "Conectando...",
      cls: "border-warning/30 text-warning bg-warning/15",
    },
    polling: {
      icon: <ArrowClockwise size={18} className="animate-spin text-warning" />,
      label: "Conectando...",
      cls: "border-warning/30 text-warning bg-warning/15",
    },
    failed: {
      icon: <WifiSlash size={18} className="text-danger" />,
      label: "Sem conexão. Os pedidos novos podem não aparecer",
      cls: "border-danger/40 text-danger bg-danger/15 font-bold",
    },
  };

  const { icon, label, cls } = map[status];

  return (
    <div
      className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-bold transition-all ${cls}`}
    >
      {icon}
      <span>{label}</span>
      {(status === "failed" || status === "reconnecting" || status === "polling") && (
        <button
          onClick={onRetry}
          className="ml-2 px-3 py-1.5 rounded-lg bg-surface border border-current hover:opacity-80 transition-opacity text-xs"
        >
          Tentar de novo
        </button>
      )}
    </div>
  );
}

/* ── OrderCard ───────────────────────────────────────────────── */

function OrderCard({
  order,
  now,
  onUpdateStatus,
  onCancel,
  setUndoStatus,
  compact = false,
  slug,
}: {
  order: Order;
  now: number;
  onUpdateStatus: (id: string, status: OrderStatus, skipToast?: boolean) => void;
  onCancel: (id: string) => void;
  setUndoStatus: (v: {
    orderId: string;
    previousStatus: OrderStatus;
    orderNumber: number;
    actionLabel: string;
  } | null) => void;
  compact?: boolean;
  slug?: string;
}) {
  const [showDetails, setShowDetails] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [showMoreObs, setShowMoreObs] = useState(false);
  const isDone = ["delivered", "cancelled"].includes(order.status);
  const hasNext = !!STATUS_NEXT[order.status];
  const elapsedMinutes = getElapsedMinutes(order.created_at, now);
  const urgency = getPendingUrgency(order.status, order.created_at, now);
  const phoneDigits = order.customers?.phone?.replace(/\D/g, "") ?? "";
  const whatsapp = `https://wa.me/55${phoneDigits}`;
  const telHref = phoneDigits ? `tel:${phoneDigits}` : null;
  const mapQuery = order.delivery_address
    ? [
        order.delivery_address.street,
        order.delivery_address.number,
        order.delivery_address.neighborhood,
      ]
        .filter(Boolean)
        .join(", ")
    : "";
  const mapUrl = mapQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
    : null;

  // Tempo de espera cor (média de preparo: 12 min como referência)
  const getWaitColor = () => {
    if (elapsedMinutes > 18) return "text-danger font-bold"; // > 1.5x média
    if (elapsedMinutes > 12) return "text-warning"; // acima da média
    return "text-text-muted"; // dentro da média
  };

  return (
    <>
      <div
        className={`group relative overflow-hidden rounded-2xl border-2 border-border bg-surface p-4 transition-colors motion-reduce:transition-none ${
          compact ? "opacity-80 hover:opacity-100" : ""
        }`}
      >
        {/* Faixa colorida lateral esquerda pelo status */}
        <div
          className={`absolute left-0 top-0 bottom-0 w-1.5 ${
            order.status === "pending"
              ? "bg-warning"
              : order.status === "accepted"
                ? "bg-text-muted"
                : order.status === "preparing"
                  ? "bg-info"
                  : order.status === "out_for_delivery"
                    ? "bg-success"
                    : "border-transparent"
          }`}
        />

        <div className="relative z-10">
          {/* Topo: número do pedido grande + horário + há X min + selo de status */}
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-base font-bold text-primary">
                  #{String(order.order_number).padStart(4, "0")}
                </span>
                <span className="text-sm font-medium text-text-muted">
                  {format(new Date(order.created_at), "HH:mm")}
                </span>
                {!isDone && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs font-medium ${getWaitColor()}`}
                  >
                    <Timer size={12} weight="fill" aria-hidden="true" />
                    há {elapsedMinutes} min
                    {urgency?.label ? ` · ${urgency.label}` : ""}
                  </span>
                )}
              </div>
              <h3 className="line-clamp-2 break-words text-lg font-bold tracking-tight text-text md:text-xl">
                {order.customers?.name ?? "Cliente"}
              </h3>
              {order.bills?.tables && (
                <span className="text-sm font-bold text-primary">
                  {order.bills.tables.label ??
                    `Mesa ${order.bills.tables.number}`}
                </span>
              )}
            </div>
            <StatusBadge status={order.status} />
          </div>

          {/* Itens */}
          <div className="space-y-2 mb-3">
            {order.order_items?.slice(0, 2).map((item) => {
              const addonsTotal =
                item.selected_addons?.reduce(
                  (sum, a) => sum + Number(a.price),
                  0,
                ) ?? 0;
              const itemTotal =
                (Number(item.unit_price) + addonsTotal) *
                Number(item.quantity);
              return (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-start gap-1 text-base font-semibold text-text leading-tight">
                      <span className="mr-1 text-text-muted">
                        {item.quantity}×
                      </span>
                      {item.product_name}
                    </div>
                    {item.selected_addons && item.selected_addons.length > 0 && (
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {item.selected_addons.map((addon) => (
                          <span
                            key={addon.name}
                            className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-text-muted"
                          >
                            +{addon.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-base font-semibold text-text">
                    {formatCurrency(itemTotal)}
                  </span>
                </div>
              );
            })}
            {order.order_items?.length > 2 && (
              <p className="mt-1 pt-1 text-xs font-bold text-primary border-t border-border">
                + {order.order_items.length - 2} itens…
              </p>
            )}
          </div>

          {/* Observação do cliente */}
          {order.observation && (
            <div
              className="mb-3 rounded-xl border border-warning/40 bg-warning/10 p-3"
            >
              <p className="mb-1 text-sm font-semibold text-warning">
                Observação do cliente
              </p>
              <p
                className={`break-words italic text-text ${
                  showMoreObs ? "" : "line-clamp-3"
                } cursor-pointer hover:underline`}
                onClick={() => setShowMoreObs(!showMoreObs)}
              >
                "{order.observation}"
              </p>
              {order.observation.length > 80 && (
                <button
                  type="button"
                  onClick={() => setShowMoreObs(!showMoreObs)}
                  className="text-xs font-bold text-primary mt-1"
                >
                  {showMoreObs ? "Ver menos" : "Ver mais"}
                </button>
              )}
            </div>
          )}

          {/* Linha secundária: endereço + pagamento */}
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3 text-sm text-text-muted">
            {order.delivery_address && (
              <div className="flex items-start gap-1">
                <MapPin size={12} className="mt-0.5 shrink-0" />
                <span className="line-clamp-1">
                  {order.delivery_address.street},{" "}
                  {order.delivery_address.number}
                </span>
              </div>
            )}
            <span className="shrink-0">
              Pagamento: {getPaymentLabel(order.payment_method)}
            </span>
          </div>

          {/* Total (máx 20px, não o maior elemento) */}
          <div className="mt-2 flex items-end justify-between gap-2 border-t border-border pt-3">
            <span className="text-xs font-semibold text-text-muted">
              Total
            </span>
            <span className="text-lg font-bold tracking-tight text-text whitespace-nowrap">
              {formatCurrency(Number(order.total))}
            </span>
          </div>

          {/* Ações */}
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className="flex min-h-[48px] items-center justify-center rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold text-text transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 motion-reduce:transition-none"
              >
                Detalhes
              </button>
              <Link
                href={`/${slug}/painel/print/${order.id}`}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold text-text transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 motion-reduce:transition-none"
              >
                <PrinterIcon size={16} weight="bold" aria-hidden="true" />
                Imprimir
              </Link>
            </div>
            {hasNext ? (
              <button
                type="button"
                onClick={() => {
                  setUndoStatus({
                    orderId: order.id,
                    previousStatus: order.status,
                    orderNumber: order.order_number,
                    actionLabel: STATUS_ACTION[order.status] ?? "",
                  });
                  onUpdateStatus(order.id, order.status);
                }}
                className={`w-full min-h-[56px] rounded-xl px-4 py-3 text-base font-bold text-white shadow-lg transition-colors hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary/70 active:scale-[0.98] motion-reduce:transition-none ${
                  order.status === "pending"
                    ? "bg-warning text-white"
                    : order.status === "accepted"
                      ? "bg-info text-white"
                      : order.status === "preparing"
                        ? "bg-success text-white"
                        : "bg-primary text-white"
                }`}
              >
                {STATUS_ACTION[order.status]}
              </button>
            ) : (
              <div className="w-full rounded-xl border border-border bg-surface-2 py-3 text-center text-sm font-semibold text-text-muted">
                {STATUS_LABEL[order.status]}
              </div>
            )}
            {order.status === "pending" && (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-4 py-3 text-sm font-bold text-text-secondary transition-colors hover:border-danger/30 hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger/70 active:scale-[0.98] motion-reduce:transition-none"
              >
                <X size={16} weight="bold" aria-hidden="true" />
                Cancelar pedido
              </button>
            )}
          </div>
        </div>
      </div>

      {showDetails && (
        <div className="fixed inset-0 z-[110] flex justify-end">
          <div
            className="absolute inset-0 bg-bg/80 backdrop-blur-sm"
            onClick={() => setShowDetails(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className="relative h-dvh w-full overflow-y-auto border-l border-border bg-surface p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl animate-in slide-in-from-right duration-300 motion-reduce:animate-none md:max-w-md md:p-8"
          >
            <div className="mb-6 flex items-center justify-between gap-3 md:mb-8">
              <div className="min-w-0">
                <p className="mb-1 text-sm font-semibold text-primary">
                  Pedido #{String(order.order_number).padStart(4, "0")}
                </p>
                <h2
                  id="order-details-title"
                  className="text-2xl font-bold tracking-tighter text-text"
                >
                  Detalhes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                aria-label="Fechar detalhes do pedido"
                className="flex size-12 shrink-0 items-center justify-center rounded-full text-text transition-colors hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
              >
                <X size={24} aria-hidden="true" />
              </button>
            </div>

            <div className="mb-6 rounded-2xl border border-border bg-surface-2 p-4 md:p-5">
              <p className="mb-3 text-sm font-semibold text-text-muted">
                Cliente
              </p>
              <h4 className="break-words text-base font-bold text-text">
                {order.customers?.name}
              </h4>
              <p className="mb-4 break-words text-sm text-text-secondary">
                {order.customers?.phone}
              </p>
              <div className="flex flex-wrap gap-2">
                {telHref && (
                  <a
                    href={telHref}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-border bg-surface-2 px-4 text-base font-bold text-text transition-colors hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  >
                    <Phone size={20} weight="fill" aria-hidden="true" />
                    Ligar
                  </a>
                )}
                {phoneDigits && (
                  <a
                    href={whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#25D366] px-4 text-base font-bold text-white transition-colors hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  >
                    <WhatsappLogo size={20} weight="fill" aria-hidden="true" />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>

            {order.delivery_address && (
              <div className="mb-6 rounded-2xl border border-border bg-surface-2 p-4 md:p-5">
                <p className="mb-3 text-sm font-semibold text-text-muted">
                  Endereço
                </p>
                <div className="flex gap-3 text-text">
                  <MapPin
                    size={18}
                    className="mt-0.5 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 text-sm">
                    <p className="break-words font-bold">
                      {order.delivery_address.street},{" "}
                      {order.delivery_address.number}
                      {order.delivery_address.complement
                        ? ` — ${order.delivery_address.complement}`
                        : ""}
                    </p>
                    <p className="break-words text-text-secondary">
                      {order.delivery_address.neighborhood}
                    </p>
                  </div>
                </div>
                {mapUrl && (
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-border bg-surface-2 px-4 text-base font-bold text-primary transition-colors hover:bg-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                  >
                    <MapPin size={20} weight="fill" aria-hidden="true" />
                    Abrir no mapa
                  </a>
                )}
              </div>
            )}

            <div className="mb-6">
              <p className="mb-3 text-sm font-semibold text-text-muted">
                Itens
              </p>
              <div className="space-y-2">
                {order.order_items?.map((item) => {
                  const addonsTotal =
                    item.selected_addons?.reduce(
                      (sum, addon) => sum + Number(addon.price),
                      0,
                    ) ?? 0;
                  const itemTotal =
                    (Number(item.unit_price) + addonsTotal) *
                    Number(item.quantity);

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-border bg-bg/50 p-4"
                    >
                      <div className="flex items-start justify-between gap-3 text-sm font-bold text-text">
                        <span className="min-w-0 break-words">
                          {item.quantity}× {item.product_name}
                        </span>
                        <span className="shrink-0 whitespace-nowrap">
                          {formatCurrency(itemTotal)}
                        </span>
                      </div>
                      {item.selected_addons?.map((addon) => (
                        <p
                          key={addon.name}
                          className="ml-3 mt-1 break-words text-[11px] text-text-secondary"
                        >
                          + {addon.name} · {formatCurrency(Number(addon.price))}
                        </p>
                      ))}
                      {item.observation && (
                        <p className="ml-3 mt-1 break-words text-[11px] italic text-text-secondary">
                          "{item.observation}"
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {order.observation && (
              <div className="mb-6 rounded-xl border border-warning/40 bg-warning/10 p-4">
                <p className="mb-1 text-sm font-semibold text-warning">
                  Observação do cliente
                </p>
                <p className="break-words text-sm italic text-text">
                  "{order.observation}"
                </p>
              </div>
            )}

            <div className="space-y-2 border-t border-border pt-5">
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-text-secondary">Pagamento</span>
                <span className="max-w-[60%] break-words text-right font-semibold text-text">
                  {getPaymentLabel(order.payment_method)}
                </span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-text-secondary">Subtotal</span>
                <span className="whitespace-nowrap text-text">
                  {formatCurrency(Number(order.subtotal))}
                </span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-text-secondary">Entrega</span>
                <span className="whitespace-nowrap text-text">
                  {formatCurrency(Number(order.delivery_fee))}
                </span>
              </div>
              <div className="flex justify-between gap-3 pt-3 text-xl font-bold text-accent">
                <span>Total</span>
                <span className="whitespace-nowrap">
                  {formatCurrency(Number(order.total))}
                </span>
              </div>
            </div>

            {hasNext && (
              <button
                type="button"
                onClick={() => {
                  setUndoStatus({
                    orderId: order.id,
                    previousStatus: order.status,
                    orderNumber: order.order_number,
                    actionLabel: STATUS_ACTION[order.status] ?? "",
                  });
                  onUpdateStatus(order.id, order.status, true);
                  setShowDetails(false);
                }}
                className={`mt-8 min-h-[56px] w-full rounded-xl px-4 py-3 text-base font-bold text-white shadow-lg transition-colors hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary/70 active:scale-[0.98] motion-reduce:transition-none ${
                  order.status === "pending"
                    ? "bg-warning text-white"
                    : order.status === "accepted"
                      ? "bg-info text-white"
                      : order.status === "preparing"
                        ? "bg-success text-white"
                        : "bg-primary text-white"
                }`}
              >
                {STATUS_ACTION[order.status]}
              </button>
            )}
            {order.status === "pending" && (
              <button
                type="button"
                onClick={() => {
                  setConfirmCancel(true);
                  setShowDetails(false);
                }}
                className="mt-2 min-h-11 w-full rounded-2xl border border-border bg-transparent px-3 py-2.5 text-sm font-bold text-text-secondary transition-colors hover:border-red-500/30 hover:text-red-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 motion-reduce:transition-none"
              >
                Recusar pedido
              </button>
            )}
          </div>
        </div>
      )}

      {confirmCancel && (
        <div className="fixed inset-0 z-[130] flex items-end justify-center p-4 sm:items-center">
          <div
            className="absolute inset-0 bg-bg/80 backdrop-blur-sm"
            onClick={() => setConfirmCancel(false)}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`cancel-order-title-${order.id}`}
            aria-describedby={`cancel-order-desc-${order.id}`}
            className="relative w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-2xl"
          >
            <h3
              id={`cancel-order-title-${order.id}`}
              className="text-lg font-bold text-text"
            >
              Cancelar pedido?
            </h3>
            <p
              id={`cancel-order-desc-${order.id}`}
              className="mt-2 text-sm text-text-secondary"
            >
              O pedido será marcado como cancelado e esta ação não pode ser
              desfeita.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                className="min-h-11 rounded-xl border border-border bg-surface px-4 text-sm font-bold text-text transition-colors hover:bg-surface-alt focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/70"
              >
                Manter pedido
              </button>
              <button
                type="button"
                onClick={() => {
                  onCancel(order.id);
                  setConfirmCancel(false);
                }}
                className="min-h-11 rounded-xl border border-red-500/30 bg-red-500/10 px-4 text-sm font-bold text-red-500 transition-colors hover:bg-red-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
              >
                Sim, cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ── Sub-components ──────────────────────────────────────────── */

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <div
      className={`shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1 text-sm font-semibold ${STATUS_STYLE[status]}`}
    >
      {STATUS_LABEL[status]}
    </div>
  );
}

function StatSmall({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-surface border border-border px-4 py-3 rounded-xl flex items-center gap-4">
      {icon}
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-text-muted">
          {label}
        </span>
        <span className="text-lg font-bold text-text tracking-tight">
          {value}
        </span>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  highlighted = false,
  isCurrency = false,
  tone = "normal",
}: {
  label: string;
  value: string;
  highlighted?: boolean;
  isCurrency?: boolean;
  tone?: "normal" | "warning";
}) {
  const borderCls = tone === "warning" ? "border-warning/60 bg-warning/10 shadow-lg" : highlighted ? "border-primary/50 shadow-lg" : "border-border";
  const labelCls = tone === "warning" ? "text-warning" : highlighted ? "text-primary" : "text-text-muted";

  return (
    <div
      className={`p-6 rounded-2xl border-2 bg-surface transition-all ${borderCls}`}
    >
      <p
        className={`mb-2 text-base font-semibold ${labelCls}`}
      >
        {label}
      </p>
      <span
        className={`block font-bold tracking-tight text-text ${isCurrency ? "text-3xl" : "text-5xl"}`}
      >
        {value}
      </span>
    </div>
  );
}
