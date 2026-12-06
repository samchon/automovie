import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { formOf } from "./formOf";

test("gives each display its own length", () => {
  const lengths = Object.fromEntries(
    (["laugh", "sigh", "yawn", "cough", "sneeze", "shiver", "sob", "weep", "gasp"] as const).map(
      (kind) => [kind, formOf(kind).length],
    ),
  );
  assert.deepEqual(lengths, {
    laugh: 1.5,
    sigh: 3.5,
    yawn: 6,
    cough: 1.7,
    sneeze: 2,
    shiver: 2,
    sob: 4,
    weep: 6,
    gasp: 1.5,
  });
});

test("requires a sneeze to outlast its burst after the build, and a gasp its rise", () => {
  // A 0.1 s burst after a build of 70 % of the display.
  assert.equal(formOf("sneeze").least, 0.1 / (1 - 0.7));
  assert.equal(formOf("gasp").least, 0.25);
  for (const kind of ["laugh", "sigh", "yawn", "cough", "shiver", "sob", "weep"] as const)
    assert.equal(formOf(kind).least, 0);
});
