import {
  AutoMovieEngineAnkleDorsiflexion,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbReference,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSequentialConvex,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { prepareMotionHumanAuditDepths } from "../../audit/internal/prepareMotionHumanAuditDepths";
import { readHumanBone } from "../../body/internal/readHumanBone";
import { prepareHumanArmHermite } from "../../posture/internal/prepareHumanArmHermite";
import { createHumanSequentialConvexProblem } from "../../posture/internal/createHumanSequentialConvexProblem";
import type { IHumanSequentialConvexConstraint } from "../../posture/internal/IHumanSequentialConvexConstraint";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { CrutchHeldLegData } from "./CrutchHeldLegData";
import { prepareCrutchHeldLegSweptDepth } from "./prepareCrutchHeldLegSweptDepth";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { WALK_FOOT_CLEARANCE } from "../../compose/locomotion/walkFoot";
import { prepareHumanSequentialConvexMinimise } from "../../posture/internal/prepareHumanSequentialConvexMinimise";

/*
 * The injured leg a crutch gait holds off the floor once the hands bear
 * (Physiopedia, Crutches: the three-point gait; HealthLinkBC, Using crutches).
 * From its bearing pose the leg lifts and folds to the held hip and knee
 * flexion on one trajectory planned against the levels beneath it and the body
 * (`plan`, TrajOpt's collision constraint), its first knot the leg as it bears,
 * the ankle dorsiflexing by the shank's tilt up to a weightless ankle's limit
 * (`AutoMovieEngineAnkleDorsiflexion.unloaded`) so the toes do not pitch down.
 * Parameter props: The leg, its timing and the posture it lifts from.
 * Returns: The writer of a posture with the leg held, the base posture's other
 * parts kept.
 */
export function prepareCrutchHeldLeg(
  props: crutchHeldLeg.IProps,
): (
  base: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const { body, side, lifted, held, read } = props;
  const span: number = held - lifted;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // The share of the fold at a second, on the minimum-jerk path.
  function fold(t: number): number {
    return share(Math.min(1, (t - lifted) / span));
  }
  // The limbs without the held leg's goal, and the joints the held leg
  // writes, each fixed by the side.
  const withoutLeg: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieMotionHumanPosture["limbs"] =
    side === "left"
      ? (limbs): IAutoMovieMotionHumanPosture["limbs"] => {
          const { leftLeg: dropped, ...rest } = limbs;
          return rest;
        }
      : (limbs): IAutoMovieMotionHumanPosture["limbs"] => {
          const { rightLeg: dropped, ...rest } = limbs;
          return rest;
        };
  const legJoints: (
    angles: readonly number[],
    from: crutchHeldLeg.IRaised,
    s: number,
  ) => IAutoMovieMotionHumanPosture["joints"] =
    side === "left"
      ? (angles, from, s) => ({
          leftUpperLeg: [angles[0]!, angles[1]!, angles[2]!],
          leftLowerLeg: [
            angles[3]!,
            from.lower[1] * (1 - s),
            from.lower[2] * (1 - s),
          ],
          leftFoot: [angles[4]!, from.foot[1], from.foot[2]],
        })
      : (angles, from, s) => ({
          rightUpperLeg: [angles[0]!, angles[1]!, angles[2]!],
          rightLowerLeg: [
            angles[3]!,
            from.lower[1] * (1 - s),
            from.lower[2] * (1 - s),
          ],
          rightFoot: [angles[4]!, from.foot[1], from.foot[2]],
        });
  // The held leg's trajectory from the bearing pose, planned as TrajOpt
  // plans a chain (Schulman et al. 2014, IJRR 33:1251): the hip's flexion,
  // abduction and twist and the knee's flexion at its timesteps (`knots`),
  // the joint velocity cost and the held pose's joint cost,
  // trajopt's `JointVelCost` and `JointPosCost` in radians at coefficient 1,
  // under the collision constraint (section IV-A) at each knot and, swept
  // (section IV-B), between consecutive knots: every probe of the leg's
  // segments, the probes the take's tangle audit reads them by
  // (`AutoMovieMotionHumanAuditTangleModel`), placed on the colliders of the
  // posture resolved as it is displayed (`HumanColliders`), stays a swing's
  // clearance (`walkFoot.CLEARANCE`) from the levels beneath it, the flight's
  // treads and nosings where the law gives them (`stairs`), else its floor.
  // The trajectory is solved once by trajopt's loop (`HumanSequentialConvex`) on
  // functions convexified as trajopt's (`createHumanSequentialConvexProblem`),
  // each read in its own knots' variables, from the law's own fold as its
  // seed, and played on the minimum-jerk path (`prepareHumanArmHermite`).
  // TrajOpt's evenly spaced timesteps and the law's events (`timesteps`).
  const knots: number[] = crutchHeldLeg.timesteps(lifted, held, props.knots);
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const parts: number[] = model.parts.flatMap(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart, i: number): number[] =>
      CrutchHeldLegData.LEG_BONES.some(
        (b: string): boolean => part.bone === `${side}${b}`,
      )
        ? [i]
        : [],
  );
  // The pairs of the leg's segments and the body's others the audit reads
  // them against.
  const pairs: readonly (readonly [number, number])[] = parts.flatMap(
    (i: number): (readonly [number, number])[] =>
      model.parts.flatMap(
        (
          _: IAutoMovieMotionHumanAuditTangleModel.IPart,
          j: number,
        ): (readonly [number, number])[] =>
          parts.includes(j) || model.related[i]![j] ? [] : [[i, j]],
      ),
  );
  const targets: (ReturnType<typeof prepareMotionHumanAuditDepths> | undefined)[] = [];
  const excesses = pairs.map(([source, target]) => {
    targets[target] ??= prepareMotionHumanAuditDepths(model.parts[target]!.shapes);
    return {
      source,
      target,
      excess: AutoMovieMotionHumanAuditTangleModel.prepareExcess(model, source, target),
    };
  });
  // The leg's joint angles written into a posture at a share of the fold.
  function posed(
    base: IAutoMovieMotionHumanPosture,
    from: crutchHeldLeg.IRaised,
    angles: readonly number[],
    s: number,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...base,
      limbs: withoutLeg(base.limbs),
      joints: {
        ...base.joints,
        ...legJoints(angles, from, s),
      },
    };
  }
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const readBones: ReturnType<typeof preparePoseBones> =
    preparePoseBones(body);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  // The body's segments placed for a posture, as the audit places them.
  function segments(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanColliders.IPlaced[] {
    return place(readBones(resolve(posture).pose));
  }
  // How deep each of the leg's segments lies in each other segment of the
  // body the audit reads it against, past its reference depth and the
  // audit's allowance (`AutoMovieMotionHumanAuditTangleModel.prepareExcess`).
  function tangles(
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): number[] {
    const depths = targets.map((read, index) => read?.(placed[index]!));
    return excesses.map(({ source, target, excess }): number =>
      excess(placed[source]!, depths[target]!) - HUMAN_ARM_TRAJECTORY_DEPTH,
    );
  }
  // The leg's probes in the world, as the audit places them.
  function probes(
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IAutoMovieVector3[] {
    return parts.flatMap((i: number): IAutoMovieVector3[] =>
      model.parts[i]!.probes.map(
        (probe: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            placed[i]!.pose.position,
            AutoMovieEngineQuaternion.rotateVector(
              placed[i]!.pose.rotation,
              probe,
            ),
          ),
      ),
    );
  }
  // A probe's (or a probe's swept chord's) distance from the levels beneath,
  // less the swing's clearance.
  const stairs: crutchHeldLeg.IStairs | undefined = props.stairs;
  const swept: ReturnType<typeof prepareCrutchHeldLegSweptDepth> | undefined =
    stairs === undefined
      ? undefined
      : prepareCrutchHeldLegSweptDepth(stairs.steps);
  function along(p: IAutoMovieVector3): number {
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(p, stairs!.origin),
      stairs!.forward,
    );
  }
  function clear(
    t: number,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): number {
    if (swept !== undefined)
      return swept([along(a), a.y], [along(b), b.y]) - WALK_FOOT_CLEARANCE;
    return Math.min(a.y, b.y) - props.floor!(t) - WALK_FOOT_CLEARANCE;
  }
  function plan(from: crutchHeldLeg.IRaised): number[][] {
    const bases = knots.map((t: number) => ({ posture: read(t), ratio: fold(t) }));
    const first: number[] = [
      from.upper[0],
      from.upper[1],
      from.upper[2],
      from.lower[0],
      from.foot[0],
    ];
    const footBone: "leftFoot" | "rightFoot" =
      side === "left" ? "leftFoot" : "rightFoot";
    const footRange: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(
        footBone,
        readHumanBone(body, footBone)?.constraint ?? null,
      );
    // Once lifted the foot bears nothing, so its flexion keeps within a
    // weightless ankle's dorsiflexion (`AutoMovieEngineAnkleDorsiflexion.unloaded`), the
    // bound the take's audit reads an unloaded foot by.
    const ankle: IAutoMovieAngleRange = {
      min: footRange?.flexion?.min ?? -Infinity,
      max: Math.min(
        footRange?.flexion?.max ?? Infinity,
        AutoMovieEngineAnkleDorsiflexion.unloaded,
      ),
    };
    const seed: number[] = bases.slice(1).flatMap(({ ratio: s }): number[] => {
      return [
        from.upper[0] + (props.hip - from.upper[0]) * s,
        from.upper[1] * (1 - s),
        from.upper[2] * (1 - s),
        from.lower[0] + (props.knee - from.lower[0]) * s,
        Math.max(ankle.min, Math.min(ankle.max, from.foot[0])),
      ];
    });
    function angles(x: readonly number[], j: number): number[] {
      return j === 0
        ? first
        : [
            ...x.slice(
              CrutchHeldLegData.WIDTH * (j - 1),
              CrutchHeldLegData.WIDTH * j,
            ),
          ];
    }
    function at(
      x: readonly number[],
      j: number,
    ): IAutoMovieMotionHumanColliders.IPlaced[] {
      const { posture, ratio } = bases[j]!;
      return segments(posed(posture, from, angles(x, j), ratio));
    }
    const held4: number[] = [props.hip, 0, 0, props.knee];
    // The knots from the held pose on, the first excepted.
    const settled: number[] = knots.flatMap((t: number, j: number): number[] =>
      j === 0 || t < held ? [] : [j],
    );
    const hipBone: "leftUpperLeg" | "rightUpperLeg" =
      side === "left" ? "leftUpperLeg" : "rightUpperLeg";
    const kneeBone: "leftLowerLeg" | "rightLowerLeg" =
      side === "left" ? "leftLowerLeg" : "rightLowerLeg";
    const hipRange: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(
        hipBone,
        readHumanBone(body, hipBone)?.constraint ?? null,
      );
    const kneeRange: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(
        kneeBone,
        readHumanBone(body, kneeBone)?.constraint ?? null,
      );
    const ranges: (IAutoMovieAngleRange | null | undefined)[] = [
      hipRange?.flexion,
      hipRange?.abduction,
      hipRange?.twist,
      kneeRange?.flexion,
      ankle,
    ];
    const solved: IAutoMovieMotionHumanSequentialConvex.IResult<
      readonly number[],
      IAutoMovieMotionHumanSequentialConvex.IEvaluation
    > = prepareHumanSequentialConvexMinimise(
      createHumanSequentialConvexProblem({
        costs: [
          {
            f: (x: readonly number[]): number => {
              let sum: number = 0;
              for (let j: number = 1; j < knots.length; ++j) {
                const p: number[] = angles(x, j - 1);
                const q: number[] = angles(x, j);
                for (let d: number = 0; d < CrutchHeldLegData.WIDTH; ++d)
                  sum +=
                    ((q[d]! - p[d]!) * AutoMovieEngineQuaternion.DEG2RAD) ** 2;
              }
              return sum;
            },
            full: true,
          },
          {
            f: (x: readonly number[]): number => {
              let sum: number = 0;
              for (const j of settled) {
                const q: number[] = angles(x, j);
                for (let d: number = 0; d < 4; ++d)
                  sum +=
                    ((q[d]! - held4[d]!) * AutoMovieEngineQuaternion.DEG2RAD) **
                    2;
              }
              return sum;
            },
            full: false,
          },
        ],
        // Each interval's rows read its two knots' variables alone: the
        // later knot's leg segments against the body's others, its probes
        // against the levels beneath, and each probe's chord from the
        // earlier knot; a leg with no level beneath it given reads the body
        // alone.
        constraints: knots.slice(1).map(
          (t: number, i: number): IHumanSequentialConvexConstraint => ({
            g: (x: readonly number[]): readonly number[] => {
              const later: IAutoMovieMotionHumanColliders.IPlaced[] = at(
                x,
                i + 1,
              );
              const tangled: number[] = tangles(later);
              if (props.stairs === undefined && props.floor === undefined)
                return tangled;
              const after: IAutoMovieVector3[] = probes(later);
              // The first interval leaves the bearing stance on the floor,
              // fixed: its chord is not read, as trajopt reads collision
              // from the first free timestep (`first_step`).
              const before: IAutoMovieVector3[] =
                i === 0 ? after : probes(at(x, i));
              return [
                ...tangled,
                ...after.flatMap(
                  (p: IAutoMovieVector3, k: number): number[] => [
                    -clear(t, p, p),
                    -clear(t, before[k]!, p),
                  ],
                ),
              ];
            },
            equality: false,
            variables: Array.from(
              {
                length:
                  i === 0
                    ? CrutchHeldLegData.WIDTH
                    : 2 * CrutchHeldLegData.WIDTH,
              },
              (_: unknown, v: number): number =>
                i === 0 ? v : CrutchHeldLegData.WIDTH * (i - 1) + v,
            ),
          }),
        ),
        low: seed.map(
          (_: number, v: number): number =>
            ranges[v % CrutchHeldLegData.WIDTH]?.min ?? -Infinity,
        ),
        high: seed.map(
          (_: number, v: number): number =>
            ranges[v % CrutchHeldLegData.WIDTH]?.max ?? Infinity,
        ),
      }),
      CrutchHeldLegData.LEG,
    )(seed);
    return knots.map((_: number, j: number): number[] => angles(solved.x, j));
  }
  // The leg as it bears, at the bearing stance's last representable instant
  // (at `lifted` itself a support plan has already let the foot's goal go):
  // the trajectory's first knot, so the leg leaves its stance without a step.
  const bearing: IAutoMoviePose = resolve(
    read(lifted - Math.abs(lifted) * Number.EPSILON),
  ).pose;
  const ankle: IAutoMovieJointPose | undefined = bearing.joints.find(
    (j: IAutoMovieJointPose): boolean =>
      j.bone === (side === "left" ? "leftFoot" : "rightFoot"),
  );
  const from: crutchHeldLeg.IRaised = {
    ...prepareHumanLimbReference(side === "left" ? "leftLeg" : "rightLeg")(
      bearing,
    ),
    foot: [ankle?.flexion ?? 0, ankle?.abduction ?? 0, ankle?.twist ?? 0],
  };
  // The trajectory, solved once here; a read only evaluates its path.
  const trajectory: ReturnType<typeof prepareHumanArmHermite> =
    prepareHumanArmHermite(knots, plan(from));
  return (
    base: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    if (t < lifted) return base;
    return posed(base, from, trajectory(t).coordinates, fold(t));
  };
}

/*
 * Companion types of crutchHeldLeg.
 */
export namespace crutchHeldLeg {
  /*
   * The held leg's timesteps: the fold from the lift to the held pose cut into
   * TrajOpt's evenly spaced timesteps, its arm trajectories' eleven (Schulman
   * et al. 2013, RSS, section VI), the leg being one limb's chain as an arm is;
   * then the law's contact events after the held pose, each a timestep of its
   * own where the law puts it.
   * Parameter lifted: The second the leg leaves its bearing.
   * Parameter held: The second it is held.
   * Parameter events: The law's contact events, seconds.
   * Returns: The timesteps, ascending.
   */
  export function timesteps(
    lifted: number,
    held: number,
    events: readonly number[] = [],
  ): number[] {
    return [
      ...Array.from(
        { length: TIMESTEPS },
        (_: unknown, i: number): number =>
          lifted + ((held - lifted) * i) / (TIMESTEPS - 1),
      ),
      ...events.filter((t: number): boolean => t > held),
    ];
  }
  /*
   * The leg to hold and when.
   */
  export interface IProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The injured side.
     */
    side: AutoMovieHumanSide;

    /*
     * When the foot leaves the floor, action seconds.
     */
    lifted: number;

    /*
     * When the leg is held, action seconds.
     */
    held: number;

    /*
     * The held hip flexion, degrees.
     */
    hip: number;

    /*
     * The held knee flexion, degrees.
     */
    knee: number;

    /*
     * The law's posture before the leg is held, by action second.
     */
    read: (t: number) => IAutoMovieMotionHumanPosture;

    /*
     * The height of the level beneath the held foot at an action second, world
     * metres, where the law gives no flight; the held angles alone when neither
     * is given.
     */
    floor?: (t: number) => number;

    /*
     * The flight beneath the held foot, its treads and nosings.
     */
    stairs?: IStairs;

    /*
     * The law's phase instants after the leg is held, action seconds: the
     * trajectory's further knots.
     */
    knots?: readonly number[];
  }

  /*
   * A flight's profile in the vertical plane of its climb.
   */
  export interface IStairs {
    /*
     * Where its distances ahead are measured from, world metres.
     */
    origin: IAutoMovieVector3;

    /*
     * The climb's horizontal direction, a unit vector.
     */
    forward: IAutoMovieVector3;

    /*
     * Its levels, nearest first.
     */
    steps: readonly IStep[];
  }

  /*
   * One level of a flight: solid below its height from where it begins.
   */
  export interface IStep {
    /*
     * Where it begins ahead of the origin, metres.
     */
    from: number;

    /*
     * Its height, world metres.
     */
    height: number;
  }

  /*
   * The leg where it starts to fold: its hip's and knee's angles and its
   * ankle's, degrees.
   */
  export interface IRaised extends IAutoMovieHumanLimbReference {
    /*
     * The ankle's `[flexion, abduction, twist]`, degrees.
     */
    foot: readonly [number, number, number];
  }
}

/*
 * TrajOpt's timestep count for an arm trajectory (Schulman et al. 2013, RSS,
 * section VI).
 */
const TIMESTEPS: number = 11;
