export interface GlassPoint {
  x: number;
  y: number;
}

export interface GlassBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function getGlassPoint(clientX: number, clientY: number, bounds: GlassBounds): GlassPoint {
  if (bounds.width <= 0 || bounds.height <= 0) {
    return { x: 0, y: 0 };
  }
  return {
    x: Math.max(-1, Math.min(1, ((clientX - bounds.left) / bounds.width) * 2 - 1)),
    y: Math.max(-1, Math.min(1, ((clientY - bounds.top) / bounds.height) * 2 - 1)),
  };
}
