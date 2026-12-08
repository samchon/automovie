import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowSocketSelection,
} from "@automovie/interface";

import { contactWindowSocket } from "../../../law/contactWindowSocket";
import type { IPlaceRideFeetRetained } from "../IPlaceRideFeetRetained";

/**
 * The foot point a stirrup holds: the ball by name or a point relative to the
 * ankle; any other sole socket is not held.
 */
export function retainedSocket(
  socket: IAutoMovieMotionHumanContactWindow.Socket | undefined,
): IPlaceRideFeetRetained["socket"] | undefined {
  const selected:
    | IAutoMovieMotionHumanContactWindowSocketSelection
    | undefined = contactWindowSocket(socket);
  if (selected === undefined) return undefined;
  if (selected.type === "point") return selected.point;
  return selected.name === "ball" ? "ball" : undefined;
}
