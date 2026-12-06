import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanTrunkPoseTwistRoom } from "../trunk-pose/prepareHumanTrunkPoseTwistRoom";
import { prepareAuthoredHumanTrunkTurn } from "./prepareAuthoredHumanTrunkTurn";

describe("prepareAuthoredHumanTrunkTurn", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // A trained performer standing facing +Z, over a reach's phases.
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.4,
  });
  const turn = (degrees: number, righting?: boolean): IAutoMovieMotionHumanPreparedPart =>
    prepareAuthoredHumanTrunkTurn(context, {
      phases,
      start: "start",
      end: "end",
      by: { type: "yaw", degrees },
      ...(righting === undefined ? {} : { righting }),
    });
  const bones = (part: IAutoMovieMotionHumanPreparedPart): string[] =>
    part.tracks.map((track) => (track.type === "joint" ? track.bone : track.type));

  test("adds joint tracks on the lumbar and thoracic joints only", () => {
    const part: IAutoMovieMotionHumanPreparedPart = turn(20);
    assert.deepEqual(bones(part), ["spine", "chest"]);
    // A turn declares no contact and claims nothing of the base beneath.
    assert.deepEqual([part.contacts, part.claims], [[], []]);
    assert.deepEqual(
      part.defaults.map((use) => use.key),
      ["trunk.twist.lumbar", "trunk.twist.thoracic"],
    );
  });

  test("adds the neck and the head when righting", () => {
    assert.deepEqual(bones(turn(20, true)), ["spine", "chest", "neck", "head"]);
  });

  test("refuses a yaw past the joints' summed room with that room on its side", () => {
    const room = prepareHumanTrunkPoseTwistRoom(body, { lumbar: 0.4, thoracic: 0.6, cervical: 0 });
    for (const sign of [1, -1]) {
      const total: number = room(context.entry.posture, sign);
      assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () => turn(sign * 0.95 * total)), null);
      const error = captureRefusal(AutoMovieMotionHumanRefusal, () => turn(sign * 1.05 * total));
      assert.ok(error !== null && error.kind === "parameter" && error.axis === "by.degrees");
      assert.ok(error.feasible?.kind === "range");
      const bound: number = sign > 0 ? error.feasible.maximum! : -error.feasible.minimum!;
      assert.ok(nclose(bound, total, 1e-9));
    }
  });
});
