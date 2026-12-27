import type { ILoosePressed } from "./ILoosePressed";
import type { ILooseSunken } from "./ILooseSunken";
import { areaOfContact } from "./areaOfContact";
import { blendSunken } from "./blendSunken";
import { squared } from "./squared";

/** Places and weights of the formula of Gauss with three points over the way from 0 to 1. */
const GAUSS: readonly (readonly [share: number, weight: number])[] = [
  [1 / 2 - Math.sqrt(3 / 20), 5 / 18],
  [1 / 2, 4 / 9],
  [1 / 2 + Math.sqrt(3 / 20), 5 / 18],
];

/**
 * List the places at which a ball, or a line with a radius around it, presses another surface.
 *
 * A line goes in as a cylinder whose depth changes evenly along it. Its load grows with the
 * depth by a power between one and two, so three points along what is in touch add it up nearly
 * exactly. Both ends together are one ball, and the deeper end shows more of it. What a half
 * ball bears acts at the end of the line.
 *
 * @param ends One place, or both ends of the line.
 */
export function pressLine(
  ends: readonly IEnd[],
  radius: number,
): readonly ILoosePressed[] {
  function press(
    { place, normal, depth }: ILooseSunken,
    edge: number,
    round: number,
  ): readonly ILoosePressed[] {
    return depth > 0 && edge + round > 0
      ? [
          {
            place,
            normal,
            depth,
            ...areaOfContact({ edge, round, radius }, depth),
            round: round > 0 ? radius : 0,
          },
        ]
      : [];
  }
  if (ends.length === 0) return [];
  const [a, b]: readonly IEnd[] = ends;
  if (ends.length === 1) return press(a, 0, 1);

  const fall: number = b.depth - a.depth;
  // The places lie in the middle of the overlap, so they keep half of the difference in depth.
  const square: number = a.place.reduce(
    (sum, value, axis) => sum + squared(b.place[axis] - value),
    -(fall * fall) / 4,
  );
  const seen: number = Math.sqrt(Math.max(0, square));
  const along: number = fall / Math.sqrt(seen * seen + fall * fall || 1);
  const [low, high]: readonly number[] = [
    a.depth < 0 && b.depth > 0 ? -a.depth / fall : 0,
    b.depth < 0 && a.depth > 0 ? -a.depth / fall : 1,
  ];
  return [
    ...(a.ends ? press(a, 0, (1 - along) / 2) : []),
    ...GAUSS.flatMap(([share, weight]) => press(blendSunken(a, b, low + share * (high - low)), 2 * weight * (high - low) * seen, 0)),
    ...(b.ends ? press(b, 0, (1 + along) / 2) : []),
  ];
}

/** An end of a line. */
interface IEnd extends ILooseSunken {
  /** Whether the round matter ends there too, and not only what of it lies over the other solid. */
  readonly ends: boolean;
}
