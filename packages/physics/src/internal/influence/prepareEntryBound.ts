import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { FRAME } from "./FRAME";
import { FRAME_BLUR } from "./FRAME_BLUR";
import type { IEntryBound } from "./IEntryBound";
import type { IFlowPoint } from "./IFlowPoint";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidSurface } from "./IFluidSurface";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameBounder } from "./IFrameBounder";
import type { ILinkBounds } from "./ILinkBounds";
import type { IWaveChange } from "./IWaveChange";
import { boundCurveMotion } from "./boundCurveMotion";
import { carryBound } from "./carryBound";
import { inFluidOutline } from "./inFluidOutline";
import { prepareFrameBound } from "./prepareFrameBound";
import { prepareShoreDistance } from "./prepareShoreDistance";
import { readFlowPoints } from "./readFlowPoints";
import { restBound } from "./restBound";
import { turnVector } from "./turnVector";

/**
 * Prepare what proves over a time that no part of a body comes into a fluid, or that some of it stays there.
 *
 * Each solid is read by its eight parts, as the fluid bears it. In the axes of the surface a part comes no nearer than by
 * its way, by the change of the waves beside it and by its turn. A part whose middle lies below the surface is in the
 * fluid however it is turned. The bed holds a part back that lies below it, and a part counts as inside of the shore or
 * outside of it only where its way is shorter than its distance from the shore.
 *
 * So both bounds come down to what is read as the time gets shorter, but for what a reading of waves misses.
 *
 * @param body Place of the body in the request.
 * @param solids The solids that the fluid reaches.
 * @returns The bounds, or `null` where nothing tells how fast the surface goes or how steep its waves are.
 */
export function prepareEntryBound(
  { surface: stated, level, volume }: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  body: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
  solids: readonly IFlowSolid[],
  surface: IFluidSurface,
): IEntryBound | null {
  const carrier: IFrameBounder | null = prepareFrameBound(stated, bodies);
  if (carrier === null || !carrier.turns) return null;
  const waves: Omit<IWaveChange, "rates"> | null = surface.wave === null ? STILL : (surface.change?.() ?? null);
  if (waves === null) return null;
  const { slope } = waves;
  const steepest: number = upperHypot3(1, slope, 0);
  /** The surface without its bed and its shore, which are bounded by themselves. */
  const open: IFluidSurface = { read: surface.read, wave: surface.wave };
  const shore: ReturnType<typeof prepareShoreDistance> = prepareShoreDistance(volume);
  const parts = solids.map((solid) => {
    const size: number = upperSum(upperSum(solid.half[0], solid.half[1]), solid.half[2]) / 2;
    const { reach, ...rest } = restBound(solid.centre);
    return { solid, size, rest: { ...rest, reach: upperSum(reach, size) } };
  });
  const frame: Float64Array = new Float64Array(FRAME);
  const cells: IFlowPoint[] = [];

  /** Bound for each part of a solid that may lie within the shore how deep it goes and how far out it comes. */
  function bound(
    from: number,
    to: number,
    links: readonly Float64Array[],
    bounds: ILinkBounds,
    take: (deep: number, out: number, isInside: boolean) => void,
  ): void {
    const seconds: number = upperSum(to, -from);
    const base: IFrameBound = carrier!.read(from, to, bounds);
    const seat: IFrameBound = level
      ? carryBound(base, { ...boundCurveMotion(level, from, to), turning: 0, twist: 0 })
      : base;
    surface.read(from, links, frame);
    for (const { solid, size, rest } of parts) {
      const own: IFrameBound = bounds(body, solid.link);
      const point: IFrameBound = carryBound(own, rest);
      const goes: number = upperSum(point.speed, seat.speed);
      /** Metres by which the turn can move the lowest place of a part against its middle. Two sizes are the most. */
      const turns: number = upperProduct(size, Math.min(2, upperProduct(upperSum(own.turning, seat.turning), seconds)));
      const blur: number = upperProduct(4 * FRAME_BLUR, upperSum(seat.reach, point.reach));
      /** How high a part reaches above its middle in the world, for the bed. */
      const vertical: number = volume?.bedY === undefined
        ? 0
        : solid.axes.reduce(
            (sum, axis, k) =>
              sum + Math.abs(turnVector(links[body]!.subarray(FRAME * solid.link, FRAME * (solid.link + 1)), axis, solid.half[k]! / 2)[1]!),
            0,
          );
      const lifts: number = upperSum(
        upperSum(upperProduct(point.speed, seconds), blur),
        upperProduct(size, Math.min(2, upperProduct(own.turning, seconds))),
      );
      for (const { place: [x, y, z], height, span, surface: plane } of readFlowPoints(solid, links[body]!, from, frame, open, 0, cells)) {
        const [dx, dy, dz]: [number, number, number] = [x - frame[0]!, y - frame[1]!, z - frame[2]!];
        const lever: number = upperHypot3(dx, dy, dz);
        const slips: number = upperSum(goes, upperProduct(seat.turning, upperSum(lever, upperProduct(goes, seconds))));
        const way: number = upperSum(upperProduct(slips, seconds), upperSum(blur, upperProduct(SPARE, lever)));
        const change: ReturnType<IWaveChange["read"]> = waves!.read(way, seconds);
        // Over the upward part of its normal, the height above a plane is that above the surface right below.
        const upright: number = plane[4]! * frame[4]! + plane[7]! * frame[7]! + plane[10]! * frame[10]!;
        const above: number = height / upright;
        const half: number = span / upright;
        const shifts: number = upperSum(upperSum(way, change.height), 2 * SPARE * (Math.abs(above) + half));
        const tilts: number = upperSum(
          upperProduct(turns, steepest),
          upperProduct(size, Math.min(change.lean, 2 * slope)),
        );
        let deep: number = upperSum(half - above, upperSum(shifts, tilts));
        let out: number = Math.min(upperSum(above - half, upperSum(shifts, tilts)), upperSum(above, shifts));
        if (volume?.bedY !== undefined) {
          const over: number = y - volume.bedY + vertical;
          deep = Math.min(deep, upperSum(over, lifts));
          out = Math.max(out, upperSum(-over, lifts));
        }
        if (shore === null) {
          take(deep, out, true);
          continue;
        }
        const isDecided: boolean = shore(frame, [x, y, z]) * (1 - SPARE) > way;
        const isInside: boolean = inFluidOutline(volume!, frame, x, y, z);
        if (isInside || !isDecided) take(deep, out, isInside && isDecided);
      }
    }
  }

  return {
    sinks: (from, to, links, bounds) => {
      let deepest: number = -Infinity;
      bound(from, to, links, bounds, (deep) => {
        deepest = Math.max(deepest, deep);
      });
      return deepest;
    },
    rises: (from, to, links, bounds) => {
      // One part that stays in the fluid keeps the body there.
      let least: number = Infinity;
      bound(from, to, links, bounds, (_deep, out, isInside) => {
        if (isInside) least = Math.min(least, out);
      });
      return least;
    },
  };
}

/** A surface without waves. */
const STILL: Omit<IWaveChange, "rates"> = { slope: 0, fastest: 0, read: () => ({ height: 0, lean: 0, flow: 0 }) };
