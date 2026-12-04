import { describe, expect, it } from 'vitest';
import { getGlassPoint } from '../src/renderer/src/lib/glass';

describe('getGlassPoint', () => {
  const bounds = { left: 100, top: 50, width: 200, height: 100 };

  it('maps the center to zero', () => {
    expect(getGlassPoint(200, 100, bounds)).toEqual({ x: 0, y: 0 });
  });

  it('maps corners to the clamped range', () => {
    expect(getGlassPoint(100, 50, bounds)).toEqual({ x: -1, y: -1 });
    expect(getGlassPoint(300, 150, bounds)).toEqual({ x: 1, y: 1 });
  });

  it('clamps outside positions and handles zero-sized panels', () => {
    expect(getGlassPoint(0, 0, bounds)).toEqual({ x: -1, y: -1 });
    expect(getGlassPoint(500, 500, bounds)).toEqual({ x: 1, y: 1 });
    expect(getGlassPoint(20, 20, { left: 0, top: 0, width: 0, height: 0 })).toEqual({ x: 0, y: 0 });
  });
});
