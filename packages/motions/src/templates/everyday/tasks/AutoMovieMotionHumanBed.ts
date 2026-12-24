import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { materialGrip } from "../../../internal/play/materialGrip";
import { faceShown } from "../../../internal/social-act/faceShown";
import { AutoMovieMotionHumanFloor } from "../../locomotion/floor/AutoMovieMotionHumanFloor";
import { AutoMovieMotionHumanSeatedTransitions } from "./AutoMovieMotionHumanSeatedTransitions";
import type { AutoMovieMotionHumanTextile } from "./AutoMovieMotionHumanTextile";

/** Getting out of bed. */
export namespace AutoMovieMotionHumanBed {
  /** Face and pause of each way of waking. */
  export const WAKE_MANNERS = {
    groggy: {
      pauseSeconds: 2.5,
      face: { eyeSquintLeft: 0.5, eyeSquintRight: 0.5, jawOpen: 0.3 },
    },
    normal: {
      pauseSeconds: 1,
      face: { eyeSquintLeft: 0.2, eyeSquintRight: 0.2 },
    },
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
    /** Take the blanket and draw it off to one side; left where it is when absent. */
    blanket?: {
      /** The soft textile. */
      prop: string;
      side: AutoMovieHumanSide;
      grasp: AutoMovieMotionHumanTextile.IPinch;
      to: IAutoMovieMotionFrameTarget;
      /** Seconds to the blanket, along the sweep and back from it. */
      reachSeconds: number;
      sweepSeconds: number;
      withdrawSeconds: number;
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
        {
          name: "approach",
          length: blanket.reachSeconds,
          fixed: true,
          event: false,
        },
        { name: "gripped", length: blanket.sweepSeconds, fixed: true },
        { name: "swept", length: blanket.withdrawSeconds, fixed: true },
      );
      parts.push(
        materialGrip({
          side: blanket.side,
          prop: blanket.prop,
          particle: blanket.grasp.particle,
          release: "swept",
          back: "pause",
          stages: [
            { time: "gripped", to: blanket.grasp.at },
            { time: "swept", to: blanket.to },
          ],
        }),
      );
    }
    phases.push({ name: "pause", length: props.pauseSeconds, fixed: true });
    parts.push(
      faceShown("waking", WAKE_MANNERS[manner].face, {
        onset: "start",
        hold: "pause",
        offset: "end",
        end: "end",
      }),
    );
    return [
      AutoMovieMotionHumanFloor.lieOnSurface({ ...props.rise, rise: true }),
      contactPlay.sequence("wakePause", { phases }, parts, "pause"),
      AutoMovieMotionHumanSeatedTransitions.rise(props.stand),
    ];
  }
}
