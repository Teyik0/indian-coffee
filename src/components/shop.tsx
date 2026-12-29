import type { ReactNode } from "react";
import { createContext, use, useMemo } from "react";
import type { Ordering, ShopAddress } from "../lib/api";
import type { Rechop } from "../lib/shop";
import { shopOf } from "../lib/shop";

interface Shop {
  /** Null while the restaurant does not take orders online. */
  ordering: Ordering | null;
  rechop: Rechop;
}

const ShopContext = createContext<Shop | null>(null);

export function ShopProvider({
  address,
  children,
  ordering,
}: {
  address: ShopAddress;
  children: ReactNode;
  ordering: Ordering | null;
}) {
  const { apiUrl, storeId } = address;
  const shop = useMemo(
    () => ({ ordering, rechop: shopOf({ apiUrl, storeId }) }),
    [apiUrl, ordering, storeId]
  );
  return <ShopContext value={shop}>{children}</ShopContext>;
}

export function useShop(): Shop {
  const shop = use(ShopContext);
  if (!shop) {
    throw new Error("useShop needs a ShopProvider above it");
  }
  return shop;
}

/** The client and where to order, or null while ordering is closed. */
export function useOrdering() {
  const { ordering, rechop } = useShop();
  return ordering && { ordering, rechop };
}
