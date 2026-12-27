"use client";

import { useCallback, useEffect, useRef } from "react";

export function useDebouncedCallback<T>(
  callback: (value: T) => void,
  delay = 400,
) {
  const callbackRef = useRef(callback);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const schedule = useCallback(
    (value: T) => {
      cancel();

      timerRef.current = setTimeout(() => {
        timerRef.current = null;

        callbackRef.current(value);
      }, delay);
    },
    [cancel, delay],
  );

  const isPending = useCallback(() => {
    return timerRef.current !== null;
  }, []);

  useEffect(() => {
    return cancel;
  }, [cancel, delay]);

  return {
    schedule,
    cancel,
    isPending,
  };
}
