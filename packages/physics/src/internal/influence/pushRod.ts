/**
 * Find the push of a stream across a round rod, for each metre and each metre per second.
 *
 * The part that grows with the speed itself is left out, since the slow resistance of the
 * whole solid holds it.
 *
 * @param speed Speed of the axis across itself against the stream, metres per second.
 * @reference Sucker and Brauer, Fluiddynamik bei quer angeströmten Zylindern, Wärme- und
 *   Stoffübertragung 8, 1975. Quoted from memory and compared with measured values of
 *   0.9 at a Reynolds number of 2,000 and about 1.2 at 100,000. Holds up to 200,000.
 */
export function pushRod(
  speed: number,
  diameter: number,
  density: number,
  viscosity: number,
): number {
  if (speed === 0) return 0;
  if (viscosity === 0) return 0.5 * density * 1.18 * diameter * speed;
  const reynolds: number = (density * speed * diameter) / viscosity;
  const share: number = 1.18 + 1.96 / Math.sqrt(reynolds) -
    (0.0004 *
    reynolds) / (1 +
    3.64e-7 * reynolds * reynolds);
  return 0.5 * density * share * diameter * speed;
}
