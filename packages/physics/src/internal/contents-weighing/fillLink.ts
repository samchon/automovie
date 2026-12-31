import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigContents,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
} from "@automovie/interface";

import { findChannel } from "./findChannel";
import { readFill } from "./readFill";
import { spanFill } from "./spanFill";

/**
 * Share of the rest link mass, for each room that changed, below which a residual after
 * removing rest contents is floating-point cancellation noise. Removing and re-adding one
 * room's two linearly interpolated rows accumulates up to ~8 binary64 multiply-add
 * roundings, bounded conservatively by 16 ulps.
 */
const ROUNDING: number = 16 * Number.EPSILON;

/**
 * Weigh a link with its rooms as full as they are at values of the coordinates.
 *
 * The mass of a link holds the contents of rest. What they weigh now less what they weigh
 * then is added to it. A link whose mass is assumed lacks them, so all of them are added.
 * Masses, first moments and inertias about one point add up by the parallel-axis theorem,
 * so no order of the rooms matters.
 *
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed., Addison-Wesley,
 *   2002, Ch. 5: additivity of mass, first moment, and inertia tensor via the parallel-axis
 *   theorem.
 * @param link The link as its rig declares it.
 * @param whole Its mass at rest, stated or assumed.
 * @param read The value of a coordinate by its number.
 * @returns `whole` itself where the link holds nothing, or what it holds at rest.
 */
export function fillLink(
  rig: Pick<IAutoMovieResolvedRig, "coordinates">,
  { mass, contents }: Pick<IAutoMovieRigLink, "mass" | "contents">,
  whole: IAutoMovieRigMass,
  read: (coordinate: number) => number,
  channel: (id: string) => number | undefined = findChannel(rig),
  load: Float64Array = new Float64Array(10),
): IAutoMovieRigMass {
  if (!contents?.length) return whole;
  let changed: number = 0;
  const shareOf = (room: IAutoMovieRigContents, value: (coordinate: number) => number): number =>
    readFill(room, (id) => {
      const coordinate: number | undefined = channel(id);
      return coordinate === undefined ? 0 : value(coordinate);
    });
  const atRest = (coordinate: number): number => rig.coordinates[coordinate].rest;
  for (const room of contents) {
    const rested: number | null = mass === null ? null : shareOf(room, atRest);
    const share: number = shareOf(room, read);
    if (rested === share) continue;
    const from: ISpan = rested === null ? null : spanFill(room.rows, rested);
    const to: ISpan = spanFill(room.rows, share);
    // Two shares beyond the same end row hold the same contents.
    if (to === null || (from !== null && from.every((value, at) => value === to[at]))) continue;
    if (changed === 0) {
      load.fill(0);
      addMass(load, whole, 1);
    }
    ++changed;
    if (from !== null) addRoom(load, room, from, -1);
    addRoom(load, room, to, 1);
  }
  return changed > 0 ? massOf(load, changed * whole.mass) : whole;
}

/** The rows that a room mixes, or `null` when it has none. */
type ISpan = ReturnType<typeof spanFill>;

/** Add what a room holds, a mixture of two of its rows. */
function addRoom(
  load: Float64Array,
  { rows }: IAutoMovieRigContents,
  [below, above, way]: NonNullable<ISpan>,
  factor: number,
): void {
  addMass(load, rows[below]!.mass, factor * (1 - way));
  if (above !== below) addMass(load, rows[above]!.mass, factor * way);
}

/** Add a mass as its kilograms, its first moment and its inertia `xx yy zz yz zx xy` about the origin. */
function addMass(
  load: Float64Array,
  { mass, centre: { x, y, z }, moments, products }: IAutoMovieRigMass,
  factor: number,
): void {
  const fm: number = factor * mass;
  load[0] += fm;
  load[1] += fm * x;
  load[2] += fm * y;
  load[3] += fm * z;
  load[4] += factor * moments.x + fm * (y * y + z * z);
  load[5] += factor * moments.y + fm * (z * z + x * x);
  load[6] += factor * moments.z + fm * (x * x + y * y);
  load[7] += factor * products.x - fm * y * z;
  load[8] += factor * products.y - fm * z * x;
  load[9] += factor * products.z - fm * x * y;
}

/**
 * Read a mass back about its own centre.
 *
 * @param whole Mass at rest times the number of rooms that changed, the scale of the cancellation.
 */
function massOf(load: Float64Array, whole: number): IAutoMovieRigMass {
  const [mass, mx, my, mz, xx, yy, zz, yz, zx, xy] = load as unknown as Row;
  if (mass <= ROUNDING * whole) {
    const none = { x: 0, y: 0, z: 0 };
    return { mass: 0, centre: none, moments: none, products: none };
  }
  const [x, y, z] = [mx / mass, my / mass, mz / mass];
  return {
    mass,
    centre: { x, y, z },
    moments: {
      x: xx - mass * (y * y + z * z),
      y: yy - mass * (z * z + x * x),
      z: zz - mass * (x * x + y * y),
    },
    products: {
      x: yz + mass * y * z,
      y: zx + mass * z * x,
      z: xy + mass * x * y,
    },
  };
}

type Row = readonly [
  number, number, number, number, number, number, number, number, number, number,
];
