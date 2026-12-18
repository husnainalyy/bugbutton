function sampleCubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  progress: number,
) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  function bezierX(t: number) {
    return ((ax * t + bx) * t + cx) * t;
  }
  function bezierY(t: number) {
    return ((ay * t + by) * t + cy) * t;
  }
  function bezierDX(t: number) {
    return (3 * ax * t + 2 * bx) * t + cx;
  }

  let t = progress;
  for (let i = 0; i < 6; i += 1) {
    const slope = bezierDX(t);
    if (Math.abs(slope) < 1e-4) break;
    t = Math.min(1, Math.max(0, t - (bezierX(t) - progress) / slope));
  }
  return bezierY(t);
}

export function softOut(progress: number) {
  return sampleCubicBezier(0.18, 1, 0.32, 1, progress);
}
