import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { CLAY_PASS } from "../render-passes/CLAY_PASS";
import { InspectionScene } from "../test/render/InspectionScene";
import { blendsTransition } from "./blendsTransition";

test("mixes the shots of a transition by what the pass states and nothing else asked", (): void => {
  const own: IAutoMovieRenderPass = {
    ...CLAY_PASS,
    id: "plaster",
    traits: { layers: "blend" },
  };
  assert.equal(blendsTransition(InspectionScene.ask({})), true);
  assert.equal(blendsTransition(InspectionScene.ask({ shade: "clay" })), true);
  assert.equal(blendsTransition(InspectionScene.ask({ shade: "mask" })), false);
  assert.equal(
    blendsTransition(InspectionScene.ask({ shade: "clay", hide: ["hero"] })),
    false,
  );
  const plaster: ReturnType<typeof InspectionScene.ask> = InspectionScene.ask({
    shade: "plaster",
  });
  assert.equal(blendsTransition(plaster, [own]), true);
  assert.equal(blendsTransition(plaster), false);
});
