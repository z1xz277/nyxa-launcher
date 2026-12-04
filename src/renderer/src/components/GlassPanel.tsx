import type { ComponentPropsWithoutRef } from 'react';
import { useApp } from '../context/AppContext';
import { usePointerGlass } from '../hooks/usePointerGlass';

export function GlassPanel({ className = '', children, ...props }: ComponentPropsWithoutRef<'div'>) {
  const { settings } = useApp();
  const ref = usePointerGlass<HTMLDivElement>(!settings.reduceMotion);
  return (
    <div ref={ref} className={`glass-panel ${className}`} {...props}>
      <span className="glass-specular" aria-hidden="true" />
      {children}
    </div>
  );
}
