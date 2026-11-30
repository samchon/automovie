import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanWorkout,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanWorkout } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { workoutWallSit } from "../../../../../packages/motions/src/exercise/workout/workoutWallSit";
import { HumanColliders } from "../../../../../packages/motions/src/posture/internal/HumanColliders";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A frictionless wall can bear a horizontal normal while the floor carries the
 * entire vertical weight.
 *
 * Scenarios:
 *
 * 1. At a contact height of 1 m, the centre at 0.25 m and the pressure point at
 *    0.50 m need a normal and floor tangent of magnitude W/4.
 * 2. Friction 0.249 cannot admit that demand, while 0.25 suffices.
 * 3. With a stocked body and a finite wall just behind the unloaded posture, the
 *    actual pose reaches the named panel during the hold.
 * 4. Reordered readings within the held key reuse its placement and keep both feet
 *    at their entry sites. A reversed normal refuses the same wall.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Wall sits use a horizontal wall reaction and respect the floor-friction boundary and panel orientation.
 * @evidence contracts/development/testing.md#behavioral-verification Calls static wall equilibrium at adjacent friction values, then plans one action with a stored body and a finite panel, including the panel's reversed normal.
 * @evidence contracts/development/testing.md#independent-expectations The stated moment arms give wall reaction and floor tangent equal to a quarter of body weight. The planted feet retain their displayed entry sites during reordered hold reads.
 */
export async function test_motions_exercise_wall_sit(): Promise<void> {
  const reaction: number = workoutWallSit.reaction(0.5, 0.25, 1);
  TestValidator.predicate(
    "the moment arms determine the horizontal reaction",
    nclose(reaction, 0.25, 1e-12),
  );
  TestValidator.predicate(
    "friction must meet the required ratio",
    reaction > 0.249 && reaction <= 0.25,
  );

  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(
    prop?: IAutoMovieMotionHumanProp,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanWorkout.workout.plan(
      motionActionContext<IAutoMovieMotionHumanWorkout.IParams>(
        body,
        {
          kind: "wallSit",
          hold: 1.5,
          floorFriction: 1,
          ...(prop === undefined
            ? {}
            : { on: { prop: "wall", affordance: "face" } }),
        },
        { seed: "wall sit", props: prop === undefined ? [] : [prop] },
      ),
    );
  }
  const unloaded: IAutoMovieMotionHumanActionPlan = plan();
  const sample: number = 1.6;
  const late: IAutoMovieMotionHumanPosture = unloaded.posture(sample + 0.6);
  const early: IAutoMovieMotionHumanPosture = unloaded.posture(sample);
  const { bones: held } = motionActionContext.display(body, early);
  const { bones: entry } = motionActionContext.display(
    body,
    unloaded.posture(0),
  );
  TestValidator.predicate(
    "the fixed hold keeps both planted feet and gives each read its own root",
    vclose(late.root, early.root, 1e-9) &&
      late.root !== early.root &&
      (["leftFoot", "rightFoot"] as const).every((foot) =>
        vclose(
          held.get(foot)!.worldPosition,
          entry.get(foot)!.worldPosition,
          1e-6,
        ),
      ),
  );
  const rear: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const torso: ReadonlySet<AutoMovieHumanoidBone> = new Set([
    "hips",
    "spine",
    "chest",
  ]);
  function outside(action: IAutoMovieMotionHumanActionPlan): number {
    const { bones } = motionActionContext.display(body, action.posture(sample));
    return Math.min(
      ...HumanColliders.placed(body, bones)
        .filter(({ bone }): boolean => torso.has(bone))
        .flatMap(({ pose, shapes }) =>
          shapes.map(
            (shape): number =>
              AutoMovieEnginePhysics.physicalShapeSupport(pose, shape, rear).z,
          ),
        ),
    );
  }
  const surface: number = outside(unloaded) - 0.005;
  function panel(turn: number): IAutoMovieMotionHumanProp {
    const translation: IAutoMovieVector3 = { x: 0, y: 1, z: surface };
    const rotation = AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 1, y: 0, z: 0 },
      turn,
    );
    return {
      subject: "wall",
      fixed: true,
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      points: {
        face: {
          point: translation,
          normal: { x: 0, y: 0, z: Math.sign(turn) },
        },
      },
      affordances: [
        {
          id: "face",
          kind: "surface",
          width: 2,
          depth: 2,
          extent: null,
          frame: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
        },
      ],
    };
  }
  const loaded: IAutoMovieMotionHumanActionPlan = plan(panel(90));
  const contact: IAutoMovieMotionHumanContactWindow | undefined =
    loaded.contacts.find((item): boolean => item.part === "back");
  TestValidator.predicate(
    "displayed back meets the wall and carries horizontal force only",
    contact?.material !== undefined &&
      contact.load === 0 &&
      contact.support.kind === "prop" &&
      contact.support.point === "face" &&
      nclose(outside(loaded), surface, 1e-5),
  );
  let reversed: boolean = false;
  try {
    plan(panel(-90));
  } catch (error: unknown) {
    reversed = String(error).includes("upright and face");
  }
  TestValidator.predicate("the back side of the panel is refused", reversed);
}
