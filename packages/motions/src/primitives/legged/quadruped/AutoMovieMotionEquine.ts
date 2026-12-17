import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

import { EQUINE_CARRIAGES } from "../../../internal/equine-posture/EQUINE_CARRIAGES";
import { EQUINE_FOLDS } from "../../../internal/equine-posture/EQUINE_FOLDS";
import { declareEquineAct } from "../../../internal/equine-posture/declareEquineAct";
import { declareEquineFold } from "../../../internal/equine-posture/declareEquineFold";

/**
 * Acts of a halted horse, each from a square stand back to it.
 *
 * The acts are those of the equine posture and weight-bearing ethogram (Animals
 * 2021), the Przewalski's horse ethogram (BMC Zoology 2022), the equine movement
 * and expression review (PMC7931104) and trained liberty work. Their amplitudes
 * are authored.
 */
export namespace AutoMovieMotionEquine {
  /** Rear onto the planted hind hooves. */
  export function rear(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineAct(props, [
      { posture: "rear", share: 0 },
      { posture: "rear", share: 1 },
    ]);
  }

  /** Buck on the planted fore hooves, or crow-hop through several bucks. */
  export function buck(
    props: IAutoMovieMotionEquine.IBuck,
  ): IAutoMovieMotionMovementLeggedPose {
    const count: number = props.count ?? 1;
    return declareEquineAct(
      props,
      Array.from({ length: 2 * count - 1 }, (_, index: number) => ({
        posture: index % 2 === 0 ? ("buck" as const) : ("stand" as const),
        share: count === 1 ? 0.5 : index / (2 * count - 2),
      })),
    );
  }

  /** Kneel on both carpi over the planted hind hooves. */
  export function kneel(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineAct(props, [
      { posture: "kneel", share: 0, stop: true },
      { posture: "kneel", share: 1, stop: true },
    ]);
  }

  /** Lie down on the chest, roll onto a side when one is given, and rise. */
  export function lie(
    props: IAutoMovieMotionEquine.ILie,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineAct(
      props,
      props.side === undefined
        ? [
            { posture: "lie", share: 0, stop: true },
            { posture: "lie", share: 1, stop: true },
          ]
        : [
            { posture: "lie", share: 0, stop: true },
            {
              posture: props.side === "left" ? "lieLeft" : "lieRight",
              share: 0.5,
              stop: true,
            },
            { posture: "lie", share: 1, stop: true },
          ],
    );
  }

  /** Hold one hoof up for a handler. */
  export function lift(
    props: IAutoMovieMotionEquine.ILimbed,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineFold(
      props,
      props.limb,
      props.limb === "leftFore" || props.limb === "rightFore"
        ? EQUINE_FOLDS.fore
        : EQUINE_FOLDS.hind,
    );
  }

  /** Swing one hind hoof forward toward the belly at an insect. */
  export function cowKick(
    props: IAutoMovieMotionEquine.ISided,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineFold(props, `${props.side}Hind`, EQUINE_FOLDS.cowKick);
  }

  /**
   * Rest one hind limb on its toe while the other bears the hindquarters, as the
   * stay apparatus lets a standing horse do.
   */
  export function rest(
    props: IAutoMovieMotionEquine.ISided,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: [
        {
          effector: `${props.side}Hind`,
          point: { x: 0, y: 0, z: 0.05 },
          frame: "rest",
        },
      ],
      bears: { [`${props.side}Hind`]: 0 },
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Paw with one fore hoof: each stroke swings it 0.12 m ahead of its place and
   * scrapes it 0.08 m behind.
   */
  export function paw(
    props: IAutoMovieMotionEquine.IPaw,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineAct(
      props,
      Array.from({ length: 2 * props.strokes }, (_, index: number) => ({
        posture: "stand" as const,
        reaches: [
          {
            effector: `${props.side}Fore`,
            point: { x: 0, y: 0, z: index % 2 === 0 ? 0.12 : -0.08 },
            frame: "rest" as const,
          },
        ],
        bears: { [`${props.side}Fore`]: 0 },
        share: index / (2 * props.strokes - 1),
      })),
    );
  }

  /** Lift one hoof 0.12 m and strike it down where it stood. */
  export function stamp(
    props: IAutoMovieMotionEquine.ILimbed,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: [
        {
          effector: props.limb,
          point: { x: 0, y: 0.12, z: 0 },
          frame: "rest",
        },
      ],
      bears: { [props.limb]: 0 },
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Camp out: stand with both hind hooves 0.2 m behind their places and the tail
   * raised, as for urination.
   */
  export function campOut(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: ["leftHind", "rightHind"].map((effector: string) => ({
        effector,
        point: { x: 0, y: 0, z: -0.2 },
        frame: "rest",
      })),
      turns: { tail: [40, 0, 0] },
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Carry the neck and head in a doze, the flehmen or a yawn. */
  export function carry(
    props: IAutoMovieMotionEquine.ICarry,
  ): IAutoMovieMotionMovementLeggedPose {
    const [neck, head] = EQUINE_CARRIAGES[props.carriage];
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      turns: { neck: [neck, 0, 0], head: [head, 0, 0] },
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Raise the tail 40 degrees, clamp it 15 degrees down, or swish it 30 degrees
   * to each side once a second.
   */
  export function tail(
    props: IAutoMovieMotionEquine.ITail,
  ): IAutoMovieMotionMovementLeggedPose {
    if (props.carriage !== "swish") {
      const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
        posture: "stand",
        turns: { tail: [props.carriage === "raised" ? 40 : -15, 0, 0] },
        stop: true,
      };
      return declareEquineAct(props, [
        { ...key, share: 0 },
        { ...key, share: 1 },
      ]);
    }
    const halves: number = Math.max(1, Math.round(2 * props.hold));
    return declareEquineAct(
      props,
      Array.from({ length: halves + 1 }, (_, index: number) => ({
        posture: "stand" as const,
        turns: { tail: [0, 0, index % 2 === 0 ? 30 : -30] as const },
        share: index / halves,
      })),
    );
  }

  /**
   * Shake the whole body at 3 cycles a second, the neck 25 degrees each way and
   * the trunk 6, all four hooves planted.
   */
  export function shake(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    const window: Pick<
      IAutoMovieMotionLegged.IPoseShake,
      "start" | "end" | "rate"
    > = {
      start: props.start,
      end: props.start + props.entry + props.hold + props.exit,
      rate: 3,
    };
    return {
      ...declareEquineAct(props, []),
      shakes: [
        { ...window, links: ["neck"], amplitude: 25 },
        { ...window, links: ["trunk"], amplitude: 6 },
      ],
    };
  }
}
