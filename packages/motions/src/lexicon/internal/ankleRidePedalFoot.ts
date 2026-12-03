import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";

/*
 * A foot goal turned toes-down about its contact until its ankle is within the
 * leg's reach of the hip with the knee `knee` bent, no further than `ankling`:
 * a cyclist's ankle through the bottom of the stroke (`HumanMountRider.ankled`,
 * which supplies the rider's bounds).
 *
 * The turn is solved in closed form. Turning the foot by `t` about its across
 * axis `a` through the ball keeps the ball and swings the ankle, so with `d`
 * the hip-to-ball vector and `w` the ankle-to-ball vector the squared reach is
 * `|d - R(t) w|^2 = K - 2 (P cos t + Q sin t)` by Rodrigues' rotation formula,
 * where `P = d.w - (d.a)(a.w)`, `Q = d.(a x w)` and `K = |d|^2 + |w|^2 -
 * 2 (d.a)(a.w)`. The foot turns the way the reach first shortens (the sign of
 * `Q`), and the least turn that brings the ankle to the bent reach is
 * `phi - acos(E / M)`, with `M cos phi = P`, `M sin phi = |Q|` and
 * `E = (K - reach^2) / 2`.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter knee: The knee flexion the leg keeps, degrees.
 * Parameter ankling: The furthest the foot points down, degrees.
 * Returns: The reader of the goal, turned about the ball of the foot where the
 * leg would run short, the goal itself where it reaches, from the foot's goal
 * on its pedal, the hip joint (world metres) and the rotation a foot whose
 * goal leaves its turn free stands with: level, facing as the body does.
 */
export function prepareAnkleRidePedalFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  knee: number,
  ankling: number,
): (
  goal: IAutoMovieHumanLimbGoal,
  hip: IAutoMovieVector3,
  level: IAutoMovieQuaternion,
) => IAutoMovieHumanLimbGoal {
  const read: ReturnType<typeof ankleRidePedalFoot.prepareTurn> =
    ankleRidePedalFoot.prepareTurn(body, side, knee, ankling);
  return (
    goal: IAutoMovieHumanLimbGoal,
    hip: IAutoMovieVector3,
    level: IAutoMovieQuaternion,
  ): IAutoMovieHumanLimbGoal => {
    const turn: ankleRidePedalFoot.ITurn = read(goal, hip, level);
    return turn.placement.point === goal.point
      ? goal
      : { ...goal, ...turn.placement };
  };
}

export namespace ankleRidePedalFoot {
  /*
   * How a pedalling foot turns and where its ankle then lies.
   */
  export interface ITurn {
    /*
     * The turn about the ball, degrees, signed about the foot's across axis; 0
     * when the leg reaches the goal as it is.
     */
    degrees: number;

    /*
     * The ankle point, the foot's turn and its contact after the turn.
     */
    placement: Required<Pick<IAutoMovieHumanLimbGoal, Placement>>;

    /*
     * How far the turned ankle lies beyond the straight leg (thigh and shank,
     * hip to ankle), metres; 0 when the leg reaches it. Only a foot turned the
     * whole `ankling` can fall short.
     */
    shortfall: number;

    /*
     * The turned ankle's distance from the hip, metres.
     */
    distance: number;

    /*
     * The straight leg's length, hip to ankle, metres.
     */
    length: number;

    /*
     * The bent leg's reach the turn brings the ankle within, metres: the
     * straight leg with the knee kept `knee` bent.
     */
    reach: number;
  }

  /*
   * The turn `ankleRidePedalFoot` gives a foot goal, with the shortfall of the
   * straight leg it leaves (the reach test of a two-bone chain: the target lies
   * beyond the chain's length, as `IKTwoBoneJob` reports it unreached).
   * Parameter body: The body.
   * Parameter side: The foot.
   * Parameter knee: The knee flexion the leg keeps, degrees.
   * Parameter ankling: The furthest the foot points down, degrees.
   * Returns: The reader of the turn, the turned placement and the shortfall,
   * from the foot's goal on its pedal, the hip joint (world metres) and the
   * rotation of a foot whose goal leaves its turn free.
   */
  export function prepareTurn(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    knee: number,
    ankling: number,
  ): (
    goal: IAutoMovieHumanLimbGoal,
    hip: IAutoMovieVector3,
    level: IAutoMovieQuaternion,
  ) => ITurn {
    const length: number = body.measure.thigh + body.measure.shank;
    const reach: number = length * Math.cos((knee * Math.PI) / 360);
    const reach2: number = reach * reach;
    const most: number = (ankling * Math.PI) / 180;
    const footBall: IAutoMovieVector3 = prepareHumanFootOffset(
      body,
      side,
      "ball",
    )();
    return (
      goal: IAutoMovieHumanLimbGoal,
      hip: IAutoMovieVector3,
      level: IAutoMovieQuaternion,
    ): ITurn => {
    const rotation: IAutoMovieQuaternion = goal.rotation ?? level;

    // A foot on a pedal bears on its ball, whether or not its goal says what
    // it turns about.
    const contact: IAutoMovieVector3 = goal.contact ?? footBall;
    const w: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      contact,
    );
    const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(goal.point, w);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 }),
    );
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ball, hip);
    const aw: number = AutoMovieEngineVector3.dot(across, w);
    const da: number = AutoMovieEngineVector3.dot(d, across);
    const P: number = AutoMovieEngineVector3.dot(d, w) - da * aw;
    const Q: number = AutoMovieEngineVector3.dot(
      d,
      AutoMovieEngineVector3.cross(across, w),
    );
    const K: number =
      AutoMovieEngineVector3.dot(d, d) +
      AutoMovieEngineVector3.dot(w, w) -
      2 * da * aw;
    // The squared hip-to-ankle distance after a turn of `t` radians toward
    // the shortening side.
    const sign: number = Q > 0 ? 1 : -1;
    const q: number = Math.abs(Q);
    function squared(t: number): number {
      return K - 2 * (P * Math.cos(t) + q * Math.sin(t));
    }
    function result(degrees: number): ITurn {
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(across)(degrees),
        rotation,
      );
      const distance: number = Math.sqrt(
        Math.max(0, squared((Math.abs(degrees) * Math.PI) / 180)),
      );
      return {
        degrees,
        placement: {
          point: AutoMovieEngineVector3.subtract(
            ball,
            AutoMovieEngineQuaternion.rotateVector(turned, contact),
          ),
          rotation: turned,
          contact,
        },
        shortfall: Math.max(0, distance - length),
        distance,
        length,
        reach,
      };
    }
    if (squared(0) <= reach2) {
      const distance: number = Math.sqrt(Math.max(0, squared(0)));
      return {
        degrees: 0,
        placement: { point: goal.point, rotation, contact },
        shortfall: Math.max(0, distance - length),
        distance,
        length,
        reach,
      };
    }
    if (squared(most) > reach2) return result(sign * ankling);

    // The first turn whose ankle comes to the bent reach: the reach shortens
    // from no turn until `phi`, and the bent reach falls inside that stretch.
    const M: number = Math.hypot(P, q);
    const phi: number = Math.atan2(q, P);
    const E: number = (K - reach2) / 2;
    const t: number = phi - Math.acos(Math.min(1, Math.max(-1, E / M)));
    return result((sign * Math.min(most, Math.max(0, t)) * 180) / Math.PI);
    };
  }
}

/*
 * The alternatives of `Placement`'s site.
 */
type Placement = "point" | "rotation" | "contact";
