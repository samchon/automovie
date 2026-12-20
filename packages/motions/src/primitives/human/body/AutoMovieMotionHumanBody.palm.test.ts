import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import { AutoMovieGeometryPhysics, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";

import { analyticHuman } from "../../../internal/test/motions/analyticHuman";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { MOTION_HUMAN_PEOPLE } from "../../../internal/test/people/MOTION_HUMAN_PEOPLE";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.palm.test.ts",
  line: 16,
  column: 3,
};

describe("palm and grip sockets", (): void => {
  test("places each palm and grip socket on the carrying hand across the boundary population and reuses cached reads", (): void => {
    const work: IAutoMovieCompilerExecution[] = [];
    const compiler = new AutoMovieCompiler({ observe: (event) => work.push(event) });
    onTestFinished(() => compiler.close());
    const local: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    for (const [name, person] of Object.entries(MOTION_HUMAN_PEOPLE)) {
      const human: IAutoMovieHumanInput = analyticHuman({ id: name, location, person });
      const solidsResult = compiler.model.product(human, { type: "solids" });
      if (!solidsResult.success) assert.fail(JSON.stringify(solidsResult.errors));
      for (const side of ["Left", "Right"] as const) {
        const palmResult = compiler.model.product(human, { type: "humanoidSite", site: `palm${side}` });
        const gripResult = compiler.model.product(human, { type: "humanoidSite", site: `grip${side}` });
        if (!palmResult.success) assert.fail(JSON.stringify(palmResult.errors));
        if (!gripResult.success) assert.fail(JSON.stringify(gripResult.errors));
        const palm = palmResult.value;
        const grip = gripResult.value;
        const bone = side === "Left" ? "leftHand" : "rightHand";
        assert.equal(palm.bone, bone);
        assert.equal(grip.bone, bone);
        assert.ok(palm.normal.y < -0.5, `${name} ${side} palm normal faces down`);
        assert.ok(grip.normal.y < -0.9, `${name} ${side} grip normal faces down`);
        assert.ok(grip.forward.z > 0.9, `${name} ${side} grip forward faces +Z`);

        const shapes = solidsResult.value[bone];
        assert.ok(shapes !== undefined && shapes.length > 0, `${name} ${bone} solids`);
        let furthest: number = -Infinity;
        for (const shape of shapes) {
          const support: IAutoMovieVector3 =
            AutoMovieGeometryPhysics.preparePhysicalShapeSupport(shape)(local, palm.normal);
          furthest = Math.max(furthest, AutoMovieGeometryVector3.dot(support, palm.normal));
        }
        assert.ok(Number.isFinite(furthest));
      }
    }

    const average = analyticHuman({ id: "m-average", location, person: MOTION_HUMAN_PEOPLE["m-average"] });
    work.length = 0;
    const repeated = compiler.model.product(average, { type: "humanoidSite", site: "palmLeft" });
    if (!repeated.success) assert.fail(JSON.stringify(repeated.errors));
    assert.equal(
      work.filter(({ type, name }) => type === "execute" && name === "human.humanoidSite").length,
      0,
    );
    assert.ok(work.some(({ type, name }) => type === "reuse" && name === "human.humanoidSite"));
  });

  test("refuses palm and grip sockets when wrist radius, finger roots or attribution are absent", (): void => {
    const compiler = motionSession();
    const base = analyticHuman.observations();
    const missingWrist = analyticHuman({
      id: "missing-wrist",
      location,
      observations: base.map((row) =>
        row.joint === "leftHand" ? { ...row, wristRadius: undefined } : row,
      ),
    });
    assert.equal(compiler.model.product(missingWrist, { type: "humanoidSite", site: "palmLeft" }).success, false);
    assert.equal(compiler.model.product(missingWrist, { type: "humanoidSite", site: "gripLeft" }).success, false);
    assert.equal(compiler.model.product(missingWrist, { type: "humanoidSite", site: "palmRight" }).success, true);

    const missingKnuckle = analyticHuman({
      id: "missing-knuckle",
      location,
      observations: base.filter((row) => row.joint !== "rightLittleProximal"),
    });
    assert.equal(compiler.model.product(missingKnuckle, { type: "humanoidSite", site: "palmRight" }).success, false);
    assert.equal(compiler.model.product(missingKnuckle, { type: "humanoidSite", site: "palmLeft" }).success, true);

    const unattributed = analyticHuman({
      id: "unattributed-hand",
      location,
      observations: base.map((row) =>
        row.joint === "leftHand" ? { ...row, source: " " } : row,
      ),
    });
    assert.equal(compiler.model.product(unattributed, { type: "humanoidSite", site: "palmLeft" }).success, false);
  });
});
