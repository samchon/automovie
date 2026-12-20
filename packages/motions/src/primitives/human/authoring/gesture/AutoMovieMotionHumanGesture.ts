import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesPaced,
  IAutoMovieMotionHumanPhasesTransport,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";

/** A gesture's preparation, stroke, hold and retraction on one clock. */
export namespace AutoMovieMotionHumanGesture {
  /** Explicit seconds or a steady pace over the compiler-measured reach. */
  export type ReachTiming = number | IAutoMovieMotionHumanPhasesPaced.IPace;

  export interface IPalmsTogether {
    kind: "palmsTogether";
    /** Position and orientation of the joined palms. */
    site: IAutoMovieMotionFrameTarget;
    /** Seconds the palms remain together. */
    hold: number;
    /** Seconds or steady pace to bring the palms together. Omit for compiler transport timing. */
    approach?: ReachTiming;
    /** Seconds or steady pace to retract the hands. Omit to match `approach`. */
    retract?: ReachTiming;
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
    const resolve = (authored: ReachTiming | undefined): IAutoMovieMotionHumanPhases.Length =>
      authored === undefined
        ? travel
        : typeof authored === "number"
          ? authored
          : { ...travel, pace: authored };
    const prepareLength: IAutoMovieMotionHumanPhases.Length = resolve(props.approach);
    const retractLength: IAutoMovieMotionHumanPhases.Length = props.retract === undefined
      ? prepareLength
      : resolve(props.retract);
    return {
      clock: {
        phases: [
          { name: "prepare", length: prepareLength },
          { name: "strokeStart", length: 0, still: true },
          { name: "strokeEnd", length: props.hold, still: true, fixed: true },
          { name: "retract", length: retractLength },
        ],
      },
      operations: [AutoMovieMotionHumanReach.meet({
        contact: "palms", site: props.site,
        times: { contact: "strokeStart", release: "retract", back: "end" },
      })],
    };
  }
}
