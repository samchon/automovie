import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { handGoal } from "../../../internal/social-act/handGoal";
import { contactPlay } from "../../../internal/play/contactPlay";

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Moving bedclothes by their named edge places. */
export namespace AutoMovieMotionHumanClothInteraction {
  export interface IPullBlanket {
    /** Whose body the blanket goes over. */
    mode: "selfInBed" | "coverPartner";
    /** The blanket's subject and its two top edge sites. */
    blanket: string;
    edges: Record<AutoMovieHumanSide, string>;
    /** Where each hand takes its edge to, such as below the chin. */
    to: Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>;
    /** The partner's head watched while covering. */
    partner?: string;
    approach: number;
    pullSeconds: number;
    withdraw: number;
    /** Press the edge sites down beside the body after the pull. */
    tuckCorners?: {
      seconds: number;
      at: Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>;
    };
  }

  /** Take the blanket's edge in both hands and draw it over. */
  export function pullBlanketOver(props: IPullBlanket): IAutoMovieMotionHumanPlay {
    const { blanket, edges, to, tuckCorners, partner } = props;
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "approach", length: props.approach, fixed: true, event: false },
      { name: "gripped", length: props.approach, fixed: true },
      { name: "drawn", length: props.pullSeconds, fixed: true },
    ];
    if (tuckCorners !== undefined)
      phases.push({ name: "tucked", length: tuckCorners.seconds, fixed: true });
    phases.push({ name: "relax", length: props.withdraw, fixed: true });
    const after = tuckCorners === undefined ? "relax" : "tucked";
    const parts: IAutoMovieMotionHumanOperand<string>[] = [];
    for (const side of SIDES) {
      parts.push(
        handGoal({
          side, surface: "grip", align: "contact", touch: true,
          target: { type: "site", entity: blanket, site: edges[side] },
          start: "gripped", end: "drawn",
        }),
        handGoal({
          side, surface: "grip", align: "frame", target: to[side],
          start: "drawn", end: after,
        }),
      );
      if (tuckCorners !== undefined)
        parts.push(handGoal({
          side, surface: "palm", align: "contact", touch: true, target: tuckCorners.at[side],
          start: "tucked", end: "relax",
        }));
    }
    if (partner !== undefined)
      parts.push({ type: "lookAt", props: {
        target: { type: "site", entity: partner, site: "face" },
        recruit: "head", start: "start", end: "end",
      } });
    return contactPlay.sequence("pullBlanketOver", { phases }, parts, "drawn");
  }
}
