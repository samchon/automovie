import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTravelCar,
  IAutoMovieResult,
} from "@automovie/interface";

import { CAR_ENTRY } from "../../internal/vehicle-transfers/CAR_ENTRY";
import { HUMAN_TRAVEL_CAR_CLEAR } from "../../internal/vehicle-transfers/HUMAN_TRAVEL_CAR_CLEAR";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Action templates that move a standing performer into a car seat. */
export namespace AutoMovieMotionHumanCar {
  /**
   * Get into a car seat through its open door, leg first.
   *
   * Enter standing beside the door, facing about the seat's way. The leg nearer
   * the car goes in (`leadIn`), the pelvis lands on the seat at the decisive
   * `seated`, and the trailing leg swings in at the end (`swung`). The hand away
   * from the door takes the seat's declared handhold, such as a driver's
   * steering rim, and the crown passes under the opening's top. The other hand
   * and both arms stay free for an overlay. A ride can follow from `swung`.
   *
   * @param context The standing performer, the seat and the door's opening.
   * @returns The prepared entry, decisive at `seated`, ending seated.
   * @see AutoMovieMotionHumanBase.carEntry
   * @mechanics delegated
   */
  export function getIn(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelCar.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { seat, through, hold }: IAutoMovieMotionHumanTravelCar.IParams =
      context.params;
    const { clock, operation } = AutoMovieMotionHumanBase.carEntry({
      seat,
      hold,
    });
    return CAR_ENTRY(context, {
      timing: clock,
      operands: [
        operation,
        {
          type: "keepClear",
          props: {
            regions: ["crown"],
            obstacle: through,
            gap: HUMAN_TRAVEL_CAR_CLEAR,
            start: "leadIn",
            end: "swung",
          },
        },
      ],
    });
  }
}
