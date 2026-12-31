import { upperDiv } from "../clearance/upperDiv";
import { SPARE } from "../free-flight/SPARE";
import { FRAME_BLUR } from "./FRAME_BLUR";
import { FRAME_BOUNDS } from "./FRAME_BOUNDS";
import { FRAME_GAPS } from "./FRAME_GAPS";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameGap } from "./IFrameGap";
import type { IMovedFrame } from "./IMovedFrame";
import type { IMovedWater } from "./IMovedWater";
import type { IRange } from "./IRange";
import type { ISoakGap } from "./ISoakGap";
import type { IWaveGap } from "./IWaveGap";
import type { IWayGap } from "./IWayGap";
import { listFlowParts } from "./listFlowParts";
import { readPoint } from "./readPoint";
import { restBound } from "./restBound";
import { shareBelow } from "./shareBelow";
import { sizeTimes } from "./sizeTimes";
import { turnVector } from "./turnVector";
import { waveGap } from "./waveGap";
import { wayGap } from "./wayGap";

/**
 * Bound how far the wet share of a solid can differ between two near states over a time, by the eight parts that the law reads.
 *
 * The law spreads each part over its height as a sum of two uniform ways, of half lengths `a` and `b` with `a` the greater one.
 * That has nowhere more than `1 / 2 a` of the part on one metre. A height that differs by `h` and half lengths that differ by
 * `d` in sum move no bit of the part farther than `h + d` over the surface. So the share differs by at most `(h + d) / 2 a`. A
 * part that comes in over a stated width has `1 / width` on one metre.
 *
 * The same holds for a state against what it is at the begin, with the way that both go until then.
 *
 * Over waves the height above the plane near a part is `H b` with its height `H` above the surface right there and the upward part
 * `b` of the normal, which is at most 1. So that height differs by at most what `H` does and by `H` times what the normal does.
 *
 * A bed takes what of a part lies below it, by the same rule along the vertical. So the share differs by no more than both do in
 * sum, and by no more than the greatest share below the surface.
 *
 * The middle of a part tells on which side of a shore it is, in the axes of the frame that carries the water. One that is farther
 * from the shore than both states can go stays on its side. Any other one has its share or nothing, so it may lose or get all of it.
 *
 * @param link The link of the solid.
 * @param water The surface.
 * @param width Metres over which a part comes in at least.
 * @param length Seconds of the time.
 */
export function soakGap(
  solid: IFlowSolid,
  link: IMovedFrame,
  water: IMovedWater,
  width: number,
  length: number,
): ISoakGap {
  const { axes, half }: IFlowSolid = solid;
  const { frame: carrier, bed, shore }: IMovedWater = water;
  const tilts: number = (link.moved.turn + water.moved.turn) * (1 + SPARE);
  /** How far both turn against each other over the time. */
  const turns: number = sizeTimes(link.goes.turning + water.goes.turning, length) * (1 + SPARE);
  const sides: readonly (readonly number[])[] = axes.map((axis, k) => turnVector(link.frame, axis, half[k]! / 2));
  // All parts are turned alike, and only waves have another normal at each of them.
  const plain: IReach | null = water.waves === null ? reachAlong(upOf(carrier), tilts, turns) : null;
  // The bed does not move, so only the solid turns against it.
  const upright: IReach | null = bed === null
    ? null
    : reachAlong([0, 1, 0], link.moved.turn, sizeTimes(link.goes.turning, length) * (1 + SPARE));
  const parts: (ISoakGap.IPart & IPortion)[] = listFlowParts(solid).map((spot) => {
    const place: [number, number, number] = readPoint(link.frame, 0, spot);
    const moved: IFrameGap = FRAME_GAPS.carry(link.moved, FRAME_GAPS.stay(spot));
    const goes: IFrameBound = FRAME_BOUNDS.carry(link.goes, restBound(spot));
    const way: IWayGap = wayGap(water, place, moved.place, goes.speed, length);
    const met: IWaveGap = waveGap(water, place, way, length);
    const { plane, change: waved, strays: waves }: IWaveGap = met;
    const reach: IReach = plain ??
      reachAlong(upOf(plane), (tilts + waved.lean) * (1 + SPARE), (turns + waves.lean) * (1 + SPARE));
    const height: number =
      (place[0] - plane[0]!) * plane[4]! + (place[1] - plane[1]!) * plane[7]! + (place[2] - plane[2]!) * plane[10]!;
    /** Greatest metres at the begin between the middle and the surface right above or below it. */
    const above: number = (Math.abs(height) / (plane[4]! * carrier[4]! + plane[7]! * carrier[7]! + plane[10]! * carrier[10]!)) *
      (1 + 4 * SPARE);
    const lifts: number = (way.slides + waves.height) * (1 + SPARE);
    /** By how much the height over the plane goes over the time, and by how much it differs at one second. */
    const rises: number = (lifts + sizeTimes(above, waves.lean)) * (1 + SPARE);
    const shift: number = (way.shift + waved.height + sizeTimes((above + lifts) * (1 + SPARE), waved.lean)) * (1 + SPARE);
    const loose: number = (shift + rises + FRAME_BLUR * (moved.reach + water.moved.reach + reach.span)) * (1 + SPARE);
    const share: number = shareBelow(height, reach.span, reach.major, width);
    const leaves: number = changeOf(reach, height, rises, reach.lean, loose, width);
    const below: IPortion = {
      read: share,
      strays: leaves,
      share: leaves === 0 ? share : Math.min(1, (share + leaves) * (1 + SPARE)),
      change: changeOf(reach, height, shift, reach.tilt, loose, width),
    };
    return {
      ...holdPart(cutPart(below, place, moved, goes), place, way, moved.reach + water.moved.reach),
      spot, place, moved, goes, water: met,
      span: {
        own: length === 0
          ? { least: reach.span, greatest: reach.span }
          : { least: Math.max(0, reach.span * (1 - SPARE) - reach.lean), greatest: (reach.span + reach.lean) * (1 + SPARE) },
        any: { least: reach.flattest, greatest: reach.tallest },
        change: reach.tilt,
      },
    };
  });
  const mean = (key: "read" | "strays" | "change"): number => parts.reduce((sum, part) => sum + part[key], 0) / parts.length;
  const change: number = mean("change") * (1 + SPARE);
  const wet: IRange = rangeOf({ least: mean("read"), greatest: mean("read") }, mean("strays") * (1 + SPARE));
  return { wet, ...rangeOf(wet, change), change, parts };

  /** Take from a part what the bed holds of it. */
  function cutPart(below: IPortion, place: Place, moved: IFrameGap, goes: IFrameBound): IPortion {
    if (bed === null || upright === null) return below;
    const height: number = place[1] - bed;
    const rises: number = sizeTimes(goes.speed, length) * (1 + SPARE);
    const loose: number = (moved.place + rises + FRAME_BLUR * (moved.reach + Math.abs(bed) + upright.span)) * (1 + SPARE);
    const read: number = Math.max(0, below.read - shareBelow(height, upright.span, upright.major, 0));
    const strays: number = Math.min(
      below.share,
      (below.strays + changeOf(upright, height, rises, upright.lean, loose, 0)) * (1 + SPARE),
    );
    const change: number = changeOf(upright, height, moved.place, upright.tilt, loose, 0);
    return {
      read,
      strays,
      share: strays === 0 ? read : Math.min(below.share, (read + strays) * (1 + SPARE)),
      change: Math.min(1, (below.share + below.change) * (1 + SPARE), (below.change + change) * (1 + SPARE)),
    };
  }

  /**
   * Leave a part its share only within the shore.
   *
   * @param way How far its middle differs and goes, as the water sees it.
   * @param reaches Metres that are added up to place the middle and the water.
   */
  function holdPart(part: IPortion, place: Place, { shift, slides }: IWayGap, reaches: number): IPortion {
    if (shore === null) return part;
    const isWithin: boolean = shore.holds(place);
    if (shore.away(place) * (1 - SPARE) > (shift + slides + (4 * FRAME_BLUR + SPARE) * reaches) * (1 + SPARE))
      return isWithin ? part : NONE;
    const { read, strays, share }: IPortion = isWithin ? part : NONE;
    return {
      read,
      ...(slides === 0 ? { strays, share } : { strays: part.share, share: part.share }),
      // At one place in the water both states are on the same side.
      change: shift === 0 ? part.change : Math.min(1, (part.share + part.change) * (1 + SPARE)),
    };
  }

  /**
   * Bound how high a part reaches along the normal of a plane.
   *
   * @param apart How far the part and the normal turn against each other between both states.
   * @param over How far they do over the time.
   */
  function reachAlong([nx, ny, nz]: Place, apart: number, over: number): IReach {
    let [span, largest, tilt, lean]: [number, number, number, number] = [0, 0, 0, 0];
    for (const [k, [x, y, z]] of sides.entries()) {
      const side: number = Math.abs(x! * nx + y! * ny + z! * nz);
      span += side;
      largest = Math.max(largest, side);
      tilt = (tilt + sizeTimes(half[k]! / 2, Math.min(2, apart))) * (1 + SPARE);
      lean = (lean + sizeTimes(half[k]! / 2, Math.min(2, over))) * (1 + SPARE);
    }
    return {
      span,
      major: Math.max(largest, span - largest),
      tilt,
      lean,
      tallest: (span + tilt + lean) * (1 + SPARE),
      flattest: Math.max(0, span * (1 - SPARE) - tilt - lean),
    };
  }
}

type Place = readonly [number, number, number];

/** How much of a part is in the water. */
interface IPortion extends Pick<ISoakGap.IPart, "share" | "change"> {
  /** The share at the begin, in the state that is read. */
  readonly read: number;

  /** How far that of this state leaves it over the time. */
  readonly strays: number;
}

/** A part that stays out of the water in both states. */
const NONE: IPortion = { read: 0, strays: 0, share: 0, change: 0 };

/** Read the normal of a plane. */
function upOf(plane: Float64Array): Place {
  return [plane[4]!, plane[7]!, plane[10]!];
}

/**
 * Bound by how much the share of a part below a plane differs when its height goes by `shift` and its half lengths by `tips`.
 *
 * @param loose Metres by which the height may be off in either state at any second.
 * @param width Metres over which the part comes in at least.
 */
function changeOf(
  { major, lean, tallest, flattest }: IReach,
  height: number,
  shift: number,
  tips: number,
  loose: number,
  width: number,
): number {
  // From this height over the plane on a part is dry in both states, and as deep below it is wet.
  if (Math.abs(height) - loose >= Math.max(tallest, width / 2) || (shift === 0 && tips === 0)) return 0;
  if (width > 2 * tallest) return Math.min(1, upperDiv(shift, width) * (1 + SPARE));
  if (width <= 2 * flattest)
    return Math.min(1, upperDiv(shift + 2 * tips, 2 * Math.max(0, major * (1 - SPARE) - lean)) * (1 + SPARE));
  // It may come in by either rule, and these do not meet.
  return 1;
}

/** How high a part reaches along a normal, metres. */
interface IReach {
  /** Half of its height at the begin. */
  readonly span: number;

  /** The greater one of its longest half side along the normal and the sum of the others. */
  readonly major: number;

  /** How far that half height differs, and how far it goes over the time. */
  readonly tilt: number;
  readonly lean: number;

  /** Greatest and least of it in either state. */
  readonly tallest: number;
  readonly flattest: number;
}

/** Widen a range of shares, which stays as it is where nothing changes. */
function rangeOf({ least, greatest }: IRange, change: number): IRange {
  if (change === 0) return { least, greatest };
  return {
    least: Math.max(0, (least - change) * (1 - SPARE)),
    greatest: Math.min(1, (greatest + change) * (1 + SPARE)),
  };
}
