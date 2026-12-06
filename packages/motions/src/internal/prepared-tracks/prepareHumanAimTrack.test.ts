import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanAimTrackKeys } from "./IHumanAimTrackKeys";
import { prepareHumanAimTrack } from "./prepareHumanAimTrack";

const KEYS: IHumanAimTrackKeys = {
  start: 0,
  end: 2,
  input: "partner",
  bones: ["neck", "head"],
  weights: [0.4, 1],
  axis: { x: 0, y: 0, z: 1 },
};

test("pairs each bone with its weight, the aimed bone last at full weight", () => {
  const aim = prepareHumanAimTrack(KEYS);
  assert.equal(aim.type, "aim");
  assert.equal(aim.input, "partner");
  assert.deepEqual(aim.chain, [
    { bone: "neck", weight: 0.4 },
    { bone: "head", weight: 1 },
  ]);
  assert.deepEqual(aim.axis, { x: 0, y: 0, z: 1 });
  assert.equal("point" in aim, false);
  assert.deepEqual(prepareHumanAimTrack({ ...KEYS, point: { x: 0, y: 0.1, z: 0 } }).point, { x: 0, y: 0.1, z: 0 });
});

test("refuses weights that miss a bone, end short of 1 or leave [0, 1]", () => {
  for (const weights of [[1], [0.4, 0.8], [-0.1, 1], [1.2, 1]])
    assert.throws(
      () => prepareHumanAimTrack({ ...KEYS, weights }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === "weights",
    );
  // The ends of the range are admitted.
  assert.equal(prepareHumanAimTrack({ ...KEYS, weights: [0, 1] }).chain[0]!.weight, 0);
});
