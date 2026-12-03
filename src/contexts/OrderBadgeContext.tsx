"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

type OrderBadgeContextValue = {
  pendingCount: number;
  setPendingCount: (count: number) => void;
};

const OrderBadgeContext = createContext<OrderBadgeContextValue | null>(null);

export function OrderBadgeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [pendingCount, setPendingState] = useState(0);

  const setPendingCount = useCallback((count: number) => {
    setPendingState(Math.max(0, count));
  }, []);

  const value = useMemo(
    () => ({ pendingCount, setPendingCount }),
    [pendingCount, setPendingCount],
  );

  return (
    <OrderBadgeContext.Provider value={value}>
      {children}
    </OrderBadgeContext.Provider>
  );
}

export function useOrderBadge() {
  const context = useContext(OrderBadgeContext);
  if (!context) {
    throw new Error("useOrderBadge deve ser usado dentro de OrderBadgeProvider");
  }
  return context;
}
