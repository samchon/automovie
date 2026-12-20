import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionMovementLeggedAct,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";

/** A halted horse's facial actions, following EquiFACS (Wathan et al. 2015). */
export namespace AutoMovieMotionEquineFace {
  /** Local directions for either or both ears. */
  export type IEars = Partial<Record<"leftEar" | "rightEar", IAutoMovieVector3>>;

  /** Hold the specified ears toward their targets. */
  export function ears(
    props: AutoMovieMotionLegged.IAct & { ears: IEars },
  ): IAutoMovieMotionMovementLeggedAct {
    return hold(props, { posture: "stand", directions: props.ears, stop: true });
  }

  /** Open through the stated angle. For chewing, oscillate from closed to open. */
  export function jaw(
    props: AutoMovieMotionLegged.IAct & { degrees: number } & (
      | { action: "chew"; perMinute: number }
      | { action: "open" | "yawn" }
    ),
  ): IAutoMovieMotionMovementLeggedAct {
    const angle: number = props.action === "chew" ? props.degrees / 2 : props.degrees;
    const key: IAutoMovieMotionMovementLeggedAct.IPose = {
      posture: "stand", turns: { jaw: [angle, 0, 0] }, stop: true,
    };
    if (props.action !== "chew") return hold(props, key);
    return AutoMovieMotionLegged.act(props, {
      type: "keyed",
      keys: [{ ...key, share: 0 }, { ...key, share: 1 }],
      shakes: [{
        window: "hold", links: ["jaw"], axis: "x",
        rate: props.perMinute / 60, amplitude: angle,
      }],
    });
  }

  /** Curl the upper lip or slacken the lower jaw. */
  export function lip(
    props: AutoMovieMotionLegged.IAct & Pick<IAutoMovieMotionEquine.ILip, "action"> & {
      degrees: number;
    },
  ): IAutoMovieMotionMovementLeggedAct {
    return hold(props, {
      posture: "stand",
      turns: props.action === "curl"
        ? { lip: [-props.degrees, 0, 0] }
        : { jaw: [props.degrees, 0, 0] },
      stop: true,
    });
  }

  /** Reach a world point with the muzzle. */
  export function muzzle(
    props: AutoMovieMotionLegged.IAct & { point: IAutoMovieVector3 },
  ): IAutoMovieMotionMovementLeggedAct {
    return hold(props, {
      posture: "stand",
      reaches: [{ effector: "muzzle", point: props.point, frame: "world" }],
      stop: true,
    });
  }

  /** Pin the ears and turn the neck and head toward the other horse. */
  export function threaten(
    props: IThreat,
  ): IAutoMovieMotionMovementLeggedAct {
    return hold(props, {
      posture: "stand", directions: props.pinned, turns: props.turns, stop: true,
    });
  }

  /** A threat timed from the other horse's response cue. */
  export function respond(
    props: Omit<IThreat, "start"> & { cue: number; latency: number },
  ): IAutoMovieMotionMovementLeggedAct {
    return threaten({ ...props, start: props.cue + props.latency });
  }

  export interface IThreat extends AutoMovieMotionLegged.IAct {
    turns: IAutoMovieMotionEquine.IThreat["turns"];
    pinned: Required<IEars>;
  }

  function hold(
    props: AutoMovieMotionLegged.IAct,
    key: IAutoMovieMotionMovementLeggedAct.IPose,
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }
}
