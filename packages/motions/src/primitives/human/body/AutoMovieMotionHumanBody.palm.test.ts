import { AutoMovieGeometryPhysics, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { MOTION_HUMAN_PEOPLE } from "../../../internal/test/people/MOTION_HUMAN_PEOPLE";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.palm.test.ts",
  line: 14,
  column: 3,
};

describe("palm and grip sockets", (): void => {
  test("places each palm and grip socket on the carrying hand across the boundary population", (): void => {
    const compiler = motionSession();
    const local: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    for (const [name, person] of Object.entries(MOTION_HUMAN_PEOPLE)) {
      const human: IAutoMovieHumanInput = {
        type: "human",
        id: name,
        location,
        parameters: person.params,
      };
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
  });
});
