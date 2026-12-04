import { useEffect, useRef } from 'react';
import { getGlassPoint } from '../lib/glass';

export function usePointerGlass<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let opacity = 0;
    let frame = 0;

    const render = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      opacity += ((targetX || targetY ? 1 : 0) - opacity) * 0.08;
      element.style.setProperty('--glass-x', currentX.toFixed(4));
      element.style.setProperty('--glass-y', currentY.toFixed(4));
      element.style.setProperty('--glass-opacity', opacity.toFixed(4));
      frame = window.requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else if (frame === 0) {
        frame = window.requestAnimationFrame(render);
      }
    };

    const handleMove = (event: PointerEvent) => {
      const point = getGlassPoint(event.clientX, event.clientY, element.getBoundingClientRect());
      targetX = point.x;
      targetY = point.y;
    };

    const handleLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    element.addEventListener('pointermove', handleMove, { passive: true });
    element.addEventListener('pointerleave', handleLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    frame = window.requestAnimationFrame(render);

    return () => {
      element.removeEventListener('pointermove', handleMove);
      element.removeEventListener('pointerleave', handleLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.cancelAnimationFrame(frame);
    };
  }, [enabled]);

  return ref;
}
