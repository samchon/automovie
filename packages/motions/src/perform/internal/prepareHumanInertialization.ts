import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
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
 * A limb the entered motion closes on a goal at the cut takes none, since its
 * goal was keyed from the entry state and a held contact stays exact.
 */
export function prepareHumanInertialization(
  props: prepareHumanInertialization.IProps,
): IAutoMovieMotionHumanPreparedJoint[] {
  const closed: readonly AutoMovieMotionHumanChannel[] = Array.from(props.motion.tracks.flatMap(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): AutoMovieMotionHumanChannel[] =>
        track.from > props.cut - props.start ||
        track.to <= props.cut - props.start
          ? []
          : track.type === "limb"
            ? [track.limb]
            : track.type === "posture"
              ? planted(track, props.cut - props.start)
              : [],
    )).filter(
(item: AutoMovieMotionHumanChannel, index: number, list: readonly AutoMovieMotionHumanChannel[]): boolean => list.indexOf(item) === index,
);
  return (
    Object.keys({
      ...props.left[0].joints,
      ...props.entered[0].joints,
    }) as AutoMovieHumanoidBone[]
  )
    .filter(
      (bone: AutoMovieHumanoidBone): boolean =>
        !closed.includes(motionHumanChannel(bone)),
    )
    .map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => ({
        type: "joint",
        from: props.cut,
        to: props.cut + props.blend,
        bone,
        blend: "add",
        angles: decay(props, bone),
      }),
    );
}

/*
 * The limbs a posture plants at a second, which its evaluation places last.
 */
function planted(
  track: IAutoMovieMotionHumanPreparedPosture,
  seconds: number,
): AutoMovieHumanLimb[] {
  const limbs: IAutoMovieMotionHumanPosture["limbs"] =
    track.read(seconds).posture.limbs;
  return HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      track.channels.includes(limb) && limbs[limb]?.planted === true,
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
