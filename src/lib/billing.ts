import { useCallback, useEffect, useState } from "react";
import { fetchBilling } from "@/lib/api";
import { useSession } from "@/lib/auth";
import type { BillingInfo } from "@/lib/types";

export function useBilling() {
  const { session } = useSession();
  const [info, setInfo] = useState<BillingInfo | null>(null);
  const refresh = useCallback(async () => {
    if (!session) {
      setInfo(null);
      return null;
    }
    const billing = await fetchBilling();
    setInfo(billing);
    return billing;
  }, [session]);
  useEffect(() => {
    void refresh().catch(() => setInfo(null));
  }, [refresh]);
  return { info, refresh, setInfo };
}
