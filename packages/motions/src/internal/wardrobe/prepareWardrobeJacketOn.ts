import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanWardrobe } from "../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IWardrobeJacketSeat } from "./IWardrobeJacketSeat";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import type { WardrobeJacketOnInstant } from "./WardrobeJacketOnInstant";
import type { WardrobeJacketOnPhase } from "./WardrobeJacketOnPhase";
import { admitWardrobeJacketSeat } from "./admitWardrobeJacketSeat";
import { prepareWardrobeJacketSeating } from "./prepareWardrobeJacketSeating";
import { METADATA } from "./wardrobe/METADATA";

/** Place the held socket on the wearer's collar and return the free hand. */
export function prepareWardrobeJacketOn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IJacketOn>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const admitted: ReturnType<typeof admitWardrobeJacketSeat> = admitWardrobeJacketSeat(
    context,
    context.params,
  );
  if (!admitted.success) return admitted;
  const seat: IWardrobeJacketSeat = admitted.value;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<WardrobeJacketOnInstant>, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanPhases.sequenceResult<WardrobeJacketOnPhase, "relax">(
      context,
      {
        phases: [
          {
            name: "approach",
            length: { type: "transport", reach: seat.reach },
            event: false,
          },
          {
            name: "jacketWorn",
            length: { type: "transport", reach: seat.reach },
          },
        ],
        names: { end: "relax" },
      },
    );
  if (!timing.success) return withContactWarnings(timing, admitted);
  const phases: IAutoMovieMotionHumanPhases<WardrobeJacketOnInstant> = timing.value;
  const place: IAutoMovieMotionHumanPartCustodyPlace<WardrobeJacketOnInstant> = {
    type: "custodyPlace",
    get props(): IAutoMovieMotionHumanPartCustodyPlace<WardrobeJacketOnInstant>["props"] {
      return seat.props<WardrobeJacketOnInstant>("start", "jacketWorn", "end");
    },
  };
  const prepared: ReturnType<typeof prepareWardrobeJacketSeating> = prepareWardrobeJacketSeating(
    context,
    {
      clocks: [phases],
      operands: [place],
      accepts: METADATA.accepts,
      interrupts: WARDROBE_RECOVERY_CUTS,
    },
  );
  return withContactWarnings(prepared, admitted, timing);
}
