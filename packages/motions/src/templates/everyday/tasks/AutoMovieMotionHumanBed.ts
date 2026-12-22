import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { faceShown } from "../../../internal/social-act/faceShown";
import { handGoal } from "../../../internal/social-act/handGoal";
import { contactPlay } from "../../../internal/play/contactPlay";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanSeatedTransitions } from "./AutoMovieMotionHumanSeatedTransitions";

/** Getting out of bed. */
export namespace AutoMovieMotionHumanBed {
  /** Face and pause of each way of waking. */
  export const WAKE_MANNERS = {
    groggy: {
      pauseSeconds: 2.5,
      face: { eyeSquintLeft: 0.5, eyeSquintRight: 0.5, jawOpen: 0.3 },
    },
    normal: { pauseSeconds: 1, face: { eyeSquintLeft: 0.2, eyeSquintRight: 0.2 } },
    startled: {
      pauseSeconds: 0.3,
      face: { eyeWideLeft: 0.7, eyeWideRight: 0.7, browInnerUp: 0.5 },
    },
  } as const;

  export interface IWake {
    manner: keyof typeof WAKE_MANNERS;
    /** Seconds sat on the edge before standing. */
    pauseSeconds: number;
    /** The lying to edge-sitting transfer; `rise` is fixed. */
    rise: Omit<Parameters<typeof AutoMovieMotionHumanFloor.lieOnSurface>[0], "rise">;
    /** Where the blanket's near corner is swept to, and the side's hand. */
    blanket?: {
      edge: IAutoMovieMotionFrameTarget;
      to: IAutoMovieMotionFrameTarget;
      side: AutoMovieHumanSide;
      sweepSeconds: number;
    };
    /** The rise from the edge to standing. */
    stand: Parameters<typeof AutoMovieMotionHumanSeatedTransitions.rise>[0];
  }

  /**
   * Come up onto the bed's edge, sweep the blanket, pause and stand: three plays
   * for one performer's chain, in order. The exit side is the edge sat on.
   */
  export function wakeAndRise(
    props: IWake,
  ): readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay] {
    const { manner, blanket } = props;
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [];
    const parts: IAutoMovieMotionHumanOperand<string>[] = [];
    if (blanket !== undefined) {
      phases.push(
        { name: "gripped", length: blanket.sweepSeconds, fixed: true },
        { name: "swept", length: blanket.sweepSeconds, fixed: true },
      );
      parts.push(
        handGoal({
          side: blanket.side, surface: "grip", align: "contact", touch: true,
          target: blanket.edge, start: "gripped", end: "swept",
        }),
        handGoal({
          side: blanket.side, surface: "grip", align: "frame",
          target: blanket.to, start: "swept", end: "pause",
        }),
      );
    }
    phases.push({ name: "pause", length: props.pauseSeconds, fixed: true });
    parts.push(faceShown("waking", WAKE_MANNERS[manner].face, {
      onset: "start", hold: "pause", offset: "end", end: "end",
    }));
    return [
      AutoMovieMotionHumanFloor.lieOnSurface({ ...props.rise, rise: true }),
      contactPlay.sequence("wakePause", { phases }, parts, "pause"),
      AutoMovieMotionHumanSeatedTransitions.rise(props.stand),
    ];
  }
}
