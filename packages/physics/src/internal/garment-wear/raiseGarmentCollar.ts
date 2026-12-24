import type { IAutoMovieVector2 } from "@automovie/interface";

import { GARMENT_LANES } from "./GARMENT_LANES";
import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentTube } from "./IGarmentTube";
import type { IGarmentWrap } from "./IGarmentWrap";
import { measureGarmentNormals } from "./measureGarmentNormals";
import { mixGarmentPoint as mix } from "./mixGarmentPoint";
import { moveGarmentPoint as move } from "./moveGarmentPoint";
import { prepareGarmentFeet } from "./prepareGarmentFeet";
import { prepareGarmentTube } from "./prepareGarmentTube";

/**
 * Raise a collar from the neckline of the wrapped trunk.
 *
 * A point of the band lies on the straight line from its `foot` on the neckline to its `top` around the
 * neck, by its share of the band's height. A leaf sewn to the top starts turned
 * down. It follows the band's lines back
 * down, moved outward from the turn on. Past the foot it lies on the trunk, off it along the normal.
 * A lapel or a collar cut in one piece turns in
 * the same way at the roll line that the pattern folds it along.
 *
 * @reference Humanoit 0.2 (MIT), `src/clothing/jacket-collar.js`, `stand`: the band.
 * @reference Humanoit 0.2 (MIT), `src/clothing/sweater-body.js`, `sweaterCollar`: the
 *   turned leaf.
 * @reference Humanoit 0.2 (MIT), `src/clothing/night/checkShirt.js`: the leaf lies on
 *   the finished front.
 */
export function raiseGarmentCollar(wrap: IGarmentWrap): void {
  const { topology, placements, folds, meshes, joint, points, lap } = wrap;
  const { flat, panels, seams } = topology;
  const on = (draw: number) => placements[panels[draw]!]!;
  const { normals, inward } = measureGarmentNormals(topology, points);
  // Feet of each piece, sewn to the trunk or to the band below.
  const feet = prepareGarmentFeet(topology);
  const pairs = seams.flatMap(({ a, b }) =>
    a.flatMap((first, k) => [[first, b[k]!], [b[k]!, first]] as const),
  );
  for (const [below, own] of pairs)
    if (
      on(below).around === "trunk" &&
      points[below] &&
      on(own).around === "neck"
    )
      feet.add(own, {
        foot: points[below]!, normal: normals[below]!, inward: inward[below]!, lift: lap(panels[below]!, flat[below]!.x, flat[below]!.y),
      });
  const bands: Set<string> = new Set(feet.panels.keys());
  if (!bands.size) return;
  for (const [below, own] of pairs)
    if (bands.has(panels[below]!) && on(own).layer)
      feet.add(own, feet.at(panels[below]!, flat[below]!.x)!.value);
  /** How far a point's line stands up, to the top of its piece or to the fold in it. */
  const stand = (i: number): number => {
    const { x, y } = flat[i]!;
    const roll = folds.find(
      ({ panel, degrees }) => panel === panels[i] && Math.abs(degrees) > 90,
    );
    return roll
      ? Math.max(0, read(roll.points, x))
      : y - feet.at(panels[i]!, x)!.y;
  };
  const height: number = flat.reduce(
    (most, _, i) => bands.has(panels[i]!) ? Math.max(most, stand(i)) : most,
    0,
  );

  const neck: GarmentPoint = joint("neck");
  const lines = [...bands].map((id) => feet.panels.get(id)!);
  const tops: number[] = lines.flatMap((line) =>
    line.map(({ value }) => value.foot[1] + height),
  );
  const tube: IGarmentTube = prepareGarmentTube({
    around: "neck",
    meshes: meshes.slice(0, 1),
    joint,
    from: tops.reduce((a, b) => Math.min(a, b)) - height,
    to: tops.reduce((a, b) => Math.max(a, b)) + height,
  });
  // The band is as long at its top as at its foot. Its ends lie on each other where both
  // fronts do, so a whole turn takes its share of the length by the angle that it goes round.
  let [length, turned]: [number, number] = [0, 0];
  for (const line of lines) for (const [k, { x, value }] of line.entries()) {
    if (!k) continue;
    const before = line[k - 1]!;
    const [a, b] = [before.value.foot, value.foot].map((p) => [
      p[0] - neck[0],
      p[2] - neck[2],
    ]) as [[number, number], [number, number]];
    length += x - before.x;
    turned +=
      Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]));
  }
  length *= 2 * Math.PI / turned;

  for (const [i, { x, y }] of flat.entries()) {
    const placement = on(i);
    if (placement.around !== "neck") continue;
    const sewn = feet.at(panels[i]!, x);
    if (!sewn) continue;
    const rise: number = y - sewn.y;
    const rolled: boolean = folds.some(
      ({ panel, degrees }) => panel === panels[i] && Math.abs(degrees) > 90,
    );
    // A collar whose end leans over its lapel goes on along the lapel's part of the neckline.
    // The ends of a leaf have no such place, since they meet each other.
    const own = rolled && !placement.layer
      ? { ...sewn.value, foot: move(sewn.value.foot, sewn.past, 1) }
      : sewn.value;
    // A band goes up to the neck. A piece with its own roll line goes on from the
    // trunk's cloth, since a lapel's foot lies on the chest.
    const { point: above, outward } = rolled && !placement.layer
      ? { point: move(own.foot, own.inward, -height), outward: own.normal }
      : topOf(own.foot);
    const top: GarmentPoint = rolled && !placement.layer
      ? above
      : move(above, outward, own.lift);
    const up: number = placement.layer ? height : Math.min(rise, stand(i));
    const down: number = placement.layer ? rise : rise - up;
    const level: number = up - down;
    const share: number = Math.max(0, level / height);
    const place: GarmentPoint = level < 0
      ? move(own.foot, own.inward, -level)
      : mix(own.foot, top, share);
    points[i] =
      move(place, mix(own.normal, outward, share), Math.min(TURN, down));
  }

  /** The top of the band above a foot, around the neck at the band's height along its axis. */
  function topOf(
    foot: GarmentPoint,
  ): { point: GarmentPoint; outward: GarmentPoint } {
    const { along } = tube.axis(neck[1]);
    const level: number = neck[1] + along[1] *
      (height +
        foot.reduce((sum, v, k) => sum + (v - neck[k]!) * along[k]!, 0));
    const { origin, side, front } = tube.axis(level);
    const row = tube.rows.reduce((best, one) =>
      Math.abs(one.level - level) < Math.abs(best.level - level) ? one : best,
    );
    const [u, v] = [side, front].map((axis) =>
      axis.reduce((sum, e, k) => sum + e * (foot[k]! - origin[k]!), 0),
    ) as [number, number];
    const angle: number = Math.atan2(v - row.centre[1], u - row.centre[0]);
    const lane: number = (angle / (2 * Math.PI) + 1) % 1 * GARMENT_LANES;
    const [a, b] = [
      row.radii[Math.floor(lane) % GARMENT_LANES]!,
      row.radii[(Math.floor(lane) + 1) % GARMENT_LANES]!,
    ];
    const girth: number = row.radii.reduce((sum, radius) => sum + radius, 0) * 2 * Math.PI /
      GARMENT_LANES;
    const radius: number = a +
      lane % 1 * (b -
      a) +
      Math.max(OFFSET, (length - girth) / (2 * Math.PI));
    const outward: GarmentPoint = move(
      move([0, 0, 0], side, Math.cos(angle)),
      front,
      Math.sin(angle),
    );
    const middle: GarmentPoint = move(
      move(origin, side, row.centre[0]),
      front,
      row.centre[1],
    );
    return { point: move(middle, outward, radius), outward };
  }
}
/** Metres between a turned leaf and what it lies over, the 10 mm of the source's `turns`. */
const TURN: number = 0.01;

/** Metres between the neck and the top of the band, the source's `fit.offset` and its 2 mm. */
const OFFSET: number = 0.005;

/** Height of a line of the chart at an `x`, level beyond its ends. */
function read(points: readonly IAutoMovieVector2[], x: number): number {
  const line = [...points].sort((p, q) => p.x - q.x);
  const next: number = line.findIndex((p) => p.x >= x);
  if (next <= 0) return (next === 0 ? line[0] : line.at(-1))!.y;
  const [p, q] = [line[next - 1]!, line[next]!];
  return p.y + (x - p.x) / (q.x - p.x) * (q.y - p.y);
}
