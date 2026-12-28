import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRenderNode } from "../../index";

describe("AutoMovieRenderNode", (): void => {
  test("builds stable node names and drawable descriptors across unrelated identifiers", (): void => {
    assert.equal(AutoMovieRenderNode.autoMovieFlameNodeName("torch", "tip"), "flame:torch/tip");
    assert.equal(AutoMovieRenderNode.autoMovieFlameNodeName("hearth", "ember"), "flame:hearth/ember");

    assert.equal(AutoMovieRenderNode.autoMovieEffectNodeName("alley", "rain"), "effect:alley:rain");
    assert.equal(AutoMovieRenderNode.autoMovieEffectNodeName("ridge", "dust"), "effect:ridge:dust");

    assert.equal(AutoMovieRenderNode.autoMovieFluidSurfaceNodeName("pond"), "fluid:pond");
    assert.equal(AutoMovieRenderNode.autoMovieFluidSurfaceNodeName("canal-north"), "fluid:canal-north");

    assert.equal(AutoMovieRenderNode.autoMoviePopulationNodeName("guard"), "population:guard");

    assert.equal(AutoMovieRenderNode.autoMovieSurfaceGraphicNodeName("billboard", "front"), "surface-graphic:billboard/front");
    assert.equal(AutoMovieRenderNode.autoMovieSurfaceGraphicNodeName("clock", "dial"), "surface-graphic:clock/dial");

    assert.deepEqual(AutoMovieRenderNode.flame({ id: "pilot", node: "burner" }), {
      id: "flame:burner/pilot",
      kind: "flame",
      label: null,
      owner: "node:burner",
      nodes: ["flame:burner/pilot"],
    });
    assert.deepEqual(AutoMovieRenderNode.flame({ id: "flare", node: "chimney" }), {
      id: "flame:chimney/flare",
      kind: "flame",
      label: null,
      owner: "node:chimney",
      nodes: ["flame:chimney/flare"],
    });

    assert.deepEqual(AutoMovieRenderNode.surfaceGraphic({ node: "tablet", surface: "glass" }), {
      id: "surface-graphic:tablet/glass",
      kind: "surface-graphic",
      label: null,
      owner: "node:tablet",
      nodes: ["surface-graphic:tablet/glass"],
    });
    assert.deepEqual(AutoMovieRenderNode.surfaceGraphic({ node: "signpost", surface: "plaque" }), {
      id: "surface-graphic:signpost/plaque",
      kind: "surface-graphic",
      label: null,
      owner: "node:signpost",
      nodes: ["surface-graphic:signpost/plaque"],
    });

    assert.deepEqual(AutoMovieRenderNode.effect({ id: "sparks", zone: "forge", kind: "metal sparks" }), {
      id: "effect:sparks",
      kind: "effect",
      label: "metal sparks",
      owner: null,
      nodes: ["effect:forge:sparks"],
    });
    assert.deepEqual(AutoMovieRenderNode.effect({ id: "mist", zone: "harbor", kind: "sea spray" }), {
      id: "effect:mist",
      kind: "effect",
      label: "sea spray",
      owner: null,
      nodes: ["effect:harbor:mist"],
    });
  });
});
