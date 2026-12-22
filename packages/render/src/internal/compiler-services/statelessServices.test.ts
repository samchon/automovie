import assert from "node:assert/strict";
import { test } from "vitest";

import { statelessFilm } from "./statelessFilm";
import { statelessModel } from "./statelessModel";
import { statelessMotion } from "./statelessMotion";

test("reuses one zero-capacity stateless compiler across repeated film, model and motion reads", (): void => {
  const filmA = statelessFilm();
  const filmB = statelessFilm();
  const modelA = statelessModel();
  const modelB = statelessModel();
  const motionA = statelessMotion();
  const motionB = statelessMotion();

  assert.equal(filmA, filmB);
  assert.equal(modelA, modelB);
  assert.equal(motionA, motionB);
  assert.equal(typeof modelA.prepareSkinContact, "function");

  const rate24 = filmA.clock.rate(24);
  const rateNtsc = filmB.clock.rate([24000, 1001]);
  assert.ok(rate24.success && rateNtsc.success);
  assert.equal(filmA.clock.frameCount(0.5, rate24.value, "exact").value, 12);
  assert.equal(filmB.clock.seconds(9, rateNtsc.value).value, 9009 / 24000);

  const graded = filmA.occlusion({
    framing: "possible",
    witnesses: { blocked: 2, clear: 7 },
  });
  assert.ok(graded.success && graded.value.status === "witnesses");
  assert.deepEqual(graded.value.samples, { blocked: 2, clear: 7 });

  const cropped = filmB.crop({ left: 0.1, right: 0.9, top: 0.2, bottom: 0.8 });
  assert.ok(cropped.success);
  assert.equal(cropped.value.whole, false);

  const expression = motionA.author.expression({
    expression: { preset: "happy", intensity: 0.5, blendshapes: null },
    visemeTargets: false,
  });
  assert.ok(expression.success);
  assert.ok(motionB.audit.inspection.scene !== undefined);
});
