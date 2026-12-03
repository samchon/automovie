import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmJacobian,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_DIMENSIONS } from "./HUMAN_ARM_DIMENSIONS";
import { prepareEncodeHumanArm } from "./prepareEncodeHumanArm";
import { prepareHumanArmFrame } from "./prepareHumanArmFrame";
import { prepareHumanArmSetup } from "./prepareHumanArmSetup";
import { prepareHumanJacobianTwist } from "./prepareHumanJacobianTwist";
import { prepareReadHumanJacobian } from "./prepareReadHumanJacobian";
import { prepareResolveHumanArmChain } from "./prepareResolveHumanArmChain";
import { prepareSolveHumanArmShoulder } from "./prepareSolveHumanArmShoulder";

/*
 * The analytic Jacobian of the arm planner's coordinates: for each free
 * coordinate, the twist of the upper arm, the forearm and the hand, so a point
 * riding a segment moves at `v_origin + ω × (p − origin)`.
 *
 * The elbow's and the wrist's coordinates are their joints' clinical angles,
 * whose motions are the rig's own joint axes (`HumanJacobian.of`) read on the
 * planner's placed chain; an angle past the skeleton's range, which forward
 * kinematics clamps (`readHumanArmJointRotation`), moves nothing, so its column
 * is zero. The shoulder's three are the swing-twist chart's
 * (`solveHumanArmShoulder`), whose turn per coordinate is the chart's own
 * derivative: the world rotation of the upper arm read at the coordinate a hair
 * either side, the shoulder's point fixed, the forearm and the hand carried
 * with it.
 */
export namespace HumanArmJacobian {
  /*
   * Each free coordinate's column at an arm placed in a frame.
   * Parameter setup: The arm.
   * Parameter free: The free coordinates, in order.
   * Returns: The preparation, at the frame, of the reader of one column per free
   * coordinate, at the coordinates and the arm's actual chain placed at them
   * (`resolveHumanArmChain`, also included in placed).
   */
  export function prepareColumns(
    setup: IAutoMovieMotionHumanArmGeometry.ISetup,
    free: readonly number[],
  ): (
    at: IAutoMovieMotionHumanArmGeometry.IFrame,
  ) => (
    c: readonly number[],
    placed: IAutoMovieMotionHumanArmJacobian.IChain,
  ) => IAutoMovieMotionHumanArmJacobian.IColumn[] {
    const {
      upper,
      lower,
      hand,
    }: IAutoMovieMotionHumanArmGeometry.ISetup["bones"] = setup.bones;
    const upperIndex: number = AutoMovieEngineBoneIndex[upper];
    const lowerIndex: number = AutoMovieEngineBoneIndex[lower];
    const handIndex: number = AutoMovieEngineBoneIndex[hand];
    const variables: readonly IAutoMovieMotionHumanJacobian.IVariable[] =
      jointVariables(lower, hand);
    const shoulder: ReturnType<typeof prepareSolveHumanArmShoulder> =
      prepareSolveHumanArmShoulder(setup);
    const jacobian: ReturnType<typeof prepareReadHumanJacobian> =
      prepareReadHumanJacobian(setup.body, variables, setup.clamp);
    // Each angle coordinate's twist of the three segments, as the rig's joint
    // axes move them (`HumanJacobian.of`).
    const twists: readonly {
      upper: ReturnType<typeof prepareHumanJacobianTwist>;
      lower: ReturnType<typeof prepareHumanJacobianTwist>;
      hand: ReturnType<typeof prepareHumanJacobianTwist>;
    }[] = jacobian.moves.map(
      (moves: IAutoMovieMotionHumanJacobian.IMotion["moves"]) => ({
        upper: prepareHumanJacobianTwist(moves, upper),
        lower: prepareHumanJacobianTwist(moves, lower),
        hand: prepareHumanJacobianTwist(moves, hand),
      }),
    );
    return (
      at: IAutoMovieMotionHumanArmGeometry.IFrame,
    ): ((
      c: readonly number[],
      placed: IAutoMovieMotionHumanArmJacobian.IChain,
    ) => IAutoMovieMotionHumanArmJacobian.IColumn[]) => {
    // The upper arm's world rotation with one coordinate a hair either side.
      function world(
      c: readonly number[],
      d: number,
      sign: number,
    ): IAutoMovieQuaternion {
        return AutoMovieEngineQuaternion.multiply(
          at.parent.rotation,
          AutoMovieEngineQuaternion.multiply(
            setup.rest.upper.rotation,
            shoulder(
              c.map((v: number, i: number): number =>
                i === d ? v + sign * STEP : v,
              ),
            ),
          ),
        );
      }
      return (
      c: readonly number[],
      placed: IAutoMovieMotionHumanArmJacobian.IChain,
    ): IAutoMovieMotionHumanArmJacobian.IColumn[] => {
        const bones: (IAutoMovieChainBone | undefined)[] = [];
        bones[upperIndex] = {
        worldPosition: placed.shoulder,
        worldRotation: placed.upper,
      };
        bones[lowerIndex] = {
        worldPosition: placed.elbow,
        worldRotation: placed.lower,
      };
        bones[handIndex] = {
        worldPosition: placed.wrist,
        worldRotation: placed.hand,
      };
        const posture: IAutoMovieMotionHumanPosture = {
          root: { x: 0, y: 0, z: 0 },
          yaw: 0,
          pitch: 0,
          roll: 0,
          joints: {
            [lower]: [c[3]!, c[4]!, c[5]!],
            [hand]: [c[6]!, c[7]!, c[8]!],
          },
          limbs: {},
        };
        const reading: ReturnType<typeof jacobian.read> = jacobian.read(
          posture,
          bones,
        );
        const lowerJoint: IAutoMovieJointPose = reading.clamped[0]!;
        const handJoint: IAutoMovieJointPose = reading.clamped[1]!;
      // The elbow's and the wrist's angles as forward kinematics keeps them.
        const kept: readonly number[] = [
          lowerJoint.flexion ?? 0,
          lowerJoint.abduction ?? 0,
          lowerJoint.twist ?? 0,
          handJoint.flexion ?? 0,
          handJoint.abduction ?? 0,
          handJoint.twist ?? 0,
        ];
        const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          placed.elbow,
          placed.shoulder,
        );
        const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          placed.wrist,
          placed.shoulder,
        );
        return free.map((d: number): IAutoMovieMotionHumanArmJacobian.IColumn => {
        if (d >= 3) {
          // Past its limit an angle is clamped by forward kinematics, so it
          // moves nothing.
          if (kept[d - 3] !== c[d])
            return { upper: STILL, lower: STILL, hand: STILL };
          const motion: IAutoMovieMotionHumanJacobian.IMotion =
            reading.motions[d - 3]!;
          const twist: (typeof twists)[number] = twists[d - 3]!;
          return {
            upper: twist.upper(motion, placed.shoulder),
            lower: twist.lower(motion, placed.elbow),
            hand: twist.hand(motion, placed.wrist),
          };
        }
        // The chart's own derivative: the upper arm's world turn per unit.
        const omega: IAutoMovieVector3 = turn(
          world(c, d, -1),
          world(c, d, 1),
          2 * STEP,
        );
        return {
          upper: { angular: omega, linear: { x: 0, y: 0, z: 0 } },
          lower: {
            angular: omega,
            linear: AutoMovieEngineVector3.cross(omega, elbow),
          },
          hand: {
            angular: omega,
            linear: AutoMovieEngineVector3.cross(omega, wrist),
          },
        };
      });
      };
    };
  }
  /*
   * One arm of a body on a pose, read at an arm moved by an offset in the
   * planner's coordinates: every coordinate's column, and the chain at any
   * coordinates, the forward kinematics the columns differentiate.
   * Parameter body: The body.
   * Parameter side: The arm.
   * Returns: The reader, at the pose the arm is read on, its clinical triples,
   * encoded clamped (`encodeHumanArm`), and what is added to each of the nine
   * coordinates, so a coordinate may lie past its range, none when absent, of
   * the coordinates read at, the free ones (a hinge's fixed angle is not), their
   * columns in that order and the chain.
   */
  export function prepareRead(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    offset?: readonly number[],
  ) => IAutoMovieMotionHumanArmJacobian.IReadResult {
    const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(
      body,
      side,
    );
    const frame: ReturnType<typeof prepareHumanArmFrame> = prepareHumanArmFrame(
      setup,
      true,
    );
    const free: number[] = [];
    for (let d: number = 0; d < HUMAN_ARM_DIMENSIONS; ++d)
      if (setup.free[d]!) free.push(d);
    const columns: ReturnType<typeof prepareColumns> = prepareColumns(
      setup,
      free,
    );
    const encode: ReturnType<typeof prepareEncodeHumanArm> =
      prepareEncodeHumanArm(setup);
    const resolve: ReturnType<typeof prepareResolveHumanArmChain> =
      prepareResolveHumanArmChain(setup);
    return (
      pose: IAutoMoviePose,
      arm: IAutoMovieMotionHumanArmClearance.IArm,
      offset: readonly number[] = [],
    ): IAutoMovieMotionHumanArmJacobian.IReadResult => {
      const at: IAutoMovieMotionHumanArmGeometry.IFrame = frame({
        pose,
        others: [],
      });
      const c: number[] = encode(arm).map(
        (v: number, d: number): number => v + (offset[d] ?? 0),
      );
      const chain: ReturnType<typeof resolve> = resolve(at);
      return {
        c,
        free,
        columns: columns(at)(c, chain(c)),
        chain: (
          q: readonly number[],
        ): IAutoMovieMotionHumanArmJacobian.IChain => chain(q),
      };
    };
  }

  /*
   * A segment that does not move.
   */
  const STILL: IAutoMovieMotionHumanJacobian.ITwist = {
    angular: { x: 0, y: 0, z: 0 },
    linear: { x: 0, y: 0, z: 0 },
  };

  /*
   * A joint's angles by index: flexion, abduction, twist.
   */
  const AXES: readonly AXESItem[] = [0, 1, 2];

  /*
   * The six variables of an arm's elbow and wrist, in the coordinates' order.
   */
  function jointVariables(
    lower: AutoMovieHumanoidBone,
    hand: AutoMovieHumanoidBone,
  ): IAutoMovieMotionHumanJacobian.IVariable[] {
    return [3, 4, 5, 6, 7, 8].map(
      (d: number): IAutoMovieMotionHumanJacobian.IVariable => ({
        kind: "angle",
        bone: d < 6 ? lower : hand,
        axis: AXES[d % 3]!,
      }),
    );
  }

  /*
   * The chart's step, coordinate units.
   */
  const STEP: number = 1e-3;

  /*
   * The world angular velocity that carries one rotation to another over a
   * span, radians per unit.
   */
  function turn(
    from: IAutoMovieQuaternion,
    to: IAutoMovieQuaternion,
    span: number,
  ): IAutoMovieVector3 {
    let q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      to,
      AutoMovieEngineQuaternion.inverse(from),
    );
    if (q.w < 0) q = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
    const s: number = Math.hypot(q.x, q.y, q.z);
    if (s < 1e-15) return { x: 0, y: 0, z: 0 };
    const angle: number = (2 * Math.atan2(s, q.w)) / span;
    return { x: (q.x / s) * angle, y: (q.y / s) * angle, z: (q.z / s) * angle };
  }
}

/*
 * The alternatives of `AXESItem`'s site.
 */
type AXESItem = 0 | 1 | 2;
