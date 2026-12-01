import { useCallback, useEffect, useState } from "react";
import { fetchNotifications } from "./api";
import { useSession } from "./auth";
import type { AppNotification } from "./types";

export function useNotifications() {
  const { session } = useSession();
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<AppNotification[]>([]);

  const refresh = useCallback(async () => {
    if (!session) {
      setUnread(0);
      setItems([]);
      return;
    }
    try {
      const res = await fetchNotifications();
      setUnread(res.unread);
      setItems(res.items);
    } catch {
      // notifications are best-effort; never interrupt the UI
    }
  }, [session]);

  useEffect(() => {
    if (!session) {
      setUnread(0);
      setItems([]);
      return;
    }
    void refresh();
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void refresh();
    }, 30000);
    return () => clearInterval(timer);
  }, [session, refresh]);

  return { unread, items, refresh };
}
