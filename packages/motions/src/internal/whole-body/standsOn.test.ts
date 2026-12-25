import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { STAGE_START } from "../test/staging/STAGE_START";
import { standsOn } from "./standsOn";

describe("Standing places over supporting parts", (): void => {
  test("massOver places the body centre of mass directly over a single support with open height", (): void => {
    const { massOver } = standsOn({ body: "a", stood: STAGE_START });
    const placing = massOver({ leftSole: 1 });
    assert.deepEqual(placing.frame, { type: "mass", bodies: ["a"] });
    assert.deepEqual(placing.in, facing(onPart("a", "leftSole")));
    assert.deepEqual(placing.place, { x: 0, z: 0 });
    assert.equal(Object.hasOwn(placing.place ?? {}, "y"), false);
  });

  test("massOver blends multiple supporting parts with a between frame", (): void => {
    const { massOver } = standsOn({ body: "a", stood: STAGE_START });
    const placing = massOver({ leftSole: 0.7, rightFootTop: 0.3 });
    assert.deepEqual(placing.in, {
      type: "between",
      members: [
        { frame: facing(onPart("a", "leftSole")), weight: 0.7 },
        { frame: facing(onPart("a", "rightFootTop")), weight: 0.3 },
      ],
    });
    assert.deepEqual(placing.place, { x: 0, z: 0 });
  });

  test("massOver includes carried bodies when stated and respects remapped body names", (): void => {
    const { massOver } = standsOn({ body: { id: "bot", names: { leftSole: "footL" } }, stood: STAGE_START });
    assert.deepEqual(massOver({ leftSole: 1 }, ["bar", "pack"]).frame, { type: "mass", bodies: ["bot", "bar", "pack"] });
    assert.deepEqual(massOver({ leftSole: 1 }, []).frame, { type: "mass", bodies: ["bot"] });
    assert.deepEqual(massOver({ leftSole: 1 }).in, facing({ type: "body", body: "bot", frame: "footL" }));
  });
});
