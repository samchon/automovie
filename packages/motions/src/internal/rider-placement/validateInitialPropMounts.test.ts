import type { IAutoMovieMotionHumanProp, IAutoMovieRigidTransform } from "@automovie/interface";

import { softPanel } from "../../../../../tooling/test-runner/src/support/engine/softPanel";
import { testAffordance } from "../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { validateInitialPropMounts } from "./validateInitialPropMounts";

/** No offset. */
const AT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A rigid prop at the origin with the named points and, when given, a mount. */
function prop(
  subject: string,
  points: IAutoMovieMotionHumanProp["affordances"],
  mounted?: IAutoMovieMotionHumanProp.IMounted,
): IAutoMovieMotionHumanProp {
  return {
    subject,
    frame: AT,
    points: {},
    affordances: points,
    ...(mounted === undefined ? {} : { mounted }),
  };
}

/** A rack with a peg and a shelf. */
const RACK: IAutoMovieMotionHumanProp = prop("rack", [
  testAffordance("peg", "hook", { x: 0, y: 1, z: 0 }),
  testAffordance("shelf", "surface", { x: 0, y: 0.5, z: 0 }),
]);

/** A holder with a rim socket, mounted when given. */
function holder(subject: string, mounted?: IAutoMovieMotionHumanProp.IMounted): IAutoMovieMotionHumanProp {
  return prop(subject, [testAffordance("rim", "socket", { x: 0, y: 0.1, z: 0 })], mounted);
}

const CUP: IAutoMovieMotionHumanProp = holder("cup", { prop: "rack", point: "peg", offset: AT });

/** The refusal a call throws. */
function refusal(task: () => void): AutoMovieMotionHumanRefusal {
  try {
    task();
  } catch (error) {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    return error;
  }
  assert.fail("expected a refusal");
}

describe("validateInitialPropMounts", () => {
  test("admits a two-level chain through a prop's own socket and an unmounted prop", () => {
    assert.doesNotThrow(() =>
      validateInitialPropMounts([RACK, CUP, holder("lid", { prop: "cup", point: "rim", offset: AT }), holder("spare")]),
    );
  });

  test("refuses a chain that returns, naming its path", () => {
    const refused = refusal(() =>
      validateInitialPropMounts([
        holder("a", { prop: "b", point: "rim", offset: AT }),
        holder("b", { prop: "a", point: "rim", offset: AT }),
      ]),
    );
    assert.equal(refused.axis, "props.a.mounted");
    assert.deepEqual(refused.value, ["a", "b", "a"]);
  });

  test("refuses a mounted prop with another placement authority, on its mount", () => {
    for (const change of [
      { fixed: true },
      { worn: { subject: "actor", bone: "head" as const, offset: AT } },
      { soft: softPanel({ columns: 2, rows: 2 }) },
      { motion: (): IAutoMovieRigidTransform => AT },
    ])
      assert.equal(refusal(() => validateInitialPropMounts([RACK, { ...CUP, ...change }])).axis, "props.cup.mounted");
  });

  test("refuses a mount on a missing prop or an undeclared affordance, on that field", () => {
    assert.equal(
      refusal(() => validateInitialPropMounts([holder("cup", { prop: "shelf", point: "peg", offset: AT })])).axis,
      "props.cup.mounted.prop",
    );
    assert.equal(
      refusal(() => validateInitialPropMounts([RACK, holder("cup", { prop: "rack", point: "hook", offset: AT })])).axis,
      "props.cup.mounted.point",
    );
  });

  test("refuses an offset whose rotation is not a unit quaternion", () => {
    const offset: IAutoMovieRigidTransform = { ...AT, rotation: { x: 0, y: 0, z: 0, w: 2 } };
    assert.equal(
      refusal(() => validateInitialPropMounts([RACK, holder("cup", { prop: "rack", point: "peg", offset })])).axis,
      "props.cup.mounted.offset",
    );
  });
});
