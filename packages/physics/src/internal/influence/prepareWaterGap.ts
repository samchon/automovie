import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FRAME } from "./FRAME";
import { FRAME_BOUNDS } from "./FRAME_BOUNDS";
import { FRAME_GAPS } from "./FRAME_GAPS";
import type { IFluidSurface } from "./IFluidSurface";
import type { IFrameBound } from "./IFrameBound";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameGap } from "./IFrameGap";
import type { IGapCase } from "./IGapCase";
import type { IMovedWater } from "./IMovedWater";
import type { IWaveChange } from "./IWaveChange";
import { boundCurveMotion } from "./boundCurveMotion";
import { chainFrameBound } from "./chainFrameBound";
import { inFluidOutline } from "./inFluidOutline";
import { prepareFrameBound } from "./prepareFrameBound";
import { prepareShoreDistance } from "./prepareShoreDistance";

/**
 * Prepare how far the frame that carries a fluid can differ between two near states, and how it goes over a time.
 *
 * @param frame The stated frame of its surface.
 * @param level The curve by which the surface goes up in that frame, or `null`.
 * @returns What reads that frame at the begin with its bounds, its waves and its ends, or `null` where nothing tells how far the
 *   frame goes or how steep the waves are.
 */
export function prepareWaterGap(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  level: IAutoMovieStagedCurve | null,
  { read, wave, change, volume }: IFluidSurface,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): ((given: Pick<IGapCase, "second" | "to" | "links" | "gaps" | "bounds">) => IMovedWater) | null {
  const bounder: IFrameBounder<IFrameGap> | null = chainFrameBound(frame, bodies, FRAME_GAPS);
  const mover: IFrameBounder | null = prepareFrameBound(frame, bodies);
  if (bounder === null || mover === null) return null;
  const changes: IWaveChange | null = wave && (change?.() ?? null);
  if (wave !== null && changes === null) return null;
  const away: ReturnType<typeof prepareShoreDistance> = prepareShoreDistance(volume);
  return ({ second, to, links, gaps, bounds }) => {
    const carrier: Float64Array = new Float64Array(FRAME);
    read(second, links, carrier);
    const waves: IMovedWater["waves"] = wave && changes && {
      time: Math.max(Math.abs(second), Math.abs(to)),
      fastest: changes.fastest,
      read: changes.read,
      plane: (place) => {
        const plane: Float64Array = carrier.slice();
        wave(second, place, plane);
        return plane;
      },
    };
    const ends: Pick<IMovedWater, "bed" | "shore"> = {
      bed: volume?.bedY ?? null,
      shore: volume && away
        ? { holds: ([x, y, z]) => inFluidOutline(volume, carrier, x, y, z), away: (place) => away(carrier, place) }
        : null,
    };
    const seat: IFrameGap = bounder.read(second, to, gaps);
    const goes: IFrameBound = mover.read(second, to, bounds);
    if (level === null) return { frame: carrier, moved: seat, goes, waves, ...ends };
    const { reach, speed, acceleration }: ReturnType<typeof boundCurveMotion> = boundCurveMotion(level, second, to);
    return {
      frame: carrier,
      moved: FRAME_GAPS.carry(seat, { ...FRAME_GAPS.stay({ x: 0, y: reach, z: 0 }), speed }),
      goes: FRAME_BOUNDS.carry(goes, { reach, speed, acceleration, turning: 0, twist: 0 }),
      waves,
      ...ends,
    };
  };
}
