import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { materialGrip } from "../../../internal/play/materialGrip";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import type { AutoMovieMotionHumanTextile as Textile } from "../tasks/AutoMovieMotionHumanTextile";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Moving bedclothes by the points the hands pinch. */
export namespace AutoMovieMotionHumanClothInteraction {
  export interface IPullBlanket {
    /** The soft blanket. */
    blanket: string;
    /** The free and distinct particles of its top edge the hands take, and where. */
    grasp: Textile.Hands<Textile.IPinch>;
    /** Where each hand draws its particle to, such as below the chin. */
    to: Textile.Hands<IAutoMovieMotionFrameTarget>;
    /** Where the drawn edge is tucked down beside the body; left as drawn when absent. */
    tuck?: Textile.IStroke;
    /** A partner whose face is watched while covering them. */
    partner?: string;
    /** Seconds to take the edge, to draw it over and at its last place. */
    approach: number;
    pullSeconds: number;
    holdSeconds: number;
    /** Seconds from letting go back to the entered posture. */
    withdraw: number;
  }

  /** Take the blanket's edge in both hands, draw it over and let go. */
  export function pullBlanketOver(
    props: IPullBlanket,
  ): IAutoMovieMotionHumanPlay {
    const { blanket, grasp, to, tuck, partner } = props;
    const parts: IAutoMovieMotionHumanOperand<string>[] = SIDES.map((side) =>
      materialGrip({
        side,
        prop: blanket,
        particle: grasp[side].particle,
        release: "relax",
        back: "end",
        stages: [
          { time: "gripped", to: grasp[side].at },
          { time: "drawn", to: to[side] },
          ...(tuck === undefined ? [] : [{ time: "tucked", to: tuck.to[side] }]),
        ],
      }),
    );
    if (partner !== undefined)
      parts.push(AutoMovieMotionHumanLook.at({
        target: { type: "site", entity: partner, site: "face" },
        recruit: "head", start: "start", end: "end",
      }));
    return contactPlay.sequence("pullBlanketOver", { phases: [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "gripped", length: props.pullSeconds, fixed: true },
      ...(tuck === undefined ? [
        { name: "drawn", length: props.holdSeconds, fixed: true },
      ] : [
        { name: "drawn", length: tuck.seconds, fixed: true },
        { name: "tucked", length: props.holdSeconds, fixed: true },
      ]),
      { name: "relax", length: props.withdraw, fixed: true },
    ] }, parts, "drawn");
  }
}
