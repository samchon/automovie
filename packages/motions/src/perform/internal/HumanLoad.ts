import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanLoad,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanForce } from "./HumanForce";

/*
 * Loads, a moving support and slips: the one owner of a carried mass leaning a
 * body, of a support's acceleration acting on its rider, and of a planted
 * foot's required friction.
 *
 * - **Load.** A mass `m` carried `d` ahead of the body's centre, along its
 *   facing, moves the combined centre `m d / (M + m)` ahead. The body leans
 *   back about its base as an inverted pendulum of its own mass `M` at its
 *   centre's height `h` until the moments balance, `M h sin θ = m d`, which
 *   puts the combined centre back over the base (static moment balance).
 * - **Moving support.** A support accelerating at `a` acts on its rider as the
 *   inertial force `-M a` at the centre of mass, a sustained force of the force
 *   input (`HumanForce.ISustained`). Held still, the force shifts the centre of
 *   pressure by `h a / g`; the rider tips over the base's edge when that shift
 *   passes the base's half-length along it, the static tipping bound.
 * - **Slip.** A planted foot holds while the friction it needs, the horizontal
 *   over the vertical ground reaction, stays within the surface's coefficient
 *   (Coulomb). The reactions of the bearing feet sum to `M (a + g)` with `a`
 *   the centre's acceleration, so the ratio is `|a_h| / (g + a_y)` whatever
 *   their share: the required coefficient of friction, as the research defines
 *   it after Redfern et al. 2001 (not yet read at the source).
 *
 * First pass: the lean is the whole body's about its base, not split between
 * the trunk and the ankles; the required friction ignores the swing leg's own
 * dynamics, as the definition does.
 */
export namespace HumanLoad {
  /*
   * The backward lean that balances a carried load, degrees about the base,
   * positive forward; null when the load's moment exceeds the body's own at a
   * right angle, which no lean balances.
   * Parameter props: The body's mass and centre height, and the load's mass and its
   * distance ahead of the centre.
   * Returns: Degrees, or null.
   */
  export function lean(
    props: IAutoMovieMotionHumanLoad.ILeanProps,
  ): number | null {
    const ratio: number =
      (props.load * props.ahead) / (props.mass * props.height);
    if (Math.abs(ratio) > 1) return null;
    return (-Math.asin(ratio) * 180) / Math.PI;
  }

  /*
   * The inertial force a support's acceleration puts on its rider, as a
   * sustained force at the centre of mass.
   * Parameter subject: The rider.
   * Parameter mass: The rider's mass, kilograms.
   * Parameter acceleration: The support's acceleration at a film second, world
   * m/s².
   * Parameter start: Film seconds, start.
   * Parameter end: Film seconds, end.
   * Returns: The force, `-M a`.
   */
  export function prepareInertial(
    subject: string,
    mass: number,
    acceleration: (t: number) => IAutoMovieVector3,
    start: number,
    end: number,
  ): IAutoMovieMotionHumanSustainedForce {
    return {
      kind: "sustained",
      subject,
      at: { type: "bone", bone: "hips", point: { x: 0, y: 0, z: 0 } },
      start: start,
      end: end,
      force: {
        type: "rule",
        read: (t: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.scale(acceleration(t), -mass),
      },
    };
  }

  /*
   * Whether a rider held still on a support accelerating horizontally tips over
   * the base's edge: the centre of pressure's shift `h |a| / g` past the base's
   * half-length along the acceleration.
   * Parameter acceleration: The support's horizontal acceleration, m/s².
   * Parameter height: The rider's centre-of-mass height, metres.
   * Parameter half: The base's half-length along the acceleration, metres.
   * Parameter gravity: Gravitational acceleration, m/s²; standard when absent.
   * Returns: Whether the rider must step, grab or fall.
   */
  export function tips(
    acceleration: number,
    height: number,
    half: number,
    gravity: number = AutoMovieEngineGravity.STANDARD,
  ): boolean {
    return (height * Math.abs(acceleration)) / gravity > half;
  }

  /*
   * The friction coefficient the bearing feet need, the horizontal over the
   * vertical ground reaction implied by the centre's acceleration.
   * Parameter acceleration: The centre of mass's acceleration, world m/s².
   * Parameter gravity: Gravitational acceleration, m/s²; standard when absent.
   * Returns: The required coefficient; infinite when the body is not pressed
   * onto the floor.
   */
  export function required(
    acceleration: IAutoMovieVector3,
    gravity: number = AutoMovieEngineGravity.STANDARD,
  ): number {
    const vertical: number = gravity + acceleration.y;
    if (vertical <= 0) return Number.POSITIVE_INFINITY;
    return Math.hypot(acceleration.x, acceleration.z) / vertical;
  }

  /*
   * The sum of the sustained forces on a person at a film second.
   * Parameter forces: The forces.
   * Parameter subject: The person.
   * Returns: The reader of world newtons.
   */
  export function prepareSustained(
    forces: readonly IAutoMovieMotionHumanForce[],
    subject: string,
  ): (t: number) => IAutoMovieVector3 {
    const values: ((t: number) => IAutoMovieVector3)[] = forces.flatMap(
      (
        f: IAutoMovieMotionHumanForce,
      ): ((t: number) => IAutoMovieVector3)[] =>
        f.subject === subject && f.kind === "sustained"
          ? [HumanForce.prepareAt(f)]
          : [],
    );
    return (t: number): IAutoMovieVector3 => {
      let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const value of values)
        sum = AutoMovieEngineVector3.add(sum, value(t));
      return sum;
    };
  }
}
