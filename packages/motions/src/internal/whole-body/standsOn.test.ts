import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { STAGE_START } from "../test/staging/STAGE_START";
import { standsOn } from "./standsOn";

describe("Standing places over supporting parts", (): void => {
  test("hipsOver places the body root directly over a single support with open height", (): void => {
    const { hipsOver } = standsOn({ body: "a", stood: STAGE_START });
    const placing = hipsOver({ leftSole: 1 });
    assert.deepEqual(placing.frame, onPart("a"));
    assert.deepEqual(placing.in, facing(onPart("a", "leftSole")));
    assert.deepEqual(placing.place, { x: 0, z: 0 });
    assert.equal(Object.hasOwn(placing.place ?? {}, "y"), false);
  });

  test("hipsOver blends multiple supporting parts with a between frame", (): void => {
    const { hipsOver } = standsOn({ body: "a", stood: STAGE_START });
    const placing = hipsOver({ leftSole: 0.7, rightFootTop: 0.3 });
    assert.deepEqual(placing.in, {
      type: "between",
      members: [
        { frame: facing(onPart("a", "leftSole")), weight: 0.7 },
        { frame: facing(onPart("a", "rightFootTop")), weight: 0.3 },
      ],
    });
    assert.deepEqual(placing.place, { x: 0, z: 0 });
  });

  test("hipsOver uses the body root frame and respects remapped body part names", (): void => {
    const { hipsOver } = standsOn({ body: { id: "bot", names: { leftSole: "footL" } }, stood: STAGE_START });
    assert.deepEqual(hipsOver({ leftSole: 1 }).frame, { type: "body", body: "bot" });
    assert.deepEqual(hipsOver({ leftSole: 1 }).in, facing({ type: "body", body: "bot", frame: "footL" }));
  });
});
