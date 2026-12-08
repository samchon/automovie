import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanSignature } from "../../audit/AutoMovieMotionHumanSignature";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { prepareFitHumanPlants } from "../foot-support/prepareFitHumanPlants";
import { CONTACT as CROSSING_CLEARANCE_DATA_CONTACT } from "./crossing-clearance-data/CONTACT";
import { ROOM as CROSSING_CLEARANCE_DATA_ROOM } from "./crossing-clearance-data/ROOM";
import type { IOptions as ICrossingClearanceOptions } from "./crossing-clearance/IOptions";
import type { ICollision } from "./prepare-crossing-clearance/ICollision";
import type { IFixture } from "./prepare-crossing-clearance/IFixture";
import type { IFixtureShape } from "./prepare-crossing-clearance/IFixtureShape";
import type { IPair } from "./prepare-crossing-clearance/IPair";
import type { IShape } from "./prepare-crossing-clearance/IShape";
import { first } from "./prepare-crossing-clearance/first";
import { overlap } from "./prepare-crossing-clearance/overlap";
import { prepareBearing } from "./prepare-crossing-clearance/prepareBearing";

/**
 * Require the fully posed actor to clear named stationary shapes throughout a
 * crossing. The plan is sampled at the motion signature's times and at its end,
 * each sample resolved and planted as the performance displays it, and every
 * body collider tested against every fixture shape. A segment may enter a shape
 * by `ROOM`, a hand or foot inside a window that bears on that fixture by
 * `CONTACT`.
 * @param context The body and the prop readers, read at the action's start.
 * @param subjects The fixtures: the barrier, or the departure and landing
 * decks.
 * @param options A tighter check on selected body segments and time knots.
 * @returns The check of the complete crossing, its airborne rotation already set
 * for a flight.
 * For a fixture without stationary shapes, or with the
 * deepest entry beyond its allowance, naming the bone, fixture, depth and
 * time.
 */
export function prepareCrossingClearance(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "prop" | "offset">,
  subjects: readonly string[],
  options: ICrossingClearanceOptions = {},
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
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(
    body,
  );
  const plant: ReturnType<typeof prepareFitHumanPlants> = prepareFitHumanPlants(
    body,
  );
  const room: number = options.allowance ?? CROSSING_CLEARANCE_DATA_ROOM;
  return (plan: IAutoMovieMotionHumanActionPlan): void => {
    const barriers: readonly {
      fixture: IFixture;
      bearing: ReturnType<typeof prepareBearing>;
    }[] = fixtures.map(
      (
        fixture: IFixture,
      ): { fixture: IFixture; bearing: ReturnType<typeof prepareBearing> } => ({
        fixture,
        bearing: prepareBearing(plan.contacts, fixture.subject),
      }),
    );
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
              ? CROSSING_CLEARANCE_DATA_CONTACT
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
