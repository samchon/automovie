/**
 * Descending root of the uniform-acceleration parabola above the floor.
 *
 * Use the conjugate root on descent so subtracting two near speeds never
 * erases a short flight. The height, speed and acceleration scale together
 * when subtraction overflows. Normalizing the discriminant by a speed
 * keeps its root representable even if its square is not.
 */
export function ballisticLanding(
  y: number,
  speed: number,
  floor: number,
  gravity: number,
): number {
  if (y < floor) return 0;
  let height: number = y - floor;
  // The difference of two heights with opposite signs can overflow.
  if (height === Infinity) {
    height = y / 2 - floor / 2;
    speed /= 2;
    gravity /= 2;
  }
  if (gravity === 0) return speed < 0 ? height / -speed : Infinity;
  if (height === 0 && speed <= 0) return 0;
  const square: number = speed * speed + 2 * (gravity * height);
  // Squaring the speed or multiplying gravity by height may overflow.
  if (square === Infinity || square === 0) {
    const fall: number = Math.sqrt(gravity) * Math.sqrt(height);
    const scale: number = Math.max(Math.abs(speed), fall);
    const vertical: number = speed / scale;
    const drop: number = fall / scale;
    const root: number = Math.sqrt(vertical * vertical + 2 * drop * drop);
    return speed < 0
      ? (height / scale) / ((root - vertical) / 2)
      : (scale / gravity) * (vertical + root);
  }
  const root: number = Math.sqrt(square);
  return speed < 0 ? height / ((root - speed) / 2) : (speed + root) / gravity;
}
