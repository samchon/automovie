import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhasesTransport,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";

/** A gesture's preparation, stroke, hold and retraction on one clock. */
export namespace AutoMovieMotionHumanGesture {
  export interface IPalmsTogether {
    kind: "palmsTogether";
    /** Position and orientation of the joined palms. */
    site: IAutoMovieMotionFrameTarget;
    /** Seconds the palms remain together. */
    hold: number;
  }

  /** Accept a fully authored stroke or place a paired reach at the requested site. */
  export function prepareStroke(
    props: IPalmsTogether | IAutoMovieMotionHumanGesture.IStroke,
  ): IAutoMovieMotionHumanGesture.IStroke {
    if ("operations" in props) return props;
    const travel: IAutoMovieMotionHumanPhasesTransport = {
      type: "transport",
      reach: {
        type: "effector",
        limb: "leftArm",
        side: "left",
        target: props.site,
        effector: { type: "hand", side: "left", surface: "palm" },
      },
    };
    return {
      clock: {
        phases: [
          { name: "prepare", length: travel },
          { name: "strokeStart", length: 0, still: true },
          { name: "strokeEnd", length: props.hold, still: true, fixed: true },
          { name: "retract", length: travel },
        ],
      },
      operations: [AutoMovieMotionHumanReach.meet({
        contact: "palms", site: props.site,
        times: { contact: "strokeStart", release: "retract", back: "end" },
      })],
    };
  }
}
