import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLeggedAttention,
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
    return hold(props, {
      posture: "stand",
      directions: props.ears,
      stop: true,
    });
  }

  /** Open through the stated angle. For chewing, oscillate from closed to open. */
  export function jaw(
    props: AutoMovieMotionLegged.IAct & { degrees: number } & (
      | { action: "chew"; perMinute: number }
      | { action: "open" | "yawn" }
    ),
  ): IAutoMovieMotionMovementLeggedAct {
    const angle: number = props.action === "chew"
      ? props.degrees / 2
      : props.degrees;
    const key: IAutoMovieMotionMovementLeggedAct.IPose = {
      posture: "stand",
      turns: { jaw: [angle, 0, 0] },
      stop: true,
    };
    if (props.action !== "chew") return hold(props, key);
    return AutoMovieMotionLegged.act(props, {
      type: "keyed",
      keys: [
        { ...key, share: 0 },
        { ...key, share: 1 },
      ],
      shakes: [
        {
          window: "hold",
          links: ["jaw"],
          axis: "x",
          rate: props.perMinute / 60,
          amplitude: angle,
        },
      ],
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

  /**
   * Bring the muzzle to a place in the world or to a site of another entity,
   * such as a handler's palm, which it follows while it moves.
   */
  export function muzzle(
    props: AutoMovieMotionLegged.IAct & Pick<IAutoMovieMotionEquine.IMuzzle, "point">,
  ): IAutoMovieMotionMovementLeggedAct {
    return hold(props, {
      posture: "stand",
      reaches: [{ effector: "muzzle", point: props.point, frame: "world" }],
      stop: true,
    });
  }

  /**
   * Pin the ears and turn the neck and head on the other animal, following it
   * while it moves.
   *
   * @todo Waits for an aim shared over a chain that hands on what one joint's
   *   range cannot take. A horse's head does not turn sideways on its neck, so
   *   today it faces only half way round; then the neck takes the rest.
   */
  export function threaten(
    props: IThreat,
  ): IAutoMovieMotionMovementLeggedAct {
    const { watch, pinned, turns, ...act } = props;
    return hold(
      { ...act, attention: [{ ...watch, links: ["neck", "head"] }] },
      {
        posture: "stand",
        directions: pinned,
        ...(turns === undefined ? {} : { turns }),
        stop: true,
      },
    );
  }

  /** A threat to one other animal. */
  export interface IThreat extends Omit<
    AutoMovieMotionLegged.IAct,
    "attention"
  > {
    /** The animal threatened, as a target, and the window and pace of the turn on it. */
    watch: Omit<IAutoMovieMotionLeggedAttention, "links">;

    /** Where each ear points in the head's frame, flat back along the neck. */
    pinned: Required<IEars>;

    /**
     * A carriage of the neck and head the aim starts from, such as a neck
     * lowered in the threat; their rest when absent.
     */
    turns?: IAutoMovieMotionEquine.IThreat["turns"];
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
