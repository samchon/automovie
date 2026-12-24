import type {
  IAutoMovieCoordinateReference,
  IAutoMovieNumberLength,
  IAutoMovieNumberPendulum,
  IAutoMovieStagingAdditionWave,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInfluenceFluid,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { settled } from "../../../internal/statement/settled";
import { stated } from "../../../internal/statement/stated";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";

/** Actions of a body in water. */
export namespace AutoMovieMotionAquatic {
  /** Treading water. */
  export interface ITreadWater extends IAutoMovieMotionStart {
    /** The swimmer. */
    readonly body: string;

    /** The stature of the swimmer, from the soles to the crown at rest. The cycle follows it. */
    readonly stature: IAutoMovieNumberLength;

    /** The legs that kick, each at its share of the cycle. Two in turn stand at 0 and 0.5. */
    readonly legs: readonly ITreadWater.ILeg[];

    /** The arms that scull. */
    readonly arms: readonly ITreadWater.IArm[];

    /**
     * Whole cycles.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly cycles: number;

    /**
     * Seconds over which the kick grows out of what the joints did before and fades at the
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
    /**
     * One coordinate of a limb. It reads 0 with the body upright, the limb straight down and
     * the palm to the side.
     */
    export interface IJoint extends Omit<IAutoMovieCoordinateReference, "body"> {
      /** Whether it grows in the named direction, or against it. */
      readonly sign: 1 | -1;
    }

    /** A limb of the cycle. */
    export interface ILimb {
      /** Its id among the limbs, without a slash. */
      readonly id: string;

      /** Share of the cycle by which it is ahead. */
      readonly phase: number;
    }

    /** A leg. */
    export interface ILeg extends ILimb {
      /** Thigh forward. */
      readonly hipFlexion: IJoint;

      /** Thigh away from the middle. */
      readonly hipAbduction: IJoint;

      /** Thigh turned outward. */
      readonly hipTwist: IJoint;

      /** Heel toward the seat. */
      readonly kneeFlexion: IJoint;

      /** Toes up. */
      readonly ankleFlexion: IJoint;

      /** Sole outward. */
      readonly ankleAbduction: IJoint;
    }

    /** An arm. */
    export interface IArm extends ILimb {
      /** Upper arm away from the side. */
      readonly shoulderAbduction: IJoint;

      /** Upper arm turned outward. */
      readonly shoulderTwist: IJoint;

      /** Hand toward the shoulder. */
      readonly elbowFlexion: IJoint;

      /** Palm turned to the bottom. */
      readonly forearmTwist: IJoint;
    }
  }

  /**
   * Keep upright in deep water by an eggbeater kick, with one scull of the hands to each.
   *
   * A larger swimmer kicks slower. Weight grows with the third power of the length, and
   * the lift of a limb with the second power of the length and of the speed. So the speed
   * grows with the square root of the length, and the cycle does too.
   *
   * @returns The act with the moments `begin` and `end`.
   */
  export function treadWater(props: ITreadWater): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, stature, legs, arms, cycles, ramp, water, stays }) => {
      const from = at("begin");
      const period: IAutoMovieNumberPendulum = { type: "pendulum", as: "time", length: stature, share: CYCLE };
      const limbs: readonly IMoving[] = [
        ...legs.map((leg: ITreadWater.ILeg): IMoving => moving(leg, KICK)),
        ...arms.map((arm: ITreadWater.IArm): IMoving => moving(arm, SCULL)),
      ];
      const voices: readonly AutoMovieMotionPosture.IGroove.IVoice[] = limbs.flatMap(({ joints }: IMoving) => {
        const [first, ...others] = joints.map(({ joint: { sign, ...of }, curve }): IAutoMovieStagingValue => ({ ...of, value: sign * curve.mean }));
        if (first === undefined) return [];
        const values = [first, ...others] as const;
        return [{ phase: 0, body, ramp, pace: { type: "keyed" as const }, keys: [{ share: 0, values }, { share: 1, values }] as const }];
      });
      const [voice, ...further] = voices;
      return {
        moments: [voice === undefined ? after("end", from, 0) : after("end", at("way/holds/end"), 0)],
        way: voice === undefined ? [] : [
          AutoMovieMotionPosture.groove({ id: "holds", location, from, voices: [voice, ...further], period: { least: period, most: period }, count: cycles }),
          ...limbs.flatMap(({ id, phase, joints }: IMoving) => joints.flatMap(({ name, joint: { sign, ...of }, curve }): readonly StatementDraft[] =>
            curve.sines.length === 0 ? [] : [AutoMovieMotionPosture.layOver({
              id: `${id}-${name}`, location, from, lasts: at("holds/end"), ramp, on: [{ type: "coordinate", coordinate: { ...of, body }, factor: sign }],
              law: { type: "wave", period, sines: curve.sines.map((sine, index: number) => ({ ...sine, phase: sine.phase + (index + 1) * phase })) },
            })])),
          ...(water === null ? [] : [AutoMovieMotionForce.immerse({ id: "water", location, from, lasts: at("holds/end"), fluid: { ...water, on: { bodies: [body] } } })]),
          ...(stays === null ? [] : [stated({ ...settled("stays", from, stays), when: during(from, at("holds/end")) })]),
        ],
      };
    });
  }
}

/** A coordinate over one cycle: a mean and the sines about it, degrees. */
interface ICurve {
  readonly mean: number;
  readonly sines: readonly IAutoMovieStagingAdditionWave.ISine[];
}

/** A limb with the curve of each of its coordinates. */
interface IMoving extends AutoMovieMotionAquatic.ITreadWater.ILimb {
  readonly joints: readonly { readonly name: string; readonly joint: AutoMovieMotionAquatic.ITreadWater.IJoint; readonly curve: ICurve }[];
}

/**
 * Seconds of a cycle over the square root of stature by free fall.
 *
 * Ten swimmers of 1.52 m sculled upright at chin level in a cycle of 0.52 s (Gomes et al.
 * 2014, Tables 4 and 5, https://www.scielo.br/j/motriz/a/rcF4g5vvqQYXK8qMZx8jZ4h/), so
 * the factor is 0.52 s over the square root of 1.52 m by 9.81 m/s2. The kick below was
 * measured at 0.51 s, on players whose stature its summary does not state. That the
 * square root holds between statures is derived and was not measured.
 */
const CYCLE: number = 1.321;

/**
 * The eggbeater kick: twelve water polo players who held themselves high out of the
 * water, rested (Oliveira, "Technique and muscle activity of the water polo eggbeater
 * kick at different levels of fatigue", University of Edinburgh, Figures 5.1, 5.7 and
 * 5.9, dominant side; https://era.ed.ac.uk/handle/1842/15782). Two sines about a mean
 * pass within 2 degrees of each curve, read every eighth of the cycle. It begins with the
 * knee straightest.
 */
const KICK: Readonly<Record<Exclude<keyof AutoMovieMotionAquatic.ITreadWater.ILeg, keyof AutoMovieMotionAquatic.ITreadWater.ILimb>, ICurve>> = {
  hipFlexion: { mean: 46.9, sines: [{ amplitude: 14.7, phase: -0.0334 }, { amplitude: 1.6, phase: -0.3581 }] },
  hipAbduction: { mean: 34, sines: [] },
  hipTwist: { mean: -20.3, sines: [{ amplitude: 13.5, phase: -0.0064 }, { amplitude: 9.8, phase: -0.191 }] },
  kneeFlexion: { mean: 91.3, sines: [{ amplitude: 49.5, phase: -0.2578 }, { amplitude: 3, phase: -0.2244 }] },
  ankleFlexion: { mean: -21.8, sines: [{ amplitude: 22.9, phase: -0.4568 }, { amplitude: 5.3, phase: -0.3756 }] },
  ankleAbduction: { mean: 0.6, sines: [{ amplitude: 13.4, phase: -0.4488 }, { amplitude: 2.6, phase: -0.3374 }] },
};

/**
 * The scull of the swimmers of {@link CYCLE}: the elbow bends 65 degrees at the outer
 * turn and 103 at the inner one. The wrist's 0.21 m sideways and 0.16 m forward, on a
 * forearm of 0.146 of their stature, are a turn of the upper arm from 1 to 74 degrees
 * outward. The upper arms stay still, the forearms level and the palms toward the bottom
 * (Homma and Homma 2006, Rev Port Cien Desp 6, Supl. 2, 220-223). A forearm that points
 * outward with the elbow at 65 degrees is level when the arm stands 25 from the side. It
 * begins with the hands farthest out.
 */
const SCULL: Readonly<Record<Exclude<keyof AutoMovieMotionAquatic.ITreadWater.IArm, keyof AutoMovieMotionAquatic.ITreadWater.ILimb>, ICurve>> = {
  shoulderAbduction: { mean: 25, sines: [] },
  shoulderTwist: { mean: 37.3, sines: [{ amplitude: 36.5, phase: 0.25 }] },
  elbowFlexion: { mean: 84, sines: [{ amplitude: 19, phase: -0.25 }] },
  forearmTwist: { mean: 90, sines: [] },
};

function moving<Name extends string>(
  limb: AutoMovieMotionAquatic.ITreadWater.ILimb & Readonly<Record<Name, AutoMovieMotionAquatic.ITreadWater.IJoint>>,
  curves: Readonly<Record<Name, ICurve>>,
): IMoving {
  return {
    id: limb.id, phase: limb.phase,
    joints: (Object.keys(curves) as Name[]).map((name: Name) => ({ name, joint: limb[name], curve: curves[name] })),
  };
}
