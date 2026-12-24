import type { IAutoMovieLandmarkSet } from "@automovie/interface";

/**
 * Refuse a landmark set that cannot be drawn as it says, by naming the first
 * fault: two points of one id, a point without places or with weights that do
 * not add up to one, a shape at an unknown point, or a size that is not above
 * zero.
 */
export function admitLandmarkSet(set: IAutoMovieLandmarkSet): void {
  const known: Set<string> = new Set();
  for (const { id, source, cover } of set.points) {
    if (known.has(id)) refuse(`has two points "${id}"`);
    known.add(id);
    const weight: number = source.reduce(
      (sum: number, place: IAutoMovieLandmarkSet.ISource): number =>
        sum + place.weight,
      0,
    );
    // Shares such as 1/3 add up to one but for the rounding of each sum.
    const whole: boolean =
      Math.abs(weight - 1) <= source.length * Number.EPSILON * 4;
    if (!whole)
      refuse(`needs weights of point "${id}" that add up to 1, not ${weight}`);
    if (cover !== undefined && cover !== 0 && !isPositive(cover))
      refuse(`needs a cover of point "${id}" of at least 0 m, not ${cover}`);
  }
  for (const shape of set.layers.flat()) {
    const ends: readonly string[] =
      shape.type === "disc" ? [shape.at] : [shape.from, shape.to];
    for (const id of ends)
      if (!known.has(id)) refuse(`draws a ${shape.type} at no point "${id}"`);
    const size: number = shape.type === "disc" ? shape.radius : shape.width;
    if (!isPositive(size))
      refuse(
        `needs a size above 0 of the ${shape.type} at "${ends.join('" to "')}", not ${size}`,
      );
  }
  if (set.height !== undefined && !isPositive(set.height))
    refuse(`needs a picture height above 0, not ${set.height}`);

  function refuse(fault: string): never {
    throw new Error(`The landmark set "${set.id}" ${fault}`);
  }
}

function isPositive(value: number): boolean {
  return value > 0 && value < Infinity;
}
