import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanHandling } from "../../../handling/AutoMovieMotionHumanHandling";
import { byNock } from "./byNock";

/**
 * Set the arrow's nock on the bow's string: the arrow's own `nock` socket is
 * the one laid on the receiver when the composition names no other, so the
 * placement holds that socket on the string (a contact task) where the wrist
 * cannot keep the whole attitude.
 */
export function humanArcheryNockArrow(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["archery"]["nockArrow"]
  >,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanHandling.putDown({
    ...context,
    params: byNock(context.params),
  });
}
