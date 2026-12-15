/** Keep the tool at its entry phase outside the working window. */
export function prepareToolWorkPhase(
  ready: number,
  recover: number,
  period: number,
  entry: number,
  easeEnds: boolean = false,
): (t: number) => number {
  // Cubic Hermite on the two outer half-cycles. Match zero speed at
  // rest and the uniform interior speed at each adjacent contact.
  function ramp(u: number): number {
    return u * u * (2 - u) / 2;
  }
  return (t: number): number => {
    if (t < ready || t >= recover) return entry;
    const elapsed: number = (t - ready) / period;
    if (easeEnds) {
      if (elapsed < 0.5) return (entry + ramp(2 * elapsed)) % 1;
      const remaining: number = (recover - t) / period;
      if (remaining < 0.5) return (1 + entry - ramp(2 * remaining)) % 1;
    }
    return (elapsed + entry) % 1;
  };
}
