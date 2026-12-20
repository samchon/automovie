import type { IAutoMovieMotionHumanTravelCar } from "@automovie/interface";

import { AutoMovieMotionHumanClearance } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Transfer a standing performer through an open door onto a car seat. */
export namespace AutoMovieMotionHumanCar {
  /** The seat, entry contacts, door opening and required head clearance in metres. */
  export interface IEntry extends AutoMovieMotionHumanBase.ICarEntry {
    through: IAutoMovieMotionHumanTravelCar.IParams["through"];
    gap: number;
  }

  /** Seat the pelvis before the trailing foot enters. Keep the crown clear throughout. */
  export function getIn(
    props: IEntry,
  ): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding"> {
    const { operation, clock } = AutoMovieMotionHumanBase.carEntry(props);
    return {
      name: "getIn",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "sided", name: "entry" },
        parts: [
          { type: "input", operation: "keepClear", name: "door", over: ["base"] },
        ],
        policy: { decisive: "seated" },
      },
      binding: {
        timing: clock,
        operands: {
          entry: operation,
          door: AutoMovieMotionHumanClearance.keep({
            regions: ["crown"],
            obstacle: props.through,
            gap: props.gap,
            start: "leadIn",
            end: "swung",
          }),
        },
      },
    };
  }
}
