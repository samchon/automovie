import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import type { AutoMovieMotionFace } from "../../templates/everyday/tasks/AutoMovieMotionFace";
import { UNSTATED } from "./UNSTATED";
import { brought } from "./brought";

/** A frame that stands at a place, or a site that is laid on another one, from one moment of an act to another. */
export function presented(
  id: string,
  location: IAutoMovieCompilerLocation,
  from: IAutoMovieInstantReference,
  shows: AutoMovieMotionFace.IPlaced | AutoMovieMotionFace.ILaid,
  arrives: IAutoMovieInstantNamed,
  leaves: IAutoMovieInstantNamed,
): IAutoMovieStagingGroup {
  if (shows.type === "laid")
    return AutoMovieMotionContact.rest({ ...shows.touch, id, location, from, arrives, lasts: leaves, stance: UNSTATED });
  const { type: _, ...target } = shows;
  return brought(
    id,
    location,
    from,
    { ...target, arrives, stance: UNSTATED },
    leaves,
  );
}
