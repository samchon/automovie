import type {
  IAutoMovieCoordinateReference,
  IAutoMovieStagingAdditionWave,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieStagingNumber,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { settled } from "../../../internal/statement/settled";
import type { IAutoMovieMotionCarrier } from "../../../primitives/act/IAutoMovieMotionCarrier";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";

/** Actions of a body in water. */
export namespace AutoMovieMotionAquatic {
  /** Treading water. */
  export interface ITreadWater extends IAutoMovieMotionStart {
    /** The swimmer. */
    readonly body: string;

    /**
     * Seconds of one cycle. For a person who holds the head above the water, {@link CYCLE}
     * gives it by the stature.
     */
    readonly period: IAutoMovieStagingNumber;

    /**
     * The limbs that move, such as two legs that kick in turn and two arms that scull.
     *
     * @minItems 1
     */
    readonly limbs: readonly [ITreadWater.ILimb, ...ITreadWater.ILimb[]];

    /**
     * Whole cycles.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly cycles: number;

    /**
     * Seconds over which the movement grows out of what the joints did before and fades at the
     * end. At most half of the whole act.
     *
     * @minimum 0
     */
    readonly ramp: number;

    /** The water. `null`, a statement of the author surrounds the swimmer with it. */
    readonly water: Omit<IAutoMovieStagingInfluenceFluid, "type" | "on"> | null;

    /**
     * Where a frame of the swimmer stays, such as the head above the surface. `null`, the
     * forces or further wishes decide it.
     */
    readonly stays: IAutoMovieMotionPlacing | null;
  }
  export namespace ITreadWater {
    /** A limb of the cycle. */
    export interface ILimb {
      /** Its id among the limbs, without a slash. */
      readonly id: string;

      /** Share of the cycle by which it is ahead. Two legs in turn stand at 0 and 0.5. */
      readonly phase: number;

      /**
       * Its joints.
       *
       * @minItems 1
       */
      readonly joints: readonly [IJoint, ...IJoint[]];
    }

    /** One coordinate of a limb and how it moves. */
    export interface IJoint extends Omit<
      IAutoMovieCoordinateReference,
      "body"
    > {
      /** Whether it grows in the direction in which the curve is stated, or against it. */
      readonly sign: 1 | -1;

      /** Its values over one cycle, such as one of {@link KICK} or {@link SCULL}. */
      readonly curve: ICurve;
    }
  }

  /** A coordinate over one cycle: a mean and the sines about it, degrees or metres. */
  export interface ICurve {
    /** The mean. */
    readonly mean: number;

    /** The sines, the first one with one swing in a cycle, the next with two. Empty, it holds the mean. */
    readonly sines: readonly IAutoMovieStagingAdditionWave.ISine[];
  }

  /**
   * Move limbs in a cycle that keeps a body up in deep water.
   *
   * Which curves the joints have is the choice of the author. Those of an eggbeater kick
   * with one scull of the hands to each are {@link KICK} and {@link SCULL}.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function treadWater(props: ITreadWater): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { body, period, limbs: [limb, ...others], cycles, ramp, water, stays },
    ) => {
      const from = at("begin");
      const limbs: readonly ITreadWater.ILimb[] = [limb, ...others];
      return {
        moments: [after("end", at("way/holds/end"), 0)],
        way: [
          AutoMovieMotionPosture.groove({ id: "holds", location, from, voices: [held(body, ramp, limb), ...others.map((
            other: ITreadWater.ILimb,
          ) => held(body, ramp, other))], period: { least: period, most: period }, count: cycles }),
          ...limbs.flatMap(({ id, phase, joints }: ITreadWater.ILimb) => joints.flatMap((
            { sign, curve: { sines }, ...of }: ITreadWater.IJoint,
            joint: number,
          ): readonly StatementDraft[] =>
            sines.length === 0 ? [] : [AutoMovieMotionPosture.layOver({
              id: `${id}-${joint}`, location, from, lasts: at("holds/end"), ramp, on: [{ type: "coordinate", coordinate: { ...of, body }, factor: sign }],
              law: { type: "wave", period, sines: sines.map((
                sine: IAutoMovieStagingAdditionWave.ISine,
                index: number,
              ) => ({ ...sine, phase: sine.phase + (index + 1) * phase })) },
            })])),
          ...(water === null ? [] : [AutoMovieMotionForce.immerse({ id: "water", location, from, lasts: at("holds/end"), fluid: { ...water, on: { bodies: [body] } } })]),
          ...(stays === null ? [] : [settled("stays", during(from, at("holds/end")), stays)]),
        ],
      };
    });
  }

  /** A body that goes through water. */
  export interface ISwim extends IAutoMovieMotionStart {
    /** The bodies in the water, such as the swimmer. */
    readonly bodies: readonly string[];

    /**
     * The strokes: a part for each limb, with its phase, its joints over the pass and the
     * positions through which it leads its end. The trunk that rolls and the head that turns to
     * breathe are parts too.
     */
    readonly strokes: Omit<AutoMovieMotionPassage.IRepeat, keyof IAutoMovieMotionStart>;

    /** The water. `null`, a statement of the author surrounds the bodies with it. */
    readonly water: Omit<IAutoMovieStagingInfluenceFluid, "type" | "on"> | null;

    /** The way of the swimmer. `null`, the strokes and the water give it. */
    readonly carrier: IAutoMovieMotionCarrier | null;
  }

  /**
   * Swim with strokes that come again.
   *
   * Crawl, backstroke, breaststroke, butterfly, a kick under water, a dog paddle and the strokes
   * of a fish or a turtle are other parts and phases. To float is
   * `AutoMovieMotionForce.immerse` with a pose. A dive is `AutoMovieMotionPassage.course` into
   * the water. Rowing is `AutoMovieMotionWorkout.workout` in a boat that `immerse` surrounds.
   *
   * @returns The act with the moments `begin` and `end`. A position `reach` of a part comes at
   *   the moments `way/strokes/way/reach0` and so on.
   */
  export function swim(props: ISwim): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ bodies, strokes, water, carrier }) => ({
      moments: [after("end", at("way/strokes/end"), 0)],
      way: [
        AutoMovieMotionPassage.repeat({
          ...strokes,
          id: "strokes",
          location,
          from: at("begin"),
        }),
        ...(water === null ? [] : [AutoMovieMotionForce.immerse({ id: "water", location, from: at("begin"), lasts: at("strokes/end"), fluid: { ...water, on: { bodies } } })]),
        ...(carrier === null ? [] : [{ ...carrier, type: "path", id: "carries", during: during(at("begin"), at("strokes/end")) } satisfies StatementDraft]),
      ],
    }));
  }

  /**
   * Measured cycle of a person who sculls upright with the chin at the water: its seconds are
   * this share of the square root of stature by free fall. As a `period` it is a number of
   * the type `pendulum` with `as: "time"`, the stature as its `length` and this `share`.
   *
   * Ten swimmers of 1.52 m took 0.52 s (Gomes et al. 2014, Tables 4 and 5,
   * https://www.scielo.br/j/motriz/a/rcF4g5vvqQYXK8qMZx8jZ4h/), so the share is 0.52 s over
   * the square root of 1.52 m by 9.81 m/s2. The kick below was measured at 0.51 s, on
   * players whose stature its summary does not state.
   *
   * A larger swimmer kicks slower. Weight grows with the third power of the length, and the
   * lift of a limb with the second power of the length and of the speed. So the speed grows
   * with the square root of the length, and the cycle does too. That is derived and was not
   * measured between statures.
   */
  export const CYCLE: number = 1.321;

  /** The joints of a leg that kicks. Each reads 0 with the body upright and the leg straight down. */
  export interface IKick {
    /** Thigh forward. */
    readonly hipFlexion: ICurve;

    /** Thigh away from the middle. */
    readonly hipAbduction: ICurve;

    /** Thigh turned outward. */
    readonly hipTwist: ICurve;

    /** Heel toward the seat. */
    readonly kneeFlexion: ICurve;

    /** Toes up. */
    readonly ankleFlexion: ICurve;

    /** Sole outward. */
    readonly ankleAbduction: ICurve;
  }

  /** The means of the joints of one limb, which its sines go about. */
  function held(
    body: string,
    ramp: number,
    { joints: [joint, ...others] }: ITreadWater.ILimb,
  ): AutoMovieMotionPosture.IGroove.IVoice {
    const mean = (
      { sign, curve, ...of }: ITreadWater.IJoint,
    ): IAutoMovieStagingValue => ({
      ...of,
      value: sign * curve.mean,
    });
    const values = [mean(joint), ...others.map(mean)] as const;
    return {
      phase: 0,
      body,
      ramp,
      pace: { type: "keyed" },
      keys: [
        { share: 0, values },
        { share: 1, values },
      ],
    };
  }

  /**
   * Measured eggbeater kick of people: twelve water polo players who held themselves high out
   * of the water, rested (Oliveira, "Technique and muscle activity of the water polo
   * eggbeater kick at different levels of fatigue", University of Edinburgh, Figures 5.1, 5.7
   * and 5.9, dominant side; https://era.ed.ac.uk/handle/1842/15782). Two sines about a mean
   * pass within 2 degrees of each curve, read every eighth of the cycle. It begins with the
   * knee straightest.
   */
  export const KICK: IKick = {
    hipFlexion: {
      mean: 46.9,
      sines: [
        { amplitude: 14.7, phase: -0.0334 },
        { amplitude: 1.6, phase: -0.3581 },
      ],
    },
    hipAbduction: { mean: 34, sines: [] },
    hipTwist: {
      mean: -20.3,
      sines: [
        { amplitude: 13.5, phase: -0.0064 },
        { amplitude: 9.8, phase: -0.191 },
      ],
    },
    kneeFlexion: {
      mean: 91.3,
      sines: [
        { amplitude: 49.5, phase: -0.2578 },
        { amplitude: 3, phase: -0.2244 },
      ],
    },
    ankleFlexion: {
      mean: -21.8,
      sines: [
        { amplitude: 22.9, phase: -0.4568 },
        { amplitude: 5.3, phase: -0.3756 },
      ],
    },
    ankleAbduction: {
      mean: 0.6,
      sines: [
        { amplitude: 13.4, phase: -0.4488 },
        { amplitude: 2.6, phase: -0.3374 },
      ],
    },
  };

  /**
   * The joints of an arm that sculls. Each reads 0 with the arm straight down and the palm to
   * the side.
   */
  export interface IScull {
    /** Upper arm away from the side. */
    readonly shoulderAbduction: ICurve;

    /** Upper arm turned outward. */
    readonly shoulderTwist: ICurve;

    /** Hand toward the shoulder. */
    readonly elbowFlexion: ICurve;

    /** Palm turned to the bottom. */
    readonly forearmTwist: ICurve;
  }

  /**
   * Scull of the swimmers of {@link CYCLE}: the elbow bends 65 degrees at the outer turn and
   * 103 at the inner one. The wrist's 0.21 m sideways and 0.16 m forward, on a forearm of
   * 0.146 of their stature, are a turn of the upper arm from 1 to 74 degrees outward. The
   * upper arms stay still, the forearms level and the palms toward the bottom (Homma and
   * Homma 2006, Rev Port Cien Desp 6, Supl. 2, 220-223). A forearm that points outward with
   * the elbow at 65 degrees is level when the arm stands 25 from the side. It begins with the
   * hands farthest out.
   */
  export const SCULL: IScull = {
    shoulderAbduction: { mean: 25, sines: [] },
    shoulderTwist: { mean: 37.3, sines: [{ amplitude: 36.5, phase: 0.25 }] },
    elbowFlexion: { mean: 84, sines: [{ amplitude: 19, phase: -0.25 }] },
    forearmTwist: { mean: 90, sines: [] },
  };
}
