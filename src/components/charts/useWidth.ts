"use client";

import { useCallback, useRef, useState } from "react";

export function useWidth(initial = 640) {
  const [width, setWidth] = useState(initial);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    observer.current = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.current.observe(el);
  }, []);
  return [ref, width] as const;
}
