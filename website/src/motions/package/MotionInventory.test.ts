import assert from "node:assert/strict";
import { test } from "node:test";

import type { IAutoMovieMotionHumanRest } from "@automovie/interface";

import { MotionInventory } from "@automovie/gallery/compute";

void test("thinking binds the rest template with an authored hold and fixed hand placements", () => {
  const thinking = MotionInventory.templates.get("thinking");
  const rest = MotionInventory.templates.get("rest");
  assert.ok(thinking);
  assert.ok(rest);

  const authored = { hold: 1.5 } satisfies Pick<
    IAutoMovieMotionHumanRest.IParams,
    "hold"
  >;
  const playing = thinking.bind(authored, "thought");

  assert.equal(playing.name, "thinking");
  assert.equal(playing.anchor, "thought");
  assert.equal(playing.template, rest.bind(authored).template);
  assert.deepEqual(playing.params, {
    hold: 1.5,
    left: "elbowSupport",
    right: "chinRest",
  } satisfies IAutoMovieMotionHumanRest.IParams);
  assert.deepEqual(authored, { hold: 1.5 });
});
