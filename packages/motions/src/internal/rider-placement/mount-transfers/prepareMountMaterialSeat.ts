import type {
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountOnFrameFrame } from "./HumanMountOnFrame";
import type { MountContext } from "./MountContext";
import { bind } from "./bind";

/**
 * Prepare the seat goal of an astride mount whose two actual stirrup treads
 * and seat are declared on one carrier. Bind the real seat slab by the four
 * corners of its declared top face, so a coincident bounding box, a rail or
 * another prop's seat cannot stand in for that plane. The hips are posed at
 * the mount's own final attitude before they are placed in the slab's frame.
 * The same film observation supplies the named seat and its material. A
 * reader with only the rigid site port supplies its own declared solids.
 * Parameter context: The body and its prop reader.
 * Parameter seat: The seat authored for the mount.
 * Parameter final: Read the exact terminal frame of the mount, in world
 * coordinates. Translation is immaterial to the fitted pelvis geometry.
 * Returns: The goal for `seated.root`, or undefined when the seat has no
 * qualified material binding.
 * If the bound deck cannot bear the posed pelvis.
 */
export function prepareMountMaterialSeat(
  context: MountContext,
  seat: IAutoMovieMotionHumanSeated.ISeat,
  final: () => IHumanMountOnFrameFrame,
): IAutoMovieVector3 | undefined {
  return bind(context, seat, final)?.goal;
}

export type { IPrepareMountMaterialSeatSite } from "./IPrepareMountMaterialSeatSite";

export type { IPrepareMountMaterialSeatSeatSite } from "./IPrepareMountMaterialSeatSeatSite";

export type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";

export { prepareMountMaterialSeatContext } from "./prepareMountMaterialSeatContext";
