import {
  AutoMovieArchetypeEquineGait,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadrupedEntity,
  type AutoMovieArchetypeQuadrupedGait,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieArticulatedRig,
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedMoved,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../../../test/src/features/internal/qclose";

/**
 * A horse moved along a trajectory keeps each planted hoof still on the ground,
 * bobs its trunk by the gait's closed form, stands still at a halt and holds
 * its first and last poses outside its window.
 *
 * Scenarios:
 *
 * 1. Moving a 30 m straight from a stand to a stand at a 3.6 m/s cruise, every
 *    hoof stays at one world point from its touchdown to its lift-off, on the
 *    ground.
 * 2. The cruise is trotted, and there the root lies `bob * withers / 2 * (1 -
 *    cos(4 pi phase))` below the trajectory's placement, `phase` the published
 *    stride clock's share.
 * 3. The first pose reads the trajectory at the requested second alone. Standing at
 *    the start, the root is the trajectory's placement and the neck and the tail at
 *    rest; accelerating away, the tail swings off its carriage.
 * 4. A swinging hoof rises above the ground.
 * 5. Before the plan's start it holds its first pose, and after its end its last.
 * 6. The same props give the same poses twice, and reads forward, backward and
 *    shuffled agree.
 * 7. Missing or incompatible joints refuse on their input axes. The neck and tail
 *    cannot compete with planting or each other.
 * 8. Cantering a 10 m left-hand circle at 5 m/s with `lean`, the body rolls by
 *    `atan(v² κ / g)` about its long axis, and every planted hoof stays put.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hoof locking, the bob's closed form, the halt, the swing, the held ends, the determinism and the three refusals checked.
 * @evidence contracts/development/testing.md#behavioral-verification Moves a real horse's entity on its measured table along a planned trajectory and poses the returned plan through the engine's entity reader.
 * @evidence contracts/development/testing.md#independent-expectations A planted foot does not slide (foot locking); the trunk's sink is the table's bob read by its documented closed form on the published clock; a stand has zero speed, so no share of the gait's motion; an entity plan holds its first and last poses outside its window.
 */
export function test_motions_legged_move(): void {
  const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
    AutoMovieArchetypeHorse.create({}, 1);
  const entity: IAutoMovieEntity<AutoMovieQuadrupedLink> =
    AutoMovieArchetypeQuadrupedEntity.of(horse);
  const prepared: IAutoMovieEntity.IPrepared<AutoMovieQuadrupedLink, string> =
    AutoMovieEngineEntity.prepare(entity);
  const rest: IAutoMovieEntity.IPosed<AutoMovieQuadrupedLink, string> =
    prepared.pose({
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      links: {},
      travels: {},
    });
  const withers: number = horse.dimensions.withersHeight!;
  const planned: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: 30 }],
      cruise: 3.6,
      acceleration: 1,
      deceleration: 1,
    });
  if (!planned.success) throw new Error(planned.reason);
  const trajectory: IAutoMovieMotionTrajectory.IPlan = planned.plan;
  let firstSample: number | null = null;
  let offSampleReads: number = 0;
  const props: IAutoMovieMotionLegged.IMove<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string,
    AutoMovieQuadrupedLink
  > = {
    table: AutoMovieArchetypeEquineGait.TABLE,
    body: { withers, hip: rest.links.leftHindFemur.position.y, mass: 500 },
    trajectory: {
      ...trajectory,
      at: (seconds: number): IAutoMovieMotionTrajectory.IState => {
        if (firstSample !== null && seconds !== firstSample) ++offSampleReads;
        return trajectory.at(seconds);
      },
    },
    entity,
    neck: "neck",
    tail: "tail",
  };
  const moved: IAutoMovieMotionLeggedMoved<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string,
    AutoMovieQuadrupedLink
  > = move(props);
  const plan: IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink> = moved.plan;
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  firstSample = plan.start;
  const standing: IAutoMovieMotionPose<AutoMovieQuadrupedLink> =
    plan.pose(firstSample);
  firstSample = null;
  TestValidator.equals(
    "the first pose reads the trajectory only at its own second",
    offSampleReads,
    0,
  );
  // The reach stops within its own tolerance of the target; ten of them bound
  // what the attitude kept and the plant's ground read add.
  const reach: number = 10 * AutoMovieEngineMotionChain.REACH_TOLERANCE;

  // 1. Hoof locking on the ground.
  const straight: ILocking = locking(prepared, moved);
  TestValidator.predicate(
    `every planted hoof stays at one point (worst ${straight.slide} m, ${straight.worst})`,
    straight.slide <= reach,
  );
  TestValidator.predicate(
    `every planted hoof stands on the ground (worst ${straight.height} m)`,
    straight.height <= reach,
  );

  // 2. The bob's closed form at the cruise.
  const bob: number = AutoMovieArchetypeEquineGait.TABLE.gaits.trot!.bob;
  const cruising: number[] = [];
  for (let t: number = plan.start; t < plan.end; t += 1 / 30)
    if (trajectory.at(t).speed === 3.6) cruising.push(t);
  TestValidator.predicate("the trajectory cruises", cruising.length > 0);
  const strides: IAutoMovieMotionLegged.IStride<AutoMovieArchetypeQuadrupedGait.Gait>[] =
    moved.footfalls.strides;
  const strideAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      strides.length,
      (index: number): number => strides[index]!.start,
    );
  TestValidator.predicate(
    "the cruise is trotted",
    cruising.every(
      (t: number): boolean => strides[strideAfter(t) - 1]!.gait === "trot",
    ),
  );
  // The bob's sink below the trajectory's placement at a second of the cruise.
  const bobbed: (t: number) => number = (t: number): number => {
    const turns: number = moved.footfalls.cycle.turns(t);
    const phase: number = turns - Math.floor(turns);
    return (
      trajectory.at(t).placement.translation.y -
      ((bob * withers) / 2) * (1 - Math.cos(4 * Math.PI * phase))
    );
  };
  TestValidator.predicate(
    "the trunk never rises above the trot's bob",
    cruising.every(
      (t: number): boolean => plan.pose(t).root.position.y <= bobbed(t) + 1e-12,
    ),
  );
  // At the reference fore's mid-stance the planted feet stand under their
  // joints, so no leg caps the body and the bob alone sets its height.
  const middles: number[] = moved.footfalls.stances
    .filter(
      (s: IAutoMovieMotionLegged.IStance): boolean =>
        s.effector === "leftFore" &&
        cruising.length > 0 &&
        s.start >= cruising[0]! &&
        s.end <= cruising[cruising.length - 1]!,
    )
    .map((s: IAutoMovieMotionLegged.IStance): number => (s.start + s.end) / 2);
  TestValidator.predicate(
    "at mid-stance the trunk sinks by the trot's bob alone",
    middles.length > 0 &&
      middles.every(
        (t: number): boolean =>
          Math.abs(plan.pose(t).root.position.y - bobbed(t)) <= 1e-12,
      ),
  );

  // 3. A stand is still.
  TestValidator.equals(
    "standing, the root is the trajectory's placement",
    standing.root.position,
    trajectory.at(plan.start).placement.translation,
  );
  TestValidator.predicate(
    "standing, the neck is at rest",
    qclose(standing.links.neck!, identity, 1e-12),
  );
  TestValidator.predicate(
    "standing, the tail hangs at rest",
    qclose(standing.links.tail!, identity, 1e-9),
  );
  // Accelerating at 1 m/s² from the stand, the tail swings off its rigid
  // carriage: a driven damped pendulum leaves rest.
  const swung: number = Math.max(
    ...[0.5, 1, 1.5, 2].map((t: number): number =>
      AutoMovieEngineQuaternion.angle(
        plan.pose(plan.start + t).links.tail!,
        identity,
      ),
    ),
  );
  TestValidator.predicate(
    `accelerating, the tail swings behind its carriage (${swung})`,
    swung > 0,
  );

  // 4. A swing rises.
  const swing: IAutoMovieMotionLegged.IStance = moved.footfalls.stances.find(
    (s: IAutoMovieMotionLegged.IStance): boolean =>
      s.effector === "leftFore" && s.start > plan.start + 2,
  )!;
  const before: IAutoMovieMotionLegged.IStance = moved.footfalls.stances
    .filter(
      (s: IAutoMovieMotionLegged.IStance): boolean =>
        s.effector === "leftFore" && s.end <= swing.start,
    )
    .at(-1)!;
  const swingPose = plan.pose((before.end + swing.start) / 2);
  TestValidator.predicate(
    "a swinging hoof rises above the ground",
    prepared.pose(swingPose).effectors.leftFore!.position.y > reach,
  );

  // 5. Held ends.
  TestValidator.equals(
    "before the start, the first pose",
    JSON.stringify(plan.pose(plan.start - 1)),
    JSON.stringify(plan.pose(plan.start)),
  );
  TestValidator.equals(
    "after the end, the last pose",
    JSON.stringify(plan.pose(plan.end + 1)),
    JSON.stringify(plan.pose(plan.end)),
  );

  // 6. Determinism.
  const seconds: number[] = Array.from(
    { length: 24 },
    (_: unknown, k: number): number =>
      plan.start + (k * (plan.end - plan.start)) / 23,
  );
  const again: IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink> =
    move(props).plan;
  const forward: string[] = seconds.map((t: number): string =>
    JSON.stringify(plan.pose(t)),
  );
  TestValidator.equals(
    "the same props give the same poses",
    seconds.map((t: number): string => JSON.stringify(again.pose(t))),
    forward,
  );
  const reversed: string[] = [...seconds]
    .reverse()
    .map((t: number): string => JSON.stringify(plan.pose(t)))
    .reverse();
  const shuffled: string[] = new Array<string>(seconds.length);
  for (let i: number = 0; i < seconds.length; ++i) {
    const k: number = (i * 37) % seconds.length;
    shuffled[k] = JSON.stringify(plan.pose(seconds[k]!));
  }
  TestValidator.equals("reads backward agree", reversed, forward);
  TestValidator.equals("reads shuffled agree", shuffled, forward);

  // 7. Refusals.
  type Move = IAutoMovieMotionLegged.IMove<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string,
    AutoMovieQuadrupedLink
  >;
  const axis: (changed: Partial<Move>) => string | null = (
    changed: Partial<Move>,
  ): string | null => {
    const result: IAutoMovieMotionLegged.IMoveResult<
      AutoMovieArchetypeQuadrupedGait.Gait,
      string,
      AutoMovieQuadrupedLink
    > = AutoMovieMotionLegged.move({ ...props, ...changed });
    return result.success ? null : result.axis;
  };
  TestValidator.equals(
    "a missing limb effector",
    axis({
      entity: {
        ...entity,
        effectors: entity.effectors.filter(
          (e: IAutoMovieEffector<AutoMovieQuadrupedLink>): boolean =>
            e.id !== "leftFore",
        ),
      },
    }),
    "entity.effectors",
  );
  TestValidator.equals(
    "a neck the rig lacks",
    axis({ neck: "nose" as AutoMovieQuadrupedLink }),
    "neck",
  );
  TestValidator.equals(
    "a neck driven by a planted limb",
    axis({ neck: "leftHindFemur" }),
    "neck",
  );
  TestValidator.equals(
    "a tail on the same joint as the neck",
    axis({ tail: "neck" }),
    "tail",
  );
  TestValidator.equals(
    "a tail that would turn the roots of planted limbs",
    axis({ tail: "hindquarters" }),
    "tail",
  );
  TestValidator.equals(
    "a tail without its own body centre",
    axis({
      entity: {
        ...entity,
        bodies: entity.bodies.filter(
          (
            body: IAutoMovieEntity<AutoMovieQuadrupedLink>["bodies"][number],
          ): boolean => body.link !== "tail",
        ),
      },
    }),
    "tail",
  );
  TestValidator.equals(
    "a chain link off a spherical joint",
    axis({
      entity: {
        ...entity,
        rig: {
          ...entity.rig,
          bones: entity.rig.bones.map(
            (
              bone: IAutoMovieArticulatedRig.IBone<AutoMovieQuadrupedLink>,
            ): IAutoMovieArticulatedRig.IBone<AutoMovieQuadrupedLink> =>
              bone.bone === "leftForeCannon"
                ? { ...bone, joint: { type: "fixed" } }
                : bone,
          ),
        },
      },
    }),
    "entity.rig",
  );

  // 8. Leaning into a left-hand circle.
  const circled: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan({
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "turn", radius: 10, angle: 360 }],
      cruise: 5,
      startSpeed: 5,
      endSpeed: 5,
    });
  if (!circled.success) throw new Error(circled.reason);
  const leaning: IAutoMovieMotionLeggedMoved<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string,
    AutoMovieQuadrupedLink
  > = move({ ...props, trajectory: circled.plan, lean: true });
  // The steady-turn balance, degrees: atan(v² κ / g) with standard gravity
  // 9.80665 m/s² (3rd CGPM, 1901), toward the inside, about the long axis.
  const balance: number = (Math.atan((5 * 5) / 10 / 9.80665) * 180) / Math.PI;
  const roll: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-balance);
  const midway: number = (leaning.plan.start + leaning.plan.end) / 2;
  TestValidator.predicate(
    "on the circle the body leans by the steady-turn balance",
    qclose(
      leaning.plan.pose(midway).root.rotation,
      AutoMovieEngineQuaternion.multiply(
        circled.plan.at(midway).placement.rotation,
        roll,
      ),
      1e-9,
    ),
  );
  const circle: ILocking = locking(prepared, leaning);
  TestValidator.predicate(
    `leaning, every planted hoof stays at one point (worst ${circle.slide} m, ${circle.worst})`,
    circle.slide <= reach,
  );
}

/* The worst slide and height of a planted sole over a movement's stances. */
interface ILocking {
  slide: number;
  height: number;
  worst: string;
}

/*
 * Each stance's sole at its touchdown and lift-off against its middle, posed
 * through the engine's entity reader: a locked foot does not move.
 */
function locking(
  prepared: IAutoMovieEntity.IPrepared<AutoMovieQuadrupedLink, string>,
  moved: IAutoMovieMotionLeggedMoved<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string,
    AutoMovieQuadrupedLink
  >,
): ILocking {
  const plan = moved.plan;
  const result: ILocking = { slide: 0, height: 0, worst: "" };
  for (const stance of moved.footfalls.stances) {
    if (stance.start <= plan.start || !(stance.end < plan.end)) continue;
    const effector: string = stance.effector;
    const sole = (seconds: number): IAutoMovieVector3 =>
      prepared.pose(plan.pose(seconds)).effectors[effector]!.position;
    const middle: IAutoMovieVector3 = sole((stance.start + stance.end) / 2);
    for (const second of [stance.start, stance.end]) {
      const p: IAutoMovieVector3 = sole(second);
      const d: number = Math.hypot(
        p.x - middle.x,
        p.y - middle.y,
        p.z - middle.z,
      );
      if (d > result.slide) {
        result.slide = d;
        result.worst = `${stance.effector} at ${second} s`;
      }
    }
    result.height = Math.max(result.height, Math.abs(middle.y));
  }
  return result;
}

function move(
  props: IAutoMovieMotionLegged.IMove<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string,
    AutoMovieQuadrupedLink
  >,
): IAutoMovieMotionLeggedMoved<
  AutoMovieArchetypeQuadrupedGait.Gait,
  string,
  AutoMovieQuadrupedLink
> {
  const result: IAutoMovieMotionLegged.IMoveResult<
    AutoMovieArchetypeQuadrupedGait.Gait,
    string,
    AutoMovieQuadrupedLink
  > = AutoMovieMotionLegged.move(props);
  if (!result.success) throw new Error(`${result.axis}: ${result.reason}`);
  return result;
}
