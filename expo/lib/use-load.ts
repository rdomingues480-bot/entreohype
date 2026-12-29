import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

/** Loads on focus and on demand; keeps the last data while refreshing so the screen never blanks. */
export function useLoad<T>(fn: () => Promise<T>, key: string) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const run = useRef(0);
  const lastKey = useRef(key);

  const load = useCallback(
    async (pull: boolean) => {
      const id = ++run.current;
      if (lastKey.current !== key) {
        lastKey.current = key;
        setData(null);
      }
      if (pull) setRefreshing(true);
      try {
        const next = await fnRef.current();
        if (id !== run.current) return;
        setData(next);
        setFailed(false);
      } catch {
        if (id !== run.current) return;
        setFailed(true);
      } finally {
        if (id === run.current) setRefreshing(false);
      }
    },
    [key],
  );

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load]),
  );

  return { data, failed, refreshing, loading: data === null && !failed, reload: () => load(false), refresh: () => load(true) };
}
