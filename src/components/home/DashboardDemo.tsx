"use client";

import {
  BookOpen,
  CashRegister,
  CookingPot,
  Gear,
  Receipt,
} from "@phosphor-icons/react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";

type DemoStatus = "pending" | "preparing" | "out_for_delivery" | "delivered";

type DemoItem = {
  name: string;
  quantity: number;
  price: number;
};

type DemoOrder = {
  id: string;
  number: number;
  customer: string;
  items: DemoItem[];
  status: DemoStatus;
  stageTicks: number;
  total: number;
};

type DemoState = {
  orders: DemoOrder[];
  totalToday: number;
  nextNumber: number;
  ticks: number;
};

type DemoTick = { type: "tick" };

const TICK_MS = 1000;
const SPAWN_EVERY_TICKS = 3;
const MAX_ACTIVE_ORDERS = 4;

const STAGE_TICKS: Record<DemoStatus, number> = {
  pending: 3,
  preparing: 3,
  out_for_delivery: 3,
  delivered: 1,
};

const STATUS_ORDER: Record<DemoStatus, number> = {
  pending: 0,
  preparing: 1,
  out_for_delivery: 2,
  delivered: 3,
};

const STATUS_META: Record<
  DemoStatus,
  { label: string; dot: string; badge: string }
> = {
  pending: {
    label: "Pendente",
    dot: "bg-amber-500",
    badge: "border-amber-500/30 bg-amber-500/10 text-text",
  },
  preparing: {
    label: "Em preparo",
    dot: "bg-accent",
    badge: "border-accent/30 bg-accent/10 text-text",
  },
  out_for_delivery: {
    label: "Na entrega",
    dot: "bg-cyan-500",
    badge: "border-cyan-500/30 bg-cyan-500/10 text-text",
  },
  delivered: {
    label: "Entregue",
    dot: "bg-emerald-500",
    badge: "border-emerald-500/30 bg-emerald-500/10 text-text",
  },
};

const ORDER_TEMPLATES: { items: DemoItem[] }[] = [
  {
    items: [
      { name: "X-Burger", quantity: 1, price: 18.9 },
      { name: "Batata média", quantity: 1, price: 8.9 },
      { name: "Refrigerante lata", quantity: 1, price: 6 },
    ],
  },
  {
    items: [
      { name: "Pastel de queijo", quantity: 2, price: 7.5 },
      { name: "Café com leite", quantity: 1, price: 5 },
    ],
  },
  {
    items: [
      { name: "X-Salada", quantity: 1, price: 21.9 },
      { name: "Batata média", quantity: 1, price: 8.9 },
    ],
  },
  {
    items: [
      { name: "Misto quente", quantity: 1, price: 12 },
      { name: "Suco de laranja", quantity: 1, price: 7 },
    ],
  },
];

const SIDEBAR_ITEMS = [
  { icon: Receipt, label: "Pedidos", active: true },
  { icon: CookingPot, label: "Cardápio", active: false },
  { icon: BookOpen, label: "Histórico", active: false },
  { icon: CashRegister, label: "Comanda", active: false },
  { icon: Gear, label: "Ajustes", active: false },
];

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatCount(value: number) {
  return Math.round(value).toString().padStart(2, "0");
}

function createOrder(
  number: number,
  status: DemoStatus = "pending",
  stageTicks = 0,
): DemoOrder {
  const template = ORDER_TEMPLATES[(number - 1) % ORDER_TEMPLATES.length];
  const items = template.items.map((item) => ({ ...item }));
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return {
    id: `demo-order-${number}`,
    number,
    customer: `Cliente ${((number - 1) % 8) + 1}`,
    items,
    status,
    stageTicks,
    total,
  };
}

const INITIAL_STATE: DemoState = {
  orders: [
    createOrder(1046, "pending", 0),
    createOrder(1045, "pending", 2),
    createOrder(1044, "preparing", 0),
    createOrder(1043, "out_for_delivery", 1),
  ],
  totalToday: 186.4,
  nextNumber: 1047,
  ticks: 0,
};

function demoReducer(state: DemoState, action: DemoTick): DemoState {
  if (action.type !== "tick") return state;

  const orders: DemoOrder[] = [];
  let totalToday = state.totalToday;

  for (const order of state.orders) {
    const elapsed = order.stageTicks + 1;

    if (elapsed < STAGE_TICKS[order.status]) {
      orders.push({ ...order, stageTicks: elapsed });
      continue;
    }

    if (order.status === "pending") {
      orders.push({ ...order, status: "preparing", stageTicks: 0 });
    } else if (order.status === "preparing") {
      orders.push({ ...order, status: "out_for_delivery", stageTicks: 0 });
    } else if (order.status === "out_for_delivery") {
      totalToday += order.total;
      orders.push({ ...order, status: "delivered", stageTicks: 0 });
    }
  }

  const ticks = state.ticks + 1;
  let nextNumber = state.nextNumber;

  if (
    orders.length < MAX_ACTIVE_ORDERS &&
    ticks % SPAWN_EVERY_TICKS === 0
  ) {
    orders.push(createOrder(nextNumber));
    nextNumber += 1;
  }

  return { orders, totalToday, nextNumber, ticks };
}

function AnimatedNumber({
  value,
  currency = false,
  reduceMotion,
}: {
  value: number;
  currency?: boolean;
  reduceMotion: boolean;
}) {
  const motionValue = useMotionValue(value);
  const formatter = currency ? formatBRL : formatCount;
  const display = useTransform(motionValue, (latest) => formatter(latest));

  useEffect(() => {
    if (reduceMotion) {
      motionValue.set(value);
      return;
    }

    const controls = animate(motionValue, value, {
      duration: 0.55,
      ease: "easeOut",
    });

    return () => controls.stop();
  }, [motionValue, reduceMotion, value]);

  if (reduceMotion) {
    return <>{formatter(value)}</>;
  }

  return <motion.span>{display}</motion.span>;
}

function BrowserChrome() {
  return (
    <div className="flex h-8 items-center gap-2 border-b border-border bg-surface-alt px-3">
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-red-400/80" />
        <span className="h-2 w-2 rounded-full bg-amber-400/80" />
        <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
      </div>
      <div className="mx-auto hidden min-w-0 max-w-[58%] flex-1 items-center justify-center rounded-md border border-border bg-surface px-2 py-0.5 sm:flex">
        <span className="truncate text-[8px] font-medium tracking-wide text-text-secondary">
          app.exemplo.com/painel/pedidos
        </span>
      </div>
      <span className="ml-auto text-[8px] font-bold uppercase tracking-widest text-text-secondary sm:ml-0">
        demo
      </span>
    </div>
  );
}

function DemoStatusBadge({ status }: { status: DemoStatus }) {
  const meta = STATUS_META[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide ${meta.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function DemoOrderCard({
  order,
  reduceMotion,
}: {
  order: DemoOrder;
  reduceMotion: boolean;
}) {
  const hiddenItems = order.items.length - 2;

  return (
    <motion.div
      layout
      initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        reduceMotion
          ? undefined
          : { opacity: 0, x: 24, scale: 0.96 }
      }
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="relative h-[112px] overflow-hidden rounded-2xl border border-border bg-surface/80 p-2.5 sm:h-[132px] sm:p-3"
    >
      <div className="absolute -right-10 -top-10 h-24 w-24 rounded-full bg-accent/10 blur-2xl" />

      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center rounded-full border border-accent/20 bg-accent/10 px-2 py-0.5 text-[8px] font-bold uppercase tracking-tight text-accent-hover">
              #{String(order.number).padStart(4, "0")}
            </span>
            <span className="truncate text-[9px] font-medium text-text-secondary">
              {order.customer}
            </span>
          </div>
          <div className="mt-1.5 space-y-0.5">
            {order.items.slice(0, 2).map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2 text-[10px] leading-tight"
              >
                <span className="truncate text-text-secondary">
                  <b className="mr-1 text-text">{item.quantity}x</b>
                  {item.name}
                </span>
                <span className="shrink-0 text-[9px] text-text-secondary">
                  {formatBRL(item.price * item.quantity)}
                </span>
              </div>
            ))}
            {hiddenItems > 0 && (
              <p className="text-[8px] font-bold uppercase tracking-widest text-text-secondary">
                + {hiddenItems} item
              </p>
            )}
          </div>
        </div>
        <DemoStatusBadge status={order.status} />
      </div>

      <div className="absolute inset-x-2.5 bottom-2 flex items-end justify-between border-t border-border pt-1.5 sm:inset-x-3 sm:bottom-2.5">
        <span className="text-[8px] font-black uppercase tracking-widest text-text-secondary">
          Total
        </span>
        <span className="text-sm font-bold tracking-tight text-text">
          {formatBRL(order.total)}
        </span>
      </div>
    </motion.div>
  );
}

function StatCard({
  label,
  value,
  currency = false,
  highlighted = false,
  reduceMotion,
}: {
  label: string;
  value: number;
  currency?: boolean;
  highlighted?: boolean;
  reduceMotion: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border bg-surface p-2.5 sm:p-3 ${
        highlighted
          ? "border-accent/30 ring-1 ring-accent/10"
          : "border-border"
      }`}
    >
      <p
        className={`mb-1.5 text-[8px] font-black uppercase tracking-[0.16em] ${
          highlighted ? "text-accent-hover" : "text-text-secondary"
        }`}
      >
        {label}
      </p>
      <span
        className={`block font-bold tracking-tight ${
          currency ? "text-base sm:text-lg" : "text-xl sm:text-3xl"
        } ${highlighted ? "text-accent" : "text-text"}`}
      >
        <AnimatedNumber
          value={value}
          currency={currency}
          reduceMotion={reduceMotion}
        />
      </span>
    </div>
  );
}

function DemoFrame({
  orders,
  totalToday,
  reduceMotion,
}: {
  orders: DemoOrder[];
  totalToday: number;
  reduceMotion: boolean;
}) {
  const counts = useMemo(
    () => ({
      pending: orders.filter((order) => order.status === "pending").length,
      preparing: orders.filter((order) => order.status === "preparing").length,
      outForDelivery: orders.filter(
        (order) => order.status === "out_for_delivery",
      ).length,
    }),
    [orders],
  );

  const sortedOrders = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) =>
            STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
            a.number - b.number,
        )
        .slice(0, MAX_ACTIVE_ORDERS),
    [orders],
  );

  return (
    <div
      className={`relative mx-auto max-w-full transition-transform duration-700 ${
        reduceMotion
          ? ""
          : "md:[transform:perspective(1600px)_rotateX(3deg)] md:hover:[transform:perspective(1600px)_rotateX(0deg)]"
      }`}
    >
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-accent/10">
        <BrowserChrome />

        <div className="flex bg-bg text-text">
          <aside className="hidden w-[168px] shrink-0 flex-col border-r border-border bg-surface p-4 md:flex">
            <div className="mb-6 text-[13px] font-bold tracking-tighter text-accent-hover">
              The Order Flow
            </div>
            <nav className="space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 ${
                      item.active
                        ? "border-accent/20 bg-accent/10 text-accent-hover shadow-[0_0_20px_rgba(124,58,237,0.05)]"
                        : "border-transparent text-text-secondary"
                    }`}
                  >
                    <Icon
                      size={16}
                      weight={item.active ? "fill" : "duotone"}
                      className={item.active ? "text-accent" : "text-text-muted"}
                    />
                    <span className="text-[11px] font-bold tracking-tight">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0 flex-1 p-3 sm:p-4 md:p-5">
            <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-alt px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.18em] text-accent-hover">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  Painel de Controle
                </div>
                <h2 className="mt-1.5 text-base font-bold tracking-tight text-text sm:text-xl">
                  Lanchonete Exemplo • Pedidos de hoje
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1">
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-emerald-500 ${
                      reduceMotion ? "" : "animate-pulse"
                    }`}
                  />
                  <span className="text-[8px] font-black uppercase tracking-wider text-text">
                    Ao vivo
                  </span>
                </span>
                <span className="inline-flex items-center rounded-lg border border-border bg-surface-alt px-2 py-1 text-[8px] font-black uppercase tracking-wider text-text-secondary">
                  Demonstração
                </span>
              </div>
            </div>

            <div className="mb-3 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              <StatCard
                label="Pendentes"
                value={counts.pending}
                reduceMotion={reduceMotion}
              />
              <StatCard
                label="Em preparo"
                value={counts.preparing}
                highlighted
                reduceMotion={reduceMotion}
              />
              <StatCard
                label="Na entrega"
                value={counts.outForDelivery}
                reduceMotion={reduceMotion}
              />
              <StatCard
                label="Total hoje"
                value={totalToday}
                currency
                reduceMotion={reduceMotion}
              />
            </div>

            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-tight text-text sm:text-base">
                Monitor da Cozinha
              </h3>
              <span className="text-[8px] font-black uppercase tracking-widest text-text-secondary">
                {sortedOrders.length} pedidos
              </span>
            </div>

            <div className="grid h-[472px] grid-cols-1 content-start gap-2 overflow-hidden sm:h-[272px] sm:grid-cols-2">
              <AnimatePresence mode="popLayout" initial={false}>
                {sortedOrders.map((order) => (
                  <DemoOrderCard
                    key={order.id}
                    order={order}
                    reduceMotion={reduceMotion}
                  />
                ))}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardDemo() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.2 });
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const reduceMotion = isMounted && (prefersReducedMotion ?? false);
  const [state, dispatch] = useReducer(demoReducer, INITIAL_STATE);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (reduceMotion || !isInView) return;

    const interval = setInterval(() => dispatch({ type: "tick" }), TICK_MS);

    return () => clearInterval(interval);
  }, [isInView, reduceMotion]);

  const orders = reduceMotion ? INITIAL_STATE.orders : state.orders;
  const totalToday = reduceMotion
    ? INITIAL_STATE.totalToday
    : state.totalToday;

  return (
    <div ref={sectionRef} className="relative text-left" aria-hidden="true">
      <div className="pointer-events-none absolute inset-x-6 top-8 h-[70%] rounded-[32px] bg-accent/20 blur-3xl" />
      <DemoFrame
        orders={orders}
        totalToday={totalToday}
        reduceMotion={reduceMotion}
      />
    </div>
  );
}
