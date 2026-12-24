/**
 * Tell by how many metres a step may miss the laws, from how its speeds changed.
 *
 * @param rates Change of the speeds over the step, three numbers for each thing.
 * @param last The same over the step before.
 * @param length Seconds of the step.
 * @param before Seconds of the step before, or 0 when it does not count.
 * @param reach Metres that one unit of a speed stands for, 1 for a speed of a place.
 * @reference Hairer, Nørsett and Wanner, Solving Ordinary Differential Equations I, 2nd
 *   edition, III.2: the first term that the formulas of first and second order leave out.
 */
export function measureStep(rates: Float64Array, last: Float64Array, length: number, before: number, reach: number): number {
  let most: number = 0;
  for (let at: number = 0; at < rates.length; at += 3) {
    let square: number = 0;
    for (let k: number = at; k < at + 3; ++k) square += before === 0 ? rates[k] ** 2 : ((2 * (rates[k] - last[k])) / (length + before)) ** 2;
    most = Math.max(most, square);
  }
  return reach * (before === 0 ? (length * length) / 2 : (2 / 9) * length * length * length) * Math.sqrt(most);
}
