import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigContents,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
} from "@automovie/interface";

/**
 * Share of the rest link mass below which a residual after removing rest contents is
 * floating-point cancellation noise. Removing and re-adding one room's two linearly
 * interpolated rows accumulates up to ~8 binary64 multiply-add roundings, bounded
 * conservatively by 16 ulps.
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
 * @returns `whole` itself where the link holds nothing.
 */
export function fillLink(
  rig: Pick<IAutoMovieResolvedRig, "coordinates">,
  { mass, contents }: Pick<IAutoMovieRigLink, "mass" | "contents">,
  whole: IAutoMovieRigMass,
  read: (coordinate: number) => number,
  channel: (id: string) => number | undefined = findChannel(rig),
): IAutoMovieRigMass {
  if (!contents?.length) return whole;
  const load: Float64Array = new Float64Array(10);
  addMass(load, whole, 1);
  for (const room of contents) {
    if (mass !== null)
      addRoom(load, room, shareOf(channel, room, (coordinate) => rig.coordinates[coordinate].rest), -1);
    addRoom(load, room, shareOf(channel, room, read), 1);
  }
  return massOf(load, whole.mass);
}

/** Resolve names in declaration order, only if a room actually uses a channel. */
export function findChannel(
  rig: Pick<IAutoMovieResolvedRig, "coordinates">,
): (id: string) => number | undefined {
  let channels: Map<string, number> | undefined;
  return (id) => {
    if (!channels) {
      channels = new Map();
      for (const [index, { of, axis }] of rig.coordinates.entries())
        if (axis === null && !channels.has(of)) channels.set(of, index);
    }
    return channels.get(id);
  };
}

/** The share of a room that is full. A channel that the rig does not have adds nothing. */
function shareOf(
  channel: (id: string) => number | undefined,
  { share, channels }: IAutoMovieRigContents,
  read: (coordinate: number) => number,
): number {
  return channels.reduce((sum, { id, factor }) => {
    const coordinate = channel(id);
    return coordinate === undefined ? sum : sum + factor * read(coordinate);
  }, share);
}

/** Add what a room holds at a share, a mixture of the two rows beside it. */
function addRoom(
  load: Float64Array,
  { rows }: IAutoMovieRigContents,
  share: number,
  factor: number,
): void {
  const count: number = rows.length;
  if (count === 0) return;
  if (share < rows[0]!.share) {
    addMass(load, rows[0]!.mass, factor);
    return;
  }
  if (share >= rows[count - 1]!.share) {
    addMass(load, rows[count - 1]!.mass, factor);
    return;
  }
  // Binary search for the first row with `row.share > share`.
  let lo: number = 0;
  let hi: number = count - 1;
  while (lo < hi) {
    const mid: number = (lo + hi) >> 1;
    if (rows[mid]!.share > share) hi = mid;
    else lo = mid + 1;
  }
  const below = rows[lo - 1]!;
  const above = rows[lo]!;
  const way: number = (share - below.share) / (above.share - below.share);
  addMass(load, below.mass, factor * (1 - way));
  addMass(load, above.mass, factor * way);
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

/** Read a mass back about its own centre. */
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
