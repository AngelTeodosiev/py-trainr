import { useCallback, useEffect, useRef } from "react";
import { registerFlusher } from "../progress/pendingSaves";

/**
 * A debounced version of `callback`. Pending calls are flushed on unmount, so leaving a page
 * right after typing still saves.
 */
export function useDebounced<A extends unknown[]>(callback: (...args: A) => void, delayMs: number) {
  const callbackRef = useRef(callback);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<A | undefined>(undefined);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const args = pending.current;
    pending.current = undefined;
    if (args) callbackRef.current(...args);
  }, []);

  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    pending.current = undefined;
  }, []);

  useEffect(() => flush, [flush]);

  // An app reload (e.g. to apply an update) flushes too.
  useEffect(() => registerFlusher(flush), [flush]);

  const call = useCallback(
    (...args: A) => {
      pending.current = args;
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, delayMs);
    },
    [delayMs, flush],
  );

  return { call, flush, cancel };
}
