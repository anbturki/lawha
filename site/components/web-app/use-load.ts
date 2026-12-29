import { useCallback, useEffect, useState } from "react";

type Settled<Value> = { key: string; value: Value | null; error: unknown };

export type Load<Value> = { value: Value | null; isLoading: boolean; error: unknown; retry: () => void };

/** Keeps the last value while the next one loads, so the panel does not flash. `load` must depend on nothing but `key`. */
export function useLoad<Value>(key: string, load: () => Promise<Value>): Load<Value> {
  const [settled, setSettled] = useState<Settled<Value>>({ key: "", value: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    load().then(
      (value) => isCurrent && setSettled({ key, value, error: null }),
      (error: unknown) => isCurrent && setSettled((previous) => ({ key, value: previous.value, error })),
    );
    return () => {
      isCurrent = false;
    };
  }, [key, attempt]);

  const retry = useCallback(() => {
    setSettled((previous) => ({ ...previous, key: "", error: null }));
    setAttempt((count) => count + 1);
  }, []);

  return { value: settled.value, isLoading: settled.key !== key, error: settled.key === key ? settled.error : null, retry };
}
