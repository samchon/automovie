/** Write the quaternion of the least turn that takes one unit direction into another. */
export function turnBetween(
  from: readonly number[],
  to: readonly number[],
): [number, number, number, number] {
  const [fx, fy, fz] = from;
  const [tx, ty, tz] = to;
  let w = 1 + fx * tx + fy * ty + fz * tz;
  // Near opposition 1 + dot loses more than half its significant bits.
  // Cross with the small sum instead of subtracting two large products.
  // For unit directions |cross|² = (1 + dot)(1 - dot).
  const opposite = w < OPPOSITE;
  const a = opposite ? tx + fx : tx;
  const b = opposite ? ty + fy : ty;
  const c = opposite ? tz + fz : tz;
  const x = fy * c - fz * b;
  const y = fz * a - fx * c;
  const z = fx * b - fy * a;
  const square = x * x + y * y + z * z;
  if (opposite) w = square / (2 - w);
  const size = Math.sqrt(square + w * w);
  if (size > 0) return [x / size, y / size, z / size, w / size];
  // Every perpendicular axis gives a shortest half turn straight back.
  const ax = Math.abs(fx);
  const ay = Math.abs(fy);
  const az = Math.abs(fz);
  const across = ax <= ay && ax <= az
    ? [0, -fz, fy]
    : ay <= az
      ? [fz, 0, -fx]
      : [-fy, fx, 0];
  const wide: number = Math.sqrt(
    across[0] * across[0] + across[1] * across[1] + across[2] * across[2],
  );
  return [across[0] / wide, across[1] / wide, across[2] / wide, 0];
}

/** Square root of machine epsilon, where cancellation loses half the significand. */
const OPPOSITE = Math.sqrt(Number.EPSILON);
