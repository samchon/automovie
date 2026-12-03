import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A Bend stage on a fixed trunk prepares its clearance readers once while
 * each wrist keeps its own two-bone circle and fallback.
 *
 * Scenarios:
 *
 * 1. Fit two nearby wrists below and forward of the shoulder against one
 *    fixed trunk. Each elbow keeps the segment lengths at its own wrist,
 *    and a repeated read owns its result.
 * 2. A wrist 1 mm beyond the arm's span uses the separately prepared preset.
 * 3. Binding the key places the trunk once. Reading the two wrists and
 *    revisiting the first reads no new model.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fixed trunk, two distinct wrist circles, fallback and observed preparation boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Bend's public staged reader with a stored body and records reads of its FK and tangle inputs.
 * @evidence contracts/development/testing.md#independent-expectations Segment lengths come from canonical rest joints, the refused wrist's distance from their sum, and the fallback from the independent hang preset.
 */
export async function test_motions_compose_bend_lazy_clearance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const middle: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftLowerArm]!;
  const wrist: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftHand]!;
  const upper: number = AutoMovieEngineVector3.distance(shoulder, middle);
  const forearm: number = AutoMovieEngineVector3.distance(middle, wrist);
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const first: IAutoMovieVector3 = {
    x: shoulder.x + 0.2,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.25,
  };
  const second: IAutoMovieVector3 = { ...first, z: first.z + 0.001 };
  const beyond: IAutoMovieVector3 = {
    ...shoulder,
    x: shoulder.x + upper + forearm + 0.001,
  };

  let trunkReads: number = 0;
  let modelReads: number = 0;
  const counted: IAutoMovieMotionHumanBody = {
    ...body,
    get tangle(): IAutoMovieMotionHumanBody["tangle"] {
      ++modelReads;
      return body.tangle;
    },
    poseResolution: {
      ...body.poseResolution,
      resolveMap(pose: IAutoMoviePose): IAutoMovieResolvedBones {
        ++trunkReads;
        return body.poseResolution.resolveMap(pose);
      },
    },
  };
  const solve = AutoMovieMotionHumanBend.prepareSolveAt({
    body: counted,
    side: "left",
    fallback: "hang",
  })({ posture });
  const preparedModelReads: number = modelReads;
  TestValidator.equals("binding places the trunk once", trunkReads, 1);
  TestValidator.predicate(
    "preparation reads the model",
    preparedModelReads > 0,
  );
  const points: readonly IAutoMovieVector3[] = [first, second, beyond];
  const elbows: readonly IAutoMovieVector3[] = points.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => solve({ point }),
  );
  TestValidator.predicate(
    "each admitted elbow lies on its own wrist circle",
    [first, second].every(
      (point: IAutoMovieVector3, i: number): boolean =>
        nclose(AutoMovieEngineVector3.distance(shoulder, elbows[i]!), upper, 1e-6) &&
        nclose(AutoMovieEngineVector3.distance(elbows[i]!, point), forearm, 1e-6),
    ),
  );
  TestValidator.predicate(
    "the wrist beyond extension takes the hanging preset",
    vclose(
      elbows[2]!,
      AutoMovieMotionHumanBend.prepareHang(body, "left")(posture),
      1e-9,
    ),
  );
  const copies: readonly IAutoMovieVector3[] = elbows.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
  );
  elbows[0]!.x += 1;
  elbows[2]!.x += 1;
  TestValidator.predicate(
    "revisiting a wrist and its fallback returns their original values",
    vclose(solve({ point: beyond }), copies[2]!, 1e-9) &&
      vclose(solve({ point: first }), copies[0]!, 1e-9),
  );
  TestValidator.equals("wrist reads reuse the trunk placement", trunkReads, 1);
  TestValidator.equals(
    "no rebuilding clearance per wrist",
    modelReads,
    preparedModelReads,
  );
}
