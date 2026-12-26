import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { createFilmResponseStage } from "./createFilmResponseStage";
import { disposeFilmResponseStage } from "./disposeFilmResponseStage";
import { prepareFilmResponseTargets } from "./prepareFilmResponseTargets";
import { prepareFilmSampleSumTargets } from "./prepareFilmSampleSumTargets";

test("attempts every release in nested glare, grade, sample and medium groups", () => {
  const stage = createFilmResponseStage();
  const targets = prepareFilmResponseTargets(stage, 96, 200, {
    ev100: 0, toneMapping: "none",
    glare: { strength: 1, kernels: [{ deviation: 0.05, weight: 1 }] },
    look: {
      input: "picture",
      curves: { size: 2, values: [0, 0, 0, 1, 1, 1] },
      lattice: { size: 2, values: Array.from({ length: 24 }, (_, i) => i / 24) },
    },
  });
  const sum = prepareFilmSampleSumTargets(stage.sum, 96, 200);
  stage.medium.target = new THREE.WebGLRenderTarget(96, 200);
  const retired: string[] = [];
  const causes: Error[] = [];
  function record(name: string, fails = false): () => void {
    const cause = new Error(name);
    if (fails) causes.push(cause);
    return () => {
      retired.push(name);
      if (fails) throw cause;
    };
  }
  targets.pyramid[0]!.addEventListener("dispose", record("level", true));
  targets.kernels[0]!.across.addEventListener("dispose", record("across"));
  targets.kernels[0]!.output.addEventListener("dispose", record("output", true));
  targets.spread!.addEventListener("dispose", record("spread"));
  stage.look!.curves!.addEventListener("dispose", record("curves", true));
  stage.look!.lattice!.addEventListener("dispose", record("lattice"));
  sum[0].addEventListener("dispose", record("sum0", true));
  sum[1].addEventListener("dispose", record("sum1"));
  stage.sum.quad.geometry.addEventListener("dispose", record("sum quad"));
  stage.medium.target.addEventListener("dispose", record("march", true));
  stage.medium.copy.addEventListener("dispose", record("copy"));
  stage.final.addEventListener("dispose", record("final", true));
  stage.quad.geometry.addEventListener("dispose", record("quad"));
  let errors: unknown[] = [];
  try {
    disposeFilmResponseStage(stage);
  } catch (error) {
    errors = error instanceof AggregateError ? error.errors : [error];
  }
  assert.deepEqual({ retired, failures: errors.map((error) => causes.findIndex((cause) => cause === error)) }, {
    retired: ["level", "across", "output", "spread", "curves", "lattice", "sum0",
      "sum1", "sum quad", "march", "copy", "final", "quad"],
    failures: [0, 1, 2, 3, 4, 5],
  });
  assert.equal(stage.targets, null);
  assert.equal(stage.look, null);
  assert.equal(stage.sum.sums, null);
  assert.equal(stage.medium.target, null);
});

test("detaches a failed glare allocation before changing levels a second time", () => {
  const stage = createFilmResponseStage();
  const prepare = (deviation: number) => prepareFilmResponseTargets(stage, 64, 200, {
    ev100: 0, toneMapping: "none", glare: { strength: 1, kernels: [{ deviation, weight: 1 }] },
  });
  const narrow = prepare(0.05);
  let releases = 0;
  const fault = new Error("release");
  narrow.spread!.addEventListener("dispose", () => {
    if (++releases === 1) throw fault;
  });
  assert.throws(() => prepare(0.2), (error: unknown) => error === fault);
  const wide = prepare(0.2);
  assert.equal(wide.linear, narrow.linear);
  disposeFilmResponseStage(stage);
  assert.equal(releases, 1);
});
