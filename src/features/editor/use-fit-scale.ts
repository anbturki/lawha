import { useEffect, useRef, useState } from "react";
import type { OutputSize } from "@/domain/constants";

const FALLBACK_SCALE = 0.25;

export function useFitScale(size: OutputSize) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(FALLBACK_SCALE);

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => {
      // Not getBoundingClientRect: the opening animation of the dialog shrinks that one.
      setScale(Math.min(element.clientWidth / size.width, element.clientHeight / size.height));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [size.width, size.height]);

  return { ref, scale };
}
