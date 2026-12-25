import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { standing } from "./standing";
import { stated } from "./stated";

/**
 * One end of an act that comes to a place. What bears the body is stated by the whole act.
 *
 * @param stays How long it stays there. Absent, it only comes there.
 */
export function brought(
  id: string,
  location: IAutoMovieCompilerLocation | undefined,
  from: IAutoMovieInstantReference,
  { stance, ...place }: AutoMovieMotionReach.IThrough.IPlace,
  stays?: AutoMovieMotionWhen | null,
): IAutoMovieStagingGroup {
  return AutoMovieMotionReach.bring(
    stated({ ...place, id, location, from, stays, stance: standing(stance) }),
  );
}
