import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameTrack } from "./sameTrack";

test("matches tracks with the same cues in the same order", () => {
  assert.equal(sameTrack([{ name: "a", time: 1 }, { name: "b", time: 2 }], [{ name: "a", time: 1 }, { name: "b", time: 2 }]), true);
  assert.equal(sameTrack([], []), true);
});

test("tells apart a renamed, moved, reordered or missing cue", () => {
  const track = [{ name: "a", time: 1 }, { name: "b", time: 2 }];
  assert.equal(sameTrack(track, [{ name: "a", time: 1 }, { name: "c", time: 2 }]), false);
  assert.equal(sameTrack(track, [{ name: "a", time: 1 }, { name: "b", time: 2.5 }]), false);
  assert.equal(sameTrack(track, [{ name: "b", time: 2 }, { name: "a", time: 1 }]), false);
  assert.equal(sameTrack(track, [{ name: "a", time: 1 }]), false);
});
