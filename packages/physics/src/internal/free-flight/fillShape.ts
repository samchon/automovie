import { AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import { readSolidSphere } from "../influence/readSolidSphere";

/** Share of the greatest inertia below which one about another axis is only rounding. */
const ROUNDING: number = 1 / 1_073_741_824;

/** Share of `m r²` that is the inertia of an even ball. */
const BALL: number = 2 / 5;

/**
 * Order the entries of a mass by their seconds, and give each an inertia about every axis.
 *
 * @param mass Kilograms.
 * @param from Second of the one entry that is made when none is given.
 */
export function fillShape(
  report: IFindingReport,
  { body, shape, solids }: Pick<AutoMoviePhysicsFlight.IBody, "body" | "shape" | "solids">,
  mass: number,
  from: number,
): IFilled {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let entries: readonly AutoMoviePhysicsFlight.IShape[] = shape;
  if (
    shape.length === 0 ||
    shape.some(({ second }, entry) => entry > 0 && second <= shape[entry - 1].second)
  ) {
    report.tell(
      "range",
      shape.map(({ second }) => second),
      "one entry or more at rising seconds",
      `The mass of body ${body} is not given at rising seconds. ${shape.length === 0 ? "It lies at the root" : "The entries are ordered, and the first one at each second counts"}.`,
      "Give at least one entry, and order them by their second.",
    );
    entries = shape.length === 0 ? [{ second: from, centre: zero, inertia: new Float64Array(6), inner: zero }]
      : [...shape].sort((a, b) => a.second - b.second).filter((
        { second },
        entry,
        all,
      ) => entry === 0 || second > all[entry - 1].second);
  }
  let assumed: boolean = false;
  const filled: readonly AutoMoviePhysicsFlight.IShape[] = entries.map((
    entry,
  ) => {
    const [xx, yy, zz, yz, zx, xy] = entry.inertia;
    const greatest: number = Math.max(xx, yy, zz);
    const size: number = xx * (yy * zz - yz * yz) + xy * (yz * zx - xy * zz) + zx * (xy * yz - yy * zx);
    if (greatest > 0 && size > ROUNDING * greatest * greatest * greatest)
      return entry;
    assumed = true;
    const reaches: readonly number[] = solids.map(readSolidSphere).flatMap((
      sphere,
    ) =>
      (sphere ? [sphere[3] + Vector.distance({ x: sphere[0], y: sphere[1], z: sphere[2] }, entry.centre)] : []));
    const radius: number = Math.max(0, ...reaches) || RADIUS;
    const even: number = greatest > 0 ? greatest : BALL * mass * radius * radius;
    return { ...entry, inertia: Float64Array.of(even, even, even, 0, 0, 0) };
  });
  return { shape: filled, assumed };
}

/** Radius of a body that has neither a solid nor an inertia, metres. A guess, which the finding names. */
const RADIUS: number = 1;

/** The mass of a body over time, ready to be computed with. */
interface IFilled {
  readonly shape: readonly AutoMoviePhysicsFlight.IShape[];

  /** Whether some entry had no inertia about some axis, so that one was taken for it. */
  readonly assumed: boolean;
}
