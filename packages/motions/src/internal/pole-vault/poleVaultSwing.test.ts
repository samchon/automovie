import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IPoleVaultSwingProps } from "./IPoleVaultSwingProps";
import { judgePoleVaultSwingGrip } from "./judgePoleVaultSwingGrip";
import { poleVaultSwing } from "./poleVaultSwing";

const VERTICAL: IPoleVaultSwingProps = {
  radius: { forward: 0, up: 1 },
  velocity: { forward: 0, up: -0.2 },
  mass: 1,
  buckling: 1,
  gravity: 0,
  upright: 0,
  run: 6,
};

test("loads a vertical grip at the common stiffness and releases at full chord", () => {
  assert.deepEqual(judgePoleVaultSwingGrip(VERTICAL), { failure: null });
  const swing = poleVaultSwing(VERTICAL);
  // The plant loses 0.002 J at 1 N and 250 N/m, leaving 0.018 J for 1 kg.
  assert.ok(Math.abs(swing.at(0).velocity.up + Math.sqrt(0.036)) < 1e-12);
  assert.ok(swing.end > 0);
  assert.ok(Math.abs(swing.at(swing.end).position.up - 1) < 1e-12);
});

test("rejects an outward candidate and attributes it to the requested run", () => {
  const outward: IPoleVaultSwingProps = {
    ...VERTICAL,
    velocity: { forward: 0, up: 0.2 },
  };
  const trial = judgePoleVaultSwingGrip(outward);
  assert.ok(trial.failure?.includes("away from the pivot"));
  assert.throws(
    () => poleVaultSwing(outward),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "base" &&
      error.axis === "run" &&
      error.value === 6 &&
      error.reason.includes("away from the pivot"),
  );
});
