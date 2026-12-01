import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
 * The joint tracks that carry an entered motion on from the state its source
 * left: each joint's difference at the cut, in value and rate, decaying to zero
 * on a quintic, as data on film seconds.
 *
 * Port of Bollo (Inertialization: High-Performance Animation Transitions in
 * Gears of War, GDC 2018), the closed form the engine's `inertializeOffset`
 * evaluates, written as curve coefficients: over d seconds of decay,
 * x(t) = (d - t)^4 (b + c (d - t)), b = (5 x0 + v0 d) / d^4 and
 * c = -(4 x0 + v0 d) / d^5, expanded in powers of t.
 *
 * A limb that a limb track closes at the cut takes none, since its goal was
 * keyed from the entry state and a held contact stays exact. A posture's limb
 * takes its own, and the evaluator places a planted one again over it.
 */
export function prepareHumanInertialization(
  props: prepareHumanInertialization.IProps,
): IAutoMovieMotionHumanPreparedJoint[] {
  const second: number = props.cut - props.start;
  const closed: readonly AutoMovieMotionHumanChannel[] =
    props.motion.tracks.flatMap(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): AutoMovieMotionHumanChannel[] =>
        track.type === "limb" && track.from <= second && track.to > second
          ? [track.limb]
          : [],
    );
  return (
    Object.keys({
      ...props.left[0].joints,
      ...props.entered[0].joints,
    }) as AutoMovieHumanoidBone[]
  )
    .filter(
      (bone: AutoMovieHumanoidBone): boolean =>
        !props.carried.includes(bone) &&
        !closed.includes(motionHumanChannel(bone)),
    )
    .map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => ({
        type: "joint",
        from: props.cut,
        to: props.cut + props.blend,
        bone,
        blend: "add",
        transition: true,
        angles: decay(props, bone),
      }),
    );
}

export namespace prepareHumanInertialization {
  /* What the decay is prepared from. */
  export interface IProps {
    /* The entered motion, on its own seconds. */
    motion: IAutoMovieMotionHumanPrepared;

    /* The film second of its time zero. */
    start: number;

    /* The film second of the cut. */
    cut: number;

    /* The decay's seconds. */
    blend: number;

    /* The source's postures at the cut and `step` before it. */
    left: readonly [IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPosture];

    /* The entered motion's postures at the cut and `step` after it. */
    entered: readonly [
      IAutoMovieMotionHumanPosture,
      IAutoMovieMotionHumanPosture,
    ];

    /* The bones a held prop's carry writes, which take no difference. */
    carried: readonly AutoMovieHumanoidBone[];

    /* Seconds between the two postures of each side. */
    step: number;
  }
}

/*
 * One joint's decaying difference.
 */
function decay(
  props: prepareHumanInertialization.IProps,
  bone: AutoMovieHumanoidBone,
): IAutoMovieMotionHumanPreparedCurve {
  const d: number = props.blend;
  function angle(posture: IAutoMovieMotionHumanPosture, axis: number): number {
    return posture.joints[bone]?.[axis] ?? 0;
  }
  return {
    times: [props.cut, props.cut + d],
    width: 3,
    degree: 5,
    coefficients: [0, 1, 2].flatMap((axis: number): number[] => {
      const x0: number =
        angle(props.left[0], axis) - angle(props.entered[0], axis);
      const v0: number =
        (angle(props.left[0], axis) -
          angle(props.left[1], axis) -
          (angle(props.entered[1], axis) - angle(props.entered[0], axis))) /
        props.step;
      const b: number = (5 * x0 + v0 * d) / d ** 4;
      const c: number = -(4 * x0 + v0 * d) / d ** 5;
      return [
        b * d ** 4 + c * d ** 5,
        -(4 * b * d ** 3 + 5 * c * d ** 4),
        6 * b * d ** 2 + 10 * c * d ** 3,
        -(4 * b * d + 10 * c * d ** 2),
        b + 5 * c * d,
        -c,
      ];
    }),
  };
}
