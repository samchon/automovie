import type { IAutoMovieMotionHumanActionContext, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareReferenceFrameAt } from "./prepareReferenceFrameAt";

describe("prepareReferenceFrameAt", () => {
  test("keeps a fixed world target's authored transform at every second, unread from the context", () => {
    const transform: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const at = prepareReferenceFrameAt({} as IAutoMovieMotionHumanActionContext, {
      target: { type: "world", transform },
    });
    assert.equal(at(0), transform);
    assert.equal(at(7.5), transform);
  });
});
