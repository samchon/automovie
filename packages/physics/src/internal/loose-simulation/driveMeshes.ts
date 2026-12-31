import { inFluidOutline } from "../influence/inFluidOutline";
import { readAcceleration } from "../influence/readAcceleration";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseState } from "./ILooseState";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { pushPoints } from "./pushPoints";
import { readFace } from "./readFace";
import { readFluid } from "./readFluid";
import { readLawFrame } from "./readLawFrame";
import { readSurface } from "./readSurface";
import { shareBelow } from "./shareBelow";

const EMPTY_DRAGS: Float64Array = new Float64Array(0);

/**
 * Read weight, fields, stated forces, the pressure within closed sheets, and the lift and the drag of fluids.
 *
 * A fluid pushes a triangle along its normal and by its speed against the stream. That push counts by the speed at
 * the end of the step, so that a light sheet goes with the stream and never beyond it. It bears what it
 * takes the place of. Of a volume each side has a half of the push on a plate, because the other side of the plate
 * is that of the volume. A sheet with open meshes, such as a net, lets the open share of its area pass. Waves are a plane
 * near each cell.
 *
 * @param second Begin of the step, at which places, streams and speeds are read.
 * @param end Its end, at which fields and forces are read. What jumps there counts as it was before.
 */
export function driveMeshes(
  one: ILooseCase,
  { sheets, volumes }: ILooseMeshShape,
  { places, speeds, rigids }: Pick<ILooseState, "places" | "speeds" | "rigids">,
  second: number,
  end: number,
  workspace?: ILooseWorkspace,
): IDriven {
  const { props: { gravity }, strung, masses, owners, matters, laws, meshes } = one;
  workspace?.doubles(3 * masses.length);
  workspace?.work.debit("operations", masses.length - strung);
  const pushes: Float64Array = new Float64Array(3 * masses.length);
  if (
    laws.length === 0 &&
    one.pushes.length === 0 &&
    !sheets.some(({ sheet: { pressure } }) => pressure)
  ) {
    const gx: number = gravity.x;
    const gy: number = gravity.y;
    const gz: number = gravity.z;
    for (let point: number = strung; point < masses.length; ++point) {
      const m: number = masses[point]!;
      const p3: number = 3 * point;
      pushes[p3] = m * gx;
      pushes[p3 + 1] = m * gy;
      pushes[p3 + 2] = m * gz;
    }
    return { pushes, drags: EMPTY_DRAGS, hasDrags: false };
  }
  let drags: Float64Array = EMPTY_DRAGS;
  let hasDrags: boolean = false;
  workspace?.doubles(3 * masses.length);
  const falls: Float64Array = new Float64Array(3 * masses.length);
  for (let point: number = strung; point < masses.length; ++point) {
    const p3: number = 3 * point;
    falls[p3] = gravity.x;
    falls[p3 + 1] = gravity.y;
    falls[p3 + 2] = gravity.z;
  }
  for (const pull of laws) {
    workspace?.work.debit("operations");
    const { law, matters: reached } = pull;
    if (
      law.type !== "field" ||
      end <= law.during.start ||
      end > law.during.end
    )
      continue;
    const frame: Float64Array = readLawFrame(one, pull, places, rigids, end, "left");
    for (let point: number = strung; point < masses.length; ++point) {
      if (!reached.includes(owners[point])) continue;
      workspace?.work.debit("operations");
      const more: readonly number[] = readAcceleration(
        law,
        end,
        frame,
        places.subarray(3 * point, 3 * point + 3),
        0,
        "left",
      );
      for (let axis: number = 0; axis < 3; ++axis)
        falls[3 * point +
        axis] += more[axis];
    }
  }
  for (let k: number = 3 *
    strung; k < pushes.length; ++k)
    pushes[k] = masses[Math.floor(k / 3)] * falls[k];
  const forces: Float64Array | null = pushPoints(
    one,
    "force",
    places,
    rigids,
    end,
  );
  const kicks: Float64Array | null = pushPoints(
    one,
    "impulse",
    places,
    rigids,
    second,
  );
  for (let k: number = 3 *
    strung; k < pushes.length; ++k)
    pushes[k] += (forces?.[k] ?? 0) + (kicks?.[k] ?? 0) / (end - second);

  /** Twice the area of a triangle along its normal. */
  function spread(
    corners: ArrayLike<number>,
  ): readonly [number, number, number] {
    const [a, b, c]: readonly number[] = [
      3 * corners[0],
      3 * corners[1],
      3 * corners[2],
    ];
    const [ux, uy, uz]: readonly number[] = [
      places[b] - places[a],
      places[b + 1] - places[a + 1],
      places[b + 2] - places[a + 2],
    ];
    const [vx, vy, vz]: readonly number[] = [
      places[c] - places[a],
      places[c + 1] - places[a + 1],
      places[c + 2] - places[a + 2],
    ];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  }
  for (const { sheet: { pressure }, first, mesh: { cells }, areas } of sheets) {
    if (!pressure) continue;
    const own: Uint32Array = cells.map((point) => first + point);
    const sign: number = enclose(own, places) < 0 ? -1 : 1;
    for (let cell: number = 0; cell < areas.length; ++cell) {
      workspace?.work.debit("operations");
      const corners: Uint32Array = own.subarray(3 * cell, 3 * cell + 3);
      const out: readonly number[] = spread(corners);
      for (const point of corners)
        for (let axis: number = 0; axis < 3; ++axis)
        pushes[3 * point +
        axis] += (sign *
        pressure *
        out[axis]) / 6;
    }
  }

  // Only matters reached by an active fluid need displacement and drag shares.
  const taken: Float64Array[] = [];
  const outer: Float64Array[] = [];
  for (const bounded of [true, false])
    for (const law of laws) {
      workspace?.work.debit("operations");
      const { law: fluid, wave, matters: reached } = law;
      if (
        fluid.type !== "fluid" ||
        fluid.bounded !== bounded ||
        second < fluid.during.start ||
        second >= fluid.during.end
      )
        continue;
      const frame: Float64Array = readLawFrame(
        one,
        law,
        places,
        rigids,
        second,
      );
      const volume = fluid.volume;
      /** Share of a cell that this fluid holds. */
      function hold(
        corners: ArrayLike<number>,
        before: Float64Array,
        cell: number,
      ): number {
      const left: number = 1 - before[cell];
      // A fluid without a surface holds all that is left.
      if (!bounded) {
        before[cell] += left;
        return left;
      }
      if (left === 0) return 0;
      const middle = [0, 1, 2].map((axis) => Array.from(corners).reduce((
          sum,
          point,
        ) => sum + places[3 * point + axis] / corners.length, 0));
      if (volume && !inFluidOutline(volume, frame, middle[0], middle[1], middle[2]))
        return 0;
      const bed = volume?.bedY;
      const below = bed === undefined
        ? 0
        : shareBelow(Array.from(corners, (point) => places[3 * point + 1] - bed));
      if (below === 1) return 0;
      const surface: Float64Array = readSurface(wave, frame, second, middle);
      const share: number = Math.min(
        left,
        Math.max(0, shareBelow(
          Array.from(corners, (point) =>
            [0, 1, 2].reduce(
              (sum, axis) => sum + surface[4 + 3 * axis] * (places[3 * point + axis] - surface[axis]),
              0,
            ),
          ),
        ) - below),
      );
      before[cell] += share;
      return share;
    }
      function bear(corners: ArrayLike<number>, size: number): void {
      for (let k: number = 0; k < corners.length; ++k)
          for (let axis: number = 0; axis < 3; ++axis)
            pushes[3 * corners[k] +
            axis] -= (fluid.type === "fluid" ? fluid.density : 0) * (size /
            corners.length) * falls[3 * corners[k] +
            axis];
    }
      /** Let the stream push a triangle by a multiple of half its density. */
      function resist(corners: ArrayLike<number>, multiple: number): void {
      if (fluid.type !== "fluid") return;
      const out: readonly number[] = spread(corners);
      const twice: number = Math.sqrt(
        out[0] * out[0] + out[1] * out[1] + out[2] * out[2],
      );
      if (twice === 0) return;
      const normal: readonly number[] = out.map((value) => value / twice);
      const [middle, goes]: readonly (readonly number[])[] = [places, speeds].map(
        (all) =>
          [0, 1, 2].map(
            (axis) => (all[3 * corners[0] + axis] + all[3 * corners[1] + axis] + all[3 * corners[2] + axis]) / 3,
          ),
      );
      const stream: readonly number[] = readFluid(
        law,
        fluid,
        frame,
        second,
        middle,
      );
      const against: readonly number[] = goes.map(
        (value, axis) => value - stream[axis],
      );
      const speed: number = Math.sqrt(
        against[0] * against[0] + against[1] * against[1] + against[2] * against[2],
      );
      // Newtons for each metre per second along the normal.
      const rise: number = (fluid.density * multiple * twice * speed) / 4;
      if (rise === 0) return;
      if (!hasDrags) {
        workspace?.doubles(9 * masses.length);
        drags = new Float64Array(9 * masses.length);
        hasDrags = true;
      }
      const flows: number = stream[0] * normal[0] +
          stream[1] * normal[1] +
          stream[2] * normal[2];
      for (let k: number = 0; k < 3; ++k)
          for (let row: number = 0; row < 3; ++row) {
            pushes[3 * corners[k] + row] += (rise / 3) * flows * normal[row];
            for (let column: number = 0; column < 3; ++column)
              drags[9 * corners[k] +
              3 * row +
              column] += (rise /
              3) * normal[row] * normal[column];
          }
    }
      for (const [number, sheet] of sheets.entries()) {
        const { matter, fabrics } = meshes!.sheets[number];
        if (!reached.includes(matter)) continue;
        if (!taken[matter]) workspace?.doubles(matters[matter].mesh.parents.length);
        taken[matter] ??= new Float64Array(matters[matter].mesh.parents.length);
        const { first, mesh: { cells }, areas }: ILooseSheet = sheet;
        workspace?.work.debit("operations", areas.length);
        const closed: number = 1 - (sheet.sheet.open ?? 0);
        for (let cell: number = 0; cell < areas.length; ++cell) {
          if (areas[cell] === 0) continue;
          const corners: readonly number[] = [
            first + cells[3 * cell],
            first + cells[3 * cell + 1],
            first + cells[3 * cell + 2],
          ];
          const share: number = closed * hold(corners, taken[matter], cell);
          if (share <= 0) continue;
          bear(corners, share * areas[cell] * fabrics[cell].thickness);
          resist(corners, share * readFace(one, matter));
        }
      }
      for (
        const [number, { first, mesh: { cells }, sizes }] of
        volumes.entries()
      ) {
        const { matter } = meshes!.volumes[number];
        if (!reached.includes(matter)) continue;
        if (!taken[matter]) workspace?.doubles(sizes.length);
        taken[matter] ??= new Float64Array(sizes.length);
        workspace?.work.debit("operations", sizes.length);
        for (let cell: number = 0; cell < sizes.length; ++cell) {
          const corners: readonly number[] = [0, 1, 2, 3].map(
            (corner) => first + cells[4 * cell + corner],
          );
          const share: number = sizes[cell] > 0
            ? hold(corners, taken[matter], cell)
            : 0;
          if (share > 0) bear(corners, share * sizes[cell]);
        }
        const { offsets, facets } = meshes!;
        const start = offsets[matter];
        const stop = offsets[matter + 1];
        if (!outer[matter]) workspace?.doubles((stop - start) / 3);
        outer[matter] ??= new Float64Array((stop - start) / 3);
        workspace?.work.debit("operations", (stop - start) / 3);
        for (let at = start; at < stop; at += 3) {
          const corners = facets.subarray(at, at + 3);
          const share: number = hold(corners, outer[matter], (at - start) / 3);
          if (share > 0) resist(corners, (share * readFace(one, matter)) / 2);
        }
      }
    }
  return { pushes, drags, hasDrags };
}

/** What drives the points of sheets and volumes from outside. */
interface IDriven {
  /** Newtons that do not depend on their speeds, three numbers for each point. */
  readonly pushes: Float64Array;

  /** Newtons against each metre per second, nine numbers row by row for each point. */
  readonly drags: Float64Array;

  /** Whether any fluid/drag term may be non-zero. */
  readonly hasDrags: boolean;
}

/** Read six times the volume that triangles enclose about their first corner. It is negative when they are seen from inside. */
function enclose(corners: Uint32Array, places: Float64Array): number {
  let sum: number = 0;
  for (let at: number = 0; at < corners.length; at += 3) {
    const [a, b, c]: readonly (readonly number[])[] = [0, 1, 2].map((corner) =>
      [0, 1, 2].map(
        (axis) => places[3 * corners[at + corner] + axis] - places[3 * corners[0] + axis],
      ),
    );
    sum +=
      a[0] * (b[1] * c[2] -
      b[2] * c[1]) + a[1] * (b[2] * c[0] -
      b[0] * c[2]) + a[2] * (b[0] * c[1] -
      b[1] * c[0]);
  }
  return sum;
}
