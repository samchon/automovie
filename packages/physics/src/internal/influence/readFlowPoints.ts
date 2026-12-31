import { FRAME } from "./FRAME";
import type { IFlowPoint } from "./IFlowPoint";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidSurface } from "./IFluidSurface";
import { inFluidOutline } from "./inFluidOutline";
import { shareBelow } from "./shareBelow";

interface IMutableFlowPoint {
  place: [number, number, number];
  share: number;
  height: number;
  span: number;
  surface: Float64Array;
  waveBuffer: Float64Array | null;
}

/**
 * Read how a solid lies in a fluid by the middles of its eight parts.
 *
 * The projection of a cell onto the normal is a sum of three uniform
 * intervals. Combine the two smaller ones, keeping the full span. The
 * resulting trapezoidal density is exact for a tilt about one cell axis.
 *
 * @param frames Frames of the links of its body.
 * @param carrier The frame that carries the fluid at that second.
 * @param width Metres over which a part comes in at least, 0 for a part that lies level to come in at once.
 * @param scratch Optional caller-owned eight-slot buffer reused across synchronous calls.
 */
export function readFlowPoints(
  { link, centre, axes, half }: IFlowSolid,
  frames: Float64Array,
  second: number,
  carrier: Float64Array,
  { wave, volume }: IFluidSurface,
  width: number,
  scratch?: IFlowPoint[],
): readonly IFlowPoint[] {
  const base: number = FRAME * link;
  const r00: number = frames[base + 3]!;
  const r01: number = frames[base + 4]!;
  const r02: number = frames[base + 5]!;
  const r10: number = frames[base + 6]!;
  const r11: number = frames[base + 7]!;
  const r12: number = frames[base + 8]!;
  const r20: number = frames[base + 9]!;
  const r21: number = frames[base + 10]!;
  const r22: number = frames[base + 11]!;
  const mx: number = frames[base]! + r00 * centre.x + r01 * centre.y + r02 * centre.z;
  const my: number = frames[base + 1]! + r10 * centre.x + r11 * centre.y + r12 * centre.z;
  const mz: number = frames[base + 2]! + r20 * centre.x + r21 * centre.y + r22 * centre.z;

  const h0: number = half[0]! / 2;
  const h1: number = half[1]! / 2;
  const h2: number = half[2]! / 2;
  const ax0 = axes[0]!;
  const ax1 = axes[1]!;
  const ax2 = axes[2]!;
  const a0x: number = (r00 * ax0.x + r01 * ax0.y + r02 * ax0.z) * h0;
  const a0y: number = (r10 * ax0.x + r11 * ax0.y + r12 * ax0.z) * h0;
  const a0z: number = (r20 * ax0.x + r21 * ax0.y + r22 * ax0.z) * h0;
  const a1x: number = (r00 * ax1.x + r01 * ax1.y + r02 * ax1.z) * h1;
  const a1y: number = (r10 * ax1.x + r11 * ax1.y + r12 * ax1.z) * h1;
  const a1z: number = (r20 * ax1.x + r21 * ax1.y + r22 * ax1.z) * h1;
  const a2x: number = (r00 * ax2.x + r01 * ax2.y + r02 * ax2.z) * h2;
  const a2y: number = (r10 * ax2.x + r11 * ax2.y + r12 * ax2.z) * h2;
  const a2z: number = (r20 * ax2.x + r21 * ax2.y + r22 * ax2.z) * h2;

  // The bed stays horizontal in world coordinates when the surface rises or tilts.
  const bed = volume?.bedY;
  let vertical: number = 0;
  let bedMajor: number = 0;
  if (bed !== undefined) {
    const v0: number = Math.abs(a0y);
    const v1: number = Math.abs(a1y);
    const v2: number = Math.abs(a2y);
    vertical = v0 + v1 + v2;
    const longest: number = Math.max(v0, v1, v2);
    bedMajor = Math.max(longest, vertical - longest);
  }
  const dryHeight: number = Math.max(vertical, width, Number.MIN_VALUE);

  const out: IMutableFlowPoint[] = scratch !== undefined
    ? (scratch as unknown as IMutableFlowPoint[])
    : new Array<IMutableFlowPoint>(8);
  const cx: number = carrier[0]!;
  const cy: number = carrier[1]!;
  const cz: number = carrier[2]!;
  let plainSpan: number = 0;
  let plainMajor: number = 0;
  let pnx: number = 0;
  let pny: number = 0;
  let pnz: number = 0;
  if (wave === null) {
    pnx = carrier[4]!;
    pny = carrier[7]!;
    pnz = carrier[10]!;
    const s0: number = Math.abs(a0x * pnx + a0y * pny + a0z * pnz);
    const s1: number = Math.abs(a1x * pnx + a1y * pny + a1z * pnz);
    const s2: number = Math.abs(a2x * pnx + a2y * pny + a2z * pnz);
    plainSpan = s0 + s1 + s2;
    const largest: number = Math.max(s0, s1, s2);
    plainMajor = Math.max(largest, plainSpan - largest);
  }

  /** How much of one part lies in the fluid, given how high it lies over the surface there. */
  function fill(
    entry: IMutableFlowPoint,
    surface: Float64Array,
    height: number,
    span: number,
    major: number,
  ): void {
    const y: number = entry.place[1];
    let share: number = shareBelow(height, span, major, width);
    if (bed !== undefined) {
      const offset: number = y - bed;
      if (offset < vertical) {
        const below: number = shareBelow(offset, vertical, bedMajor, 0);
        share = Math.max(0, share - below);
        height = Math.max(height, -offset - vertical + span);
      }
    }
    entry.share = share;
    entry.height = height;
    entry.span = span;
    entry.surface = surface;
  }

  /** Parts whose place under the waves is still to be read, with a copy of the carrier for each. */
  const waved: IMutableFlowPoint[] = [];
  const surfaces: Float64Array[] = [];
  for (let corner: number = 0; corner < 8; ++corner) {
    const s0: number = (corner & 1) !== 0 ? 1 : -1;
    const s1: number = (corner & 2) !== 0 ? 1 : -1;
    const s2: number = (corner & 4) !== 0 ? 1 : -1;
    const x: number = mx + s0 * a0x + s1 * a1x + s2 * a2x;
    const y: number = my + s0 * a0y + s1 * a1y + s2 * a2y;
    const z: number = mz + s0 * a0z + s1 * a1z + s2 * a2z;

    let entry: IMutableFlowPoint | undefined = scratch !== undefined ? out[corner] : undefined;
    let place: [number, number, number];
    if (entry === undefined) {
      place = [x, y, z];
      entry = { place, share: 0, height: dryHeight, span: 0, surface: carrier, waveBuffer: null };
      out[corner] = entry;
    } else {
      place = entry.place;
      place[0] = x;
      place[1] = y;
      place[2] = z;
    }

    if (volume && ((bed !== undefined && y + vertical < bed) ||
        !inFluidOutline(volume, carrier, x, y, z))) {
      entry.share = 0;
      entry.height = dryHeight;
      entry.span = 0;
      entry.surface = carrier;
      continue;
    }

    if (wave === null) {
      fill(entry, carrier, (x - cx) * pnx + (y - cy) * pny + (z - cz) * pnz, plainSpan, plainMajor);
      continue;
    }
    let surface: Float64Array;
    if (scratch !== undefined) {
      if (entry.waveBuffer === null) entry.waveBuffer = new Float64Array(FRAME);
      surface = entry.waveBuffer;
      surface.set(carrier);
    } else {
      surface = carrier.slice();
    }
    waved.push(entry);
    surfaces.push(surface);
  }
  if (wave === null) return out;

  if (wave.all) wave.all(second, waved.map(({ place }) => place), surfaces);
  else for (const [at, { place }] of waved.entries()) wave(second, place, surfaces[at]!);
  for (const [at, entry] of waved.entries()) {
    const surface: Float64Array = surfaces[at]!;
    const [x, y, z] = entry.place;
    const nx: number = surface[4]!;
    const ny: number = surface[7]!;
    const nz: number = surface[10]!;
    const r0: number = Math.abs(a0x * nx + a0y * ny + a0z * nz);
    const r1: number = Math.abs(a1x * nx + a1y * ny + a1z * nz);
    const r2: number = Math.abs(a2x * nx + a2y * ny + a2z * nz);
    const span: number = r0 + r1 + r2;
    const largest: number = Math.max(r0, r1, r2);
    fill(
      entry,
      surface,
      (x - surface[0]!) * nx + (y - surface[1]!) * ny + (z - surface[2]!) * nz,
      span,
      Math.max(largest, span - largest),
    );
  }
  return out;
}
