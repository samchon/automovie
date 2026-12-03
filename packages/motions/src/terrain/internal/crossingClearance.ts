import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieSkeletonPoseResolution,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanSignature } from "../../audit/AutoMovieMotionHumanSignature";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFitHumanPlants } from "../../posture/internal/prepareFitHumanPlants";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { CrossingClearanceData } from "./CrossingClearanceData";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

/*
 * Require the fully posed actor to clear named stationary shapes throughout a
 * crossing. The plan is sampled at the motion signature's times and at its end,
 * each sample resolved and planted as the performance displays it, and every
 * body collider tested against every fixture shape. A segment may enter a shape
 * by `ROOM`, a hand or foot inside a window that bears on that fixture by
 * `CONTACT`.
 * Parameter context: The body and the prop readers, read at the action's start.
 * Parameter subjects: The fixtures: the barrier, or the departure and landing
 * decks.
 * Parameter options: A tighter check on selected body segments and time knots.
 * Returns: The check of the complete crossing, its airborne rotation already set
 * for a flight.
 * For a fixture without stationary shapes, or with the
 * deepest entry beyond its allowance, naming the bone, fixture, depth and
 * time.
 */
export function prepareCrossingClearance(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "prop" | "offset">,
  subjects: readonly string[],
  options: crossingClearance.IOptions = {},
): (plan: IAutoMovieMotionHumanActionPlan) => void {
  const fixtures: IFixture[] = subjects.filter(first).map((subject: string): IFixture => {
    const fixture: IAutoMovieMotionHumanPropReader = context.prop(subject);
    if (
      fixture.prop.fixed !== true ||
      fixture.prop.motion !== undefined ||
      fixture.prop.hasArticulations === true ||
      !fixture.prop.shapes?.length
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "obstacle",
        value: subject,
        reason: subject + " needs stationary collision shapes for a crossing",
        fix: "stage a fixed archetype with shaped geometry",
      });
    const pose: IAutoMovieRigidTransform = fixture.frame(context.offset);
    return {
      subject,
      pose,
      shapes: fixture.prop.shapes.map(
        (shape: IAutoMoviePhysicalShape): IFixtureShape => ({
          shape,
          bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(
            pose,
          ),
        }),
      ),
    };
  });
  const body: IAutoMovieMotionHumanBody = context.body;
  const names: readonly AutoMovieHumanoidBone[] =
    options.bones ?? body.colliders.bones;
  const readBones: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(names);
  // Each collider shape's bounds reader and, with each fixture shape, its
  // distance reader, prepared once where the body's shapes and the fixtures'
  // are known.
  const placed: ReturnType<typeof prepareHumanCollidersPlaced<IShape[]>> =
    prepareHumanCollidersPlaced(
      body,
      names,
      (segment: IAutoMovieMotionHumanColliders.ISegment): IShape[] =>
        segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): IShape => ({
            bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
            pairs: fixtures.flatMap(
              (fixture: IFixture, place: number): IPair[] =>
                fixture.shapes.map(
                  (barrier: IFixtureShape): IPair => ({
                    place,
                    barrier,
                    gap: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                      shape,
                      barrier.shape,
                    ),
                  }),
                ),
            ),
          }),
        ),
    );
  const resolve = prepareResolveHumanPosture(body);
  const plant = prepareFitHumanPlants(body);
  const room: number = options.allowance ?? CrossingClearanceData.ROOM;
  return (plan: IAutoMovieMotionHumanActionPlan): void => {
    const barriers = fixtures.map((fixture: IFixture) => ({
      fixture,
      bearing: prepareBearing(plan.contacts, fixture.subject),
    }));
    function deepest(
      t: number,
      before: ICollision | undefined,
    ): ICollision | undefined {
      const ratio: number = t / plan.end;
      const posture: IAutoMovieMotionHumanPosture = plan.posture(t);
      const posed: IAutoMoviePose = plant(
        body.projection(resolve(posture).pose),
        posture.limbs,
      ).pose;
      let collision: ICollision | undefined = before;
      for (const { bone, pose, prepared } of placed(readBones.map(posed))) {
        for (const { bounds: boundsOf, pairs } of prepared) {
          const bounds: IAutoMoviePhysicalShapeBounds.IResult = boundsOf(pose);
          for (const { place, barrier, gap: gapOf } of pairs) {
            const { fixture, bearing } = barriers[place]!;
            if (!overlap(bounds, barrier.bounds)) continue;
            const allowance: number = bearing(bone, ratio)
              ? CrossingClearanceData.CONTACT
              : room;
            const gap: number = gapOf(pose, fixture.pose);
            const excess: number = -gap - allowance;
            if (excess > (collision?.excess ?? 0))
              collision = {
                bone,
                subject: fixture.subject,
                time: t,
                gap,
                excess,
              };
          }
        }
      }
      return collision;
    }
    const collision: ICollision | undefined = [
      ...AutoMovieMotionHumanSignature.times(0, plan.end, options.rate),
      ...(options.marks ?? []),
      plan.end,
    ]
      .filter(first)
      .reduce(
        (
          before: ICollision | undefined,
          t: number,
        ): ICollision | undefined => deepest(t, before),
        undefined,
      );
    if (collision !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "obstacle",
        value: collision.subject,
        reason:
          collision.bone +
          " intersects " +
          collision.subject +
          " by " +
          (-collision.gap).toFixed(3) +
          " m at " +
          collision.time.toFixed(3) +
          " s",
        fix: "change the approach, crossing clearance or staging of the supports",
      });
  };
}

/*
 * Options for the shared finite-solid crossing check.
 */
export namespace crossingClearance {
  /*
   * Geometry and time bounds for a law that owns specialized clearance.
   */
  export interface IOptions {
    /*
     * The body segments that can enter the obstacle.
     */
    bones?: readonly AutoMovieHumanoidBone[];
    /*
     * Exact shape-change and crossing knots in local seconds.
     */
    marks?: readonly number[];
    /*
     * Sampling rate per second for interior clearance.
     */
    rate?: number;
    /*
     * Permitted non-bearing penetration in metres.
     */
    allowance?: number;
  }

  /*
   * Posed exterior of both feet, toes and shanks.
   */
  export const LOWER_LEGS: readonly AutoMovieHumanoidBone[] = [
    "leftLowerLeg",
    "leftFoot",
    "leftToes",
    "rightLowerLeg",
    "rightFoot",
    "rightToes",
  ];
}

/*
 * Whether two axis-aligned bounds overlap.
 */
function overlap(
  a: IAutoMoviePhysicalShapeBounds.IResult,
  b: IAutoMoviePhysicalShapeBounds.IResult,
): boolean {
  return (
    a.min.x <= b.max.x &&
    a.max.x >= b.min.x &&
    a.min.y <= b.max.y &&
    a.max.y >= b.min.y &&
    a.min.z <= b.max.z &&
    a.max.z >= b.min.z
  );
}

/*
 * The part of the body a hand or foot bone bears by; none for another bone.
 */
function partOf(
  bone: AutoMovieHumanoidBone,
): IAutoMovieMotionHumanContactWindow["part"] | undefined {
  const foot: boolean = bone.endsWith("Foot") || bone.endsWith("Toes");
  const hand: boolean = /Hand$|Thumb|Index|Middle|Ring|Little/.test(bone);
  if (!foot && !hand) return undefined;
  return bone.startsWith("left")
    ? foot
      ? "leftFoot"
      : "leftHand"
    : foot
      ? "rightFoot"
      : "rightHand";
}

/*
 * Whether a hand or foot bone bears on the fixture at a ratio of the action. A
 * window that reaches the action's end holds its last instant.
 */
function prepareBearing(
  windows: readonly IAutoMovieMotionHumanContactWindow[],
  subject: string,
): (bone: AutoMovieHumanoidBone, ratio: number) => boolean {
  const borne: IAutoMovieMotionHumanContactWindow[] = windows.filter(
    ({ support }): boolean =>
      support.kind === "prop" && support.subject === subject,
  );
  return (bone: AutoMovieHumanoidBone, ratio: number): boolean => {
    const part: IAutoMovieMotionHumanContactWindow["part"] | undefined =
      partOf(bone);
    return (
      part !== undefined &&
      borne.some(
        (window): boolean =>
          window.part === part &&
          window.start <= ratio &&
          (ratio < window.end || window.end >= 1),
      )
    );
  };
}

/*
 * Whether a value is the list's first of its kind.
 */
function first<T>(value: T, at: number, list: readonly T[]): boolean {
  return list.indexOf(value) === at;
}

/*
 * A fixture shape placed in the world with its bounds.
 */
interface IFixtureShape {
  /*
   * The shape in the fixture's frame.
   */
  shape: IAutoMoviePhysicalShape;

  /*
   * Its world bounds.
   */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
}

/*
 * A body collider shape's prepared readers.
 */
interface IShape {
  /*
   * Its world bounds at a pose.
   */
  bounds: (
    pose: IAutoMovieRigidTransform,
  ) => IAutoMoviePhysicalShapeBounds.IResult;

  /*
   * Its distance to each shape of each fixture, in the fixtures' order.
   */
  pairs: IPair[];
}

/*
 * One fixture shape against a body collider shape.
 */
interface IPair {
  /*
   * The fixture's place in the fixtures.
   */
  place: number;

  /*
   * The fixture shape.
   */
  barrier: IFixtureShape;

  /*
   * The signed distance between the two at their poses.
   */
  gap: (
    pose: IAutoMovieRigidTransform,
    fixture: IAutoMovieRigidTransform,
  ) => number;
}

/*
 * A named fixture placed at the action's start.
 */
interface IFixture {
  /*
   * Its subject.
   */
  subject: string;

  /*
   * Its world frame.
   */
  pose: IAutoMovieRigidTransform;

  /*
   * Its shapes.
   */
  shapes: IFixtureShape[];
}

/*
 * The deepest entry of a body segment into a fixture beyond its allowance.
 */
interface ICollision {
  /*
   * The entering bone.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * The fixture entered.
   */
  subject: string;

  /*
   * When, seconds since the action's start.
   */
  time: number;

  /*
   * The signed distance, metres; negative inside.
   */
  gap: number;

  /*
   * The depth beyond the allowance, metres.
   */
  excess: number;
}
