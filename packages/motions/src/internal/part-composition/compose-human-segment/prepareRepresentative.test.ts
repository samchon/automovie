import type { IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareRepresentative } from "./prepareRepresentative";

test("prepareRepresentative", async (t) => {
  // An action entered at 1 s that lasts 2 s and holds still from 0.5 s to
  // 1.5 s of its own clock.
  const still: IAutoMovieMotionHumanPreparedPosture = {
    type: "posture",
    name: "stand",
    slot: 0,
    over: false,
    channels: [],
    driven: [],
    start: 0,
    end: Infinity,
    still: { start: 0.5, end: 1.5 },
    read: (): never => {
      throw new Error("the representative reads no posture");
    },
  };
  const motion = { tracks: [still], end: 2, limits: [] };
  const segment = {
    offset: 1,
    entryTime: 1,
    transition: undefined,
    anchors: undefined,
    motion,
  };
  const joined = { tracks: [still], inputs: [] };

  await t.test("represents a still second by the window's first and a late one by the end", () => {
    const at = prepareRepresentative(true, segment, joined);
    assert.equal(at(1.2), 1.2);
    assert.equal(at(1.5), 1.5);
    assert.equal(at(2), 1.5);
    assert.equal(at(2.25), 1.5);
    assert.equal(at(2.5), 2.5);
    assert.equal(at(3.5), 3);
  });

  await t.test("represents every second by itself while anything else moves the pose", () => {
    const at = prepareRepresentative(false, segment, joined);
    for (const t of [1.2, 2, 3.5]) assert.equal(at(t), t);
  });

  await t.test("represents nothing before a transition has decayed", () => {
    const at = prepareRepresentative(
      true,
      { ...segment, transition: { kind: "inertialize", duration: 1, cut: 1 } },
      joined,
    );
    assert.equal(at(2.25), 2.25);
    assert.equal(at(3.5), 3);
  });

  await t.test("holds no still window that anchors or joint limits shape", () => {
    const anchored = prepareRepresentative(
      true,
      { ...segment, anchors: () => ({ carried: {} }) },
      joined,
    );
    assert.equal(anchored(2), 2);
    const limited = prepareRepresentative(
      true,
      {
        ...segment,
        motion: { ...motion, limits: [{ start: 0, end: 2, joints: {} }] },
      },
      joined,
    );
    assert.equal(limited(2), 2);
    assert.equal(limited(3.5), 3);
  });
});
