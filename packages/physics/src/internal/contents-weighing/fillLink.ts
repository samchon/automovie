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
): IAutoMovieRigMass {
  if (!contents?.length) return whole;
  const channelsById: Map<string, number> = new Map();
  for (let i: number = 0; i < rig.coordinates.length; ++i) {
    const { of, axis } = rig.coordinates[i]!;
    if (axis === null && !channelsById.has(of)) channelsById.set(of, i);
  }
  const load: Float64Array = new Float64Array(10);
  addMass(load, whole, 1);
  for (const room of contents) {
    if (mass !== null)
      addRoom(load, room, shareOf(channelsById, room, (coordinate) => rig.coordinates[coordinate].rest), -1);
    addRoom(load, room, shareOf(channelsById, room, read), 1);
  }
  return massOf(load, whole.mass);
}

/** The share of a room that is full. A channel that the rig does not have adds nothing. */
function shareOf(
  channelsById: ReadonlyMap<string, number>,
  { share, channels }: IAutoMovieRigContents,
  read: (coordinate: number) => number,
): number {
  return channels.reduce((sum, { id, factor }) => {
    const coordinate: number | undefined = channelsById.get(id);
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
  const next: number = rows.findIndex((row) => row.share > share);
  if (next <= 0) {
    const end: IAutoMovieRigContents.IRow | undefined = next < 0
      ? rows[rows.length - 1]
      : rows[0];
    if (end) addMass(load, end.mass, factor);
    return;
  }
  const [below, above] = [rows[next - 1], rows[next]];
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
  [
    mass,
    mass * x,
    mass * y,
    mass * z,
    moments.x + mass * (y * y + z * z),
    moments.y + mass * (z * z + x * x),
    moments.z + mass * (x * x + y * y),
    products.x - mass * y * z,
    products.y - mass * z * x,
    products.z - mass * x * y,
  ].forEach((value, index) => {
    load[index] += factor * value;
  });
}

/** Read a mass back about its own centre. */
function massOf(load: Float64Array, whole: number): IAutoMovieRigMass {
  const [mass, mx, my, mz, xx, yy, zz, yz, zx, xy] = load as unknown as Row;
  if (!(mass > ROUNDING * whole)) {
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
