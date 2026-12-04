import assert from "node:assert/strict";
import { test } from "node:test";

import { resolveFilmBeautyCompositionImplementation } from "./resolveFilmBeautyCompositionImplementation";

test("keeps the original layer for a full cut and for a fractional fade", () => {
  const cut = { weight: 1, shot: "cut" };
  const direct = resolveFilmBeautyCompositionImplementation([cut]);
  assert.equal(direct.kind, "direct");
  assert.ok(direct.kind === "direct" && direct.layer === cut);

  for (const weight of [0, -0, 0.25]) {
    const shot = { weight, shot: "fade" };
    const fade = resolveFilmBeautyCompositionImplementation([shot]);
    assert.equal(fade.kind, "fade");
    assert.ok(fade.kind === "fade" && fade.layer === shot);
    assert.ok(Object.is(fade.weight, weight));
  }
});

test("retains dissolve order and reads alpha from the incoming layer", () => {
  const outgoing = { weight: 0.75, shot: "outgoing" };
  const incoming = { weight: 0.25, shot: "incoming" };
  const composition = resolveFilmBeautyCompositionImplementation([
    outgoing,
    incoming,
  ]);
  assert.equal(composition.kind, "dissolve");
  assert.ok(composition.kind === "dissolve");
  assert.strictEqual(composition.outgoing, outgoing);
  assert.strictEqual(composition.incoming, incoming);
  assert.equal(composition.alpha, 0.25);

  assert.deepEqual(
    resolveFilmBeautyCompositionImplementation([incoming, outgoing]),
    { kind: "dissolve", outgoing: incoming, incoming: outgoing, alpha: 0.75 },
  );
});

test("refuses unsupported counts, mismatched weights, and invalid endpoints", () => {
  for (const layers of [[], [{ weight: 1 }, { weight: 0 }, { weight: 0 }]])
    assert.throws(
      () => resolveFilmBeautyCompositionImplementation(layers),
      new RegExp(`but received ${layers.length}`),
    );
  assert.throws(
    () => resolveFilmBeautyCompositionImplementation([{ weight: 0.5 }, { weight: 0.25 }]),
    /must sum to one/,
  );
  for (const weight of [
    -Number.MIN_VALUE,
    1 + Number.EPSILON,
    1.5,
    Number.NaN,
    Infinity,
    -Infinity,
  ])
    assert.throws(
      () => resolveFilmBeautyCompositionImplementation([{ weight: 0 }, { weight }]),
      /must be inside \[0, 1\]/,
    );
});
