import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import type { IWardrobeJacketSeat } from "./IWardrobeJacketSeat";
import { admitWardrobeJacketSeat } from "./admitWardrobeJacketSeat";

/** Bind the jacket socket to the same collar frame the sleeve command reads. */
export function prepareWardrobeJacketSeat(
  context: IAutoMovieMotionHumanActionContext,
  props: AutoMovieMotionHumanWardrobe.IJacketOn,
): IAutoMovieResult<AutoMovieMotionHumanWardrobe.IPreparedJacketSeat, IAutoMovieMotionError, null> {
  const admitted: ReturnType<typeof admitWardrobeJacketSeat> = admitWardrobeJacketSeat(
    context,
    props,
  );
  if (!admitted.success) return admitted;
  const seat: IWardrobeJacketSeat = admitted.value;
  return { ...admitted, value: {
    reach: seat.reach,
    place<Instant extends string>(
      phases: IAutoMovieMotionHumanPhases<Instant>,
      start: Instant,
      worn: Instant,
      end: Instant,
    ): ReturnType<typeof AutoMovieMotionHumanCustody.place<Instant>> {
      return AutoMovieMotionHumanCustody.place(context, {
        phases,
        ...seat.props(start, worn, end),
      });
    },
  } };
}
