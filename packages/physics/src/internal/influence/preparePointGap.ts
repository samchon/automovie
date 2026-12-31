import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { FRAME_GAPS } from "./FRAME_GAPS";
import type { IFrameBounder } from "./IFrameBounder";
import type { IFrameGap } from "./IFrameGap";
import type { IGapCase } from "./IGapCase";
import type { ILeverGap } from "./ILeverGap";
import type { IMovedFrame } from "./IMovedFrame";
import { boundStray } from "./boundStray";
import { chainFrameBound } from "./chainFrameBound";
import { leverGap } from "./leverGap";
import { prepareFrameBound } from "./prepareFrameBound";

/**
 * Prepare how far a stated frame at which something pushes a body can differ between two near states over a time.
 *
 * @returns What takes the frame at the begin, and tells the way to it from the root when that is asked for. `null` where nothing
 *   tells how far the frame goes.
 */
export function preparePointGap(
  frame: AutoMoviePhysicsInfluencePreparing.IFrame,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): ((given: IGapCase, read: Float64Array) => IMovedFrame & { readonly lever: () => ILeverGap }) | null {
  const gaps: IFrameBounder<IFrameGap> | null = chainFrameBound(frame, bodies, FRAME_GAPS);
  const bounds: IFrameBounder | null = prepareFrameBound(frame, bodies);
  if (gaps === null || bounds === null) return null;
  const index: number = frame.type === "link" ? bodies.findIndex(({ body }) => body === frame.body) : -1;
  // readBodyFrames copies the root exactly for a link without a movement.
  // Adding a zero offset then leaves no lever in either state.
  const centred = frame.type === "link" && bodies.length === 1 && index === 0 &&
    !bodies[0]!.links[frame.link]!.moves &&
    frame.at.position.x === 0 && frame.at.position.y === 0 && frame.at.position.z === 0;
  return (given, read) => {
    const moved: IFrameGap = gaps.read(given.second, given.to, given.gaps);
    const goes: IMovedFrame["goes"] = bounds.read(given.second, given.to, given.bounds);
    return {
      frame: read,
      moved,
      goes,
      lever: () => centred ? { arm: 0, shift: 0 } : (frame.type === "link"
        ? leverGap(given, read, null, boundStray(given, index, frame.link, frame.at.position))
        // Both may go their own way in the world.
        : leverGap(given, read, moved.place, upperProduct(upperSum(goes.speed, given.gap.speed), given.length))),
    };
  };
}
