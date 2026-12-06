import type {
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { sidedDrives } from "./sidedDrives";

test("sidedDrives", async (t) => {
  function joint(
    bone: "leftLowerArm" | "rightHand" | "head",
  ): IAutoMovieMotionHumanPreparedTrack {
    return {
      type: "joint",
      bone,
      start: 0,
      end: 1,
      angles: { times: [0], width: 3, degree: 0, coefficients: [0, 0, 0] },
      blend: "replace",
    };
  }
  function grip(
    part: "leftHand" | "rightFoot",
  ): IAutoMovieMotionHumanPreparedContact {
    return { part, kind: "grip", start: 0, end: 1, support: { kind: "ground" } };
  }

  await t.test("drives the hand whose arm or hand a track writes", () => {
    assert.deepEqual(
      sidedDrives({ motion: prepareHumanPart({ tracks: [joint("leftLowerArm")] }) }),
      { left: true, right: false },
    );
    assert.deepEqual(
      sidedDrives({ motion: prepareHumanPart({ tracks: [joint("rightHand")] }) }),
      { left: false, right: true },
    );
  });

  await t.test("drives the hand a contact holds, and neither for other parts", () => {
    assert.deepEqual(
      sidedDrives({ motion: prepareHumanPart({ contacts: [grip("leftHand")] }) }),
      { left: true, right: false },
    );
    assert.deepEqual(
      sidedDrives({
        motion: prepareHumanPart({ tracks: [joint("head")], contacts: [grip("rightFoot")] }),
      }),
      { left: false, right: false },
    );
  });
});
