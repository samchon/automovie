/**
 * Take from the speed of a point what would change its distance from the next one on the way to what holds it.
 *
 * @param places Three numbers for each point.
 * @param speeds The same. That of the point is changed.
 * @param grows Metres per second at which the distance itself changes.
 */
export function keepPace(
  places: Float64Array,
  speeds: Float64Array,
  point: number,
  parent: number,
  grows: number,
): void {
  const [at, on]: readonly [number, number] = [3 * point, 3 * parent];
  let [square, along]: [number, number] = [0, 0];
  for (let axis: number = 0; axis < 3; ++axis) {
    const line: number = places[at + axis]! - places[on + axis]!;
    square += line * line;
    along += line * (speeds[at + axis]! - speeds[on + axis]!);
  }
  if (square === 0) return;
  const share: number = (along - grows * Math.sqrt(square)) / square;
  for (let axis: number = 0; axis < 3; ++axis)
    speeds[at + axis]! -= share * (places[at + axis]! - places[on + axis]!);
}
