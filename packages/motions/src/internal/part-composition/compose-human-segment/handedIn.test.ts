import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IReleased } from "./IReleased";
import { handedIn } from "./handedIn";

test("handedIn", async (t) => {
  const earlier: IReleased = { index: 0, entryTime: 0, end: 1, channels: ["leftArm"] };
  const entry = {
    pose: {
      joints: [
        {
          bone: "leftLowerArm" as const,
          flexion: 30,
          abduction: null,
          twist: null,
        },
        {
          bone: "rightLowerArm" as const,
          flexion: 10,
          abduction: null,
          twist: 5,
        },
      ],
    },
  };
  const overlay = {
    index: 1,
    entryTime: 1,
    end: 2,
    channels: ["leftArm" as const],
    context: { entry },
  };

  await t.test("hands in the entry joints an earlier overlay ending there covers", () => {
    const joints = handedIn([earlier, overlay], overlay);
    assert.deepEqual(joints[AutoMovieEngineBoneIndex.leftLowerArm], [30, 0, 0]);
    assert.equal(joints[AutoMovieEngineBoneIndex.rightLowerArm], undefined);
  });

  await t.test("hands in nothing from an overlay that ends elsewhere or shares no channel", () => {
    const apart: IReleased = { ...earlier, end: 0.5 };
    const other: IReleased = { ...earlier, channels: ["rightLeg"] };
    assert.deepEqual(handedIn([apart, overlay], overlay), []);
    assert.deepEqual(handedIn([other, overlay], overlay), []);
  });

  await t.test("hands nothing to the first overlay or one that never plays", () => {
    assert.deepEqual(handedIn([earlier], { ...overlay, index: 0 }), []);
    assert.deepEqual(handedIn([earlier], { ...overlay, end: 1 }), []);
  });
});
