import type {
  IAutoMovieCompilerLocation,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionContact } from "@automovie/motions";

import { sdkFrames } from "./sdkFrames";

/**
 * A person stands in balance where the staging puts both feet, as the act `<person>Stands`.
 *
 * @param until When a further act takes over the feet. `null`, none does.
 */
export function sdkStand(
  person: string,
  location: IAutoMovieCompilerLocation,
  until: IAutoMovieInstantReference | null,
): IAutoMovieStagingGroup {
  const start = sdkFrames.moment("start");
  const bears = (sole: string) => ({
    a: sdkFrames.on("floor", "top"),
    b: sdkFrames.on(person, sole),
    hold: sdkFrames.kept(start),
  });
  return AutoMovieMotionContact.bear({
    id: `${person}Stands`,
    location,
    from: start,
    lasts: until,
    ends: [bears("leftSole"), bears("rightSole")],
    balanced: [person],
    pose: sdkFrames.UNSTATED,
  });
}
