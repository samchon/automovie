import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanClearance } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { humanColliderBones } from "../../../../../packages/motions/src/posture/internal/HumanColliderPlacement";
import { HumanColliderPlacement } from "../../../../../packages/motions/src/posture/internal/HumanColliderPlacement";

/**
 * Clearance queries read a part's own colliders against a subject's at a
 * second, signed and exact.
 *
 * On a trained m-average performer standing facing +Z with its arms hanging:
 *
 * 1. Two own parts read the same distance either way round (the right hand
 *    to the head and the head to the right hand), and it is positive.
 * 2. An obstacle prism beside the right hand, its near face a plane parallel
 *    to the body's side, moved 0.1 m farther away reads 0.1 m more.
 * 3. A prop sphere of 0.2 m radius centred on the right hand's joint reads a
 *    negative distance: the hand lies inside it.
 * 4. The distances are listed part by part, each part's subjects in order.
 * 5. A bone with no collider is refused with `parameter` on `parts`, and a
 *    prop with no shapes with `participant` on `subjects`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the symmetry, the translation, the sign, the order and both refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the owner on the entry posture against own parts, a moved obstacle and a prop.
 * @evidence contracts/development/testing.md#independent-expectations A plane face moved along its normal moves the distance by the same amount, and a point inside a sphere is inside by construction.
 */
export async function test_motions_authoring_clearance_query(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hand: IAutoMovieVector3 = poseBones(
    body,
    motionActionContext(body, {}).entry.pose,
    undefined,
    new Set<AutoMovieHumanoidBone>(["rightHand"]),
  ).get("rightHand")!.worldPosition;
  const props: IAutoMovieMotionHumanProp[] = [
    {
      subject: "ball",
      frame: { position: hand, rotation: AutoMovieEngineQuaternion.identity() },
      points: {},
      shapes: [
        {
          id: "ball",
          material: "rubber",
          kind: "sphere",
          radius: 0.2,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieEngineQuaternion.identity(),
          },
        },
      ],
    },
    {
      subject: "ghost",
      frame: { position: hand, rotation: AutoMovieEngineQuaternion.identity() },
      points: {},
    },
  ];
  const base: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props },
  );
  const posture: IAutoMovieMotionHumanPosture = base.entry.posture;
  function wall(near: number): IAutoMovieMotionHumanActionContext {
    // The performer's right is -X; the wall's near face is the plane x = near.
    const obstacle: IAutoMovieMotionHumanObstacle = {
      subject: "wall",
      footprint: [
        { x: near, y: 0, z: -0.5 },
        { x: near - 0.2, y: 0, z: -0.5 },
        { x: near - 0.2, y: 0, z: 0.5 },
        { x: near, y: 0, z: 0.5 },
      ],
      bottom: 0,
      top: 2.2,
    };
    return { ...base, obstacles: () => [obstacle] };
  }
  function one(
    context: IAutoMovieMotionHumanActionContext,
    part: AutoMovieHumanoidBone,
    subject: IAutoMovieMotionHumanClearance.ISubject,
  ): number {
    return AutoMovieMotionHumanClearance.query(context, {
      parts: [part],
      subjects: [subject],
      posture,
      seconds: 0,
    })[0]!.distance;
  }

  const there: number = one(base, "rightHand", { type: "own", bones: ["head"] });
  const back: number = one(base, "head", { type: "own", bones: ["rightHand"] });
  TestValidator.predicate(
    "two own parts read one positive distance either way round",
    there > 0 && nclose(there, back),
  );
  const near: number = one(wall(hand.x - 0.15), "rightHand", {
    type: "obstacles",
  });
  const far: number = one(wall(hand.x - 0.25), "rightHand", {
    type: "obstacles",
  });
  TestValidator.predicate(
    "a wall moved 0.1 m away reads 0.1 m more",
    near > 0 && nclose(far - near, 0.1),
  );
  TestValidator.predicate(
    "a sphere about the hand's joint holds the hand inside",
    one(base, "rightHand", { type: "entity", entity: "ball" }) < 0,
  );
  const listed: readonly IAutoMovieMotionHumanClearance.IDistance[] =
    AutoMovieMotionHumanClearance.query(base, {
      parts: ["rightHand", "leftHand"],
      subjects: [
        { type: "own", bones: ["head"] },
        { type: "entity", entity: "ball" },
      ],
      posture,
      seconds: 0,
    });
  TestValidator.predicate(
    "distances run part by part, subjects in order",
    listed.length === 4 &&
      listed[0]!.part === "rightHand" &&
      listed[0]!.subject.type === "own" &&
      listed[1]!.subject.type === "entity" &&
      listed[2]!.part === "leftHand" &&
      listed[3]!.subject.type === "entity",
  );

  const colliders: ReadonlySet<AutoMovieHumanoidBone> = humanColliderBones(body);
  const bare: AutoMovieHumanoidBone | undefined = body.skeleton.bones
    .map((bone) => bone.bone)
    .find(
      (bone: AutoMovieHumanoidBone): boolean =>
        !colliders.has(bone) ||
        HumanColliderPlacement(body, poseBones(body, base.entry.pose)).every(
          (placed) => placed.bone !== bone,
        ),
    );
  TestValidator.predicate(
    "a bone with no collider is refused on parts",
    bare !== undefined &&
      refused(
        () => one(base, bare, { type: "own", bones: ["head"] }),
        "parameter",
        "parts",
      ),
  );
  TestValidator.predicate(
    "a prop with no shapes is refused on subjects",
    refused(
      () => one(base, "rightHand", { type: "entity", entity: "ghost" }),
      "participant",
      "subjects",
    ),
  );
}

function refused(run: () => unknown, kind: string, axis: string): boolean {
  try {
    run();
    return false;
  } catch (error) {
    return (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === kind &&
      error.axis === axis
    );
  }
}
