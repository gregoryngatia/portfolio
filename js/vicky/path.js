// A smooth way through a few places: keys are [when, x, y, size]
export function path(keys, a) {
  const n = keys.length;
  if (a <= keys[0][0]) return keys[0].slice(1);
  if (a >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (a > keys[i + 1][0]) i++;
  const p0 = keys[Math.max(0, i - 1)], p1 = keys[i], p2 = keys[i + 1], p3 = keys[Math.min(n - 1, i + 2)], d = p2[0] - p1[0], u = (a - p1[0]) / d, u2 = u * u, u3 = u2 * u;
  return [1, 2, 3].map((k) => {
    // flat where the way turns back, so she never overshoots a place she is meant to reach
    const before = (p1[k] - p0[k]) / Math.max(1e-6, p1[0] - p0[0]), here = (p2[k] - p1[k]) / d, after = (p3[k] - p2[k]) / Math.max(1e-6, p3[0] - p2[0]);
    const m1 = before * here <= 0 ? 0 : 2 * before * here / (before + here), m2 = here * after <= 0 ? 0 : 2 * here * after / (here + after);
    return p1[k] * (2 * u3 - 3 * u2 + 1) + m1 * d * (u3 - 2 * u2 + u) + p2[k] * (3 * u2 - 2 * u3) + m2 * d * (u3 - u2);
  });
}
