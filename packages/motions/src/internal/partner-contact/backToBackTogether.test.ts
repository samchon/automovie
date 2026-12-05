import { assert, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IBackToBackContactWindow } from "./IBackToBackContactWindow";
import { backToBackTogether } from "./backToBackTogether";

const frame: number = 1 / 24;
const offset: number = 0.001;
const mine: IBackToBackContactWindow = { ready: 0, relax: 4 * frame };

test("admits one frame of onset and release mismatch", (): void => {
  backToBackTogether(
    mine,
    { ready: frame, relax: 3 * frame },
    "partner-lean",
    0.4,
  );
  backToBackTogether(
    { ready: 0, relax: 3 * frame },
    mine,
    "partner-lean",
    0.4,
  );
});

test("refuses a partner who starts late or stops bearing early", (): void => {
  expectRefusal({ ready: frame + offset, relax: mine.relax }, "with", "partner-lean");
  expectRefusal({ ready: 0, relax: 3 * frame - offset }, "with", "partner-lean");
});

test("reports the active hold only when the partner can bear it", (): void => {
  const relax: number = mine.relax + frame + offset;
  expectRefusal({ ready: 0, relax }, "hold", 0.4);
  expectRefusal({ ready: frame + offset, relax }, "with", "partner-lean");
});

function expectRefusal(
  partner: IBackToBackContactWindow,
  axis: "with" | "hold",
  value: string | number,
): void {
  assert.throws(
    (): void => backToBackTogether(mine, partner, "partner-lean", 0.4),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, axis);
      assert.equal(error.value, value);
      return true;
    },
  );
}
