import type { IAutoMovieInspectionPass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { applyRenderInspection } from "../inspection-identity/applyRenderInspection";
import { blendsTransition } from "../draw-session/blendsTransition";
import { InspectionScene } from "../test/render/InspectionScene";
import { AutoMovieRenderPass } from "../../scene/viewer/AutoMovieRenderPass";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { CLAY_PASS } from "./CLAY_PASS";
import { RENDER_PASSES } from "./RENDER_PASSES";
import { describeRenderPasses } from "./describeRenderPasses";
import { findRenderPass } from "./findRenderPass";
import { prepareRenderPasses } from "./prepareRenderPasses";

function extra(id: string): IAutoMovieRenderPass {
  return {
    ...CLAY_PASS,
    id,
    label: "Extra",
    description: "An extra pass.",
    traits: { layers: "blend" },
  };
}

const TONE: IAutoMovieInspectionPass.INumber = {
  type: "number",
  id: "tone",
  label: "Tone",
  unit: "",
  minimum: 0,
  default: 0,
};

describe("prepareRenderPasses", (): void => {
  test("orders built-ins, replaces a widened built-in in place, appends own passes and indexes positions", (): void => {
    let seen: IAutoMovieInspectionPass.IValues | undefined;
    const widened: IAutoMovieRenderPass = {
      ...CLAY_PASS,
      widens: true,
      parameters: [TONE],
      apply: (scene, values) => {
        seen = values;
        return CLAY_PASS.apply(scene, values);
      },
    };
    const own: IAutoMovieRenderPass[] = [extra("z"), widened, extra("a")];
    const prepared = prepareRenderPasses(own);
    assert.equal(prepared.passes.length, RENDER_PASSES.length + 2);
    const clayIndex: number = RENDER_PASSES.indexOf(CLAY_PASS);
    assert.equal(prepared.passes[clayIndex], widened);
    assert.equal(prepared.passes[RENDER_PASSES.length], own[0]);
    assert.equal(prepared.passes[RENDER_PASSES.length + 1], own[2]);
    assert.equal(prepared.positions.get("clay"), clayIndex);
    assert.equal(prepared.positions.get("z"), RENDER_PASSES.length);
    assert.equal(prepared.positions.get("a"), RENDER_PASSES.length + 1);
    assert.equal(prepared.positions.size, prepared.passes.length);
    for (const [id, at] of prepared.positions)
      assert.equal(prepared.passes[at]?.id, id);
    assert.deepEqual(prepared.own, own);
    assert.notEqual(prepared.own, own);
    assert.equal(Object.isFrozen(prepared.passes), true);

    // An empty own list keeps the original built-in list, not a frozen copy.
    const empty = prepareRenderPasses();
    assert.equal(empty.passes, RENDER_PASSES);
    assert.equal(empty.positions.size, RENDER_PASSES.length);

    // Consumers see the widened pass at its built-in position.
    assert.equal(findRenderPass("clay", [widened]), widened);
    assert.equal(AutoMovieRenderPass.list([widened])[clayIndex], widened);
    const described = describeRenderPasses([widened]);
    assert.equal(described.length, RENDER_PASSES.length);
    assert.deepEqual(described[clayIndex]?.parameters, [TONE]);
    assert.equal(blendsTransition(InspectionScene.ask({ shade: "clay" }), [widened]), true);
    const topmost: IAutoMovieRenderPass = {
      ...CLAY_PASS,
      widens: true,
      traits: { layers: "topmost" },
    };
    assert.equal(blendsTransition(InspectionScene.ask({ shade: "clay" })), true);
    assert.equal(
      blendsTransition(InspectionScene.ask({ shade: "clay" }), [topmost]),
      false,
    );

    // applyRenderInspection uses the widened pass and its request settings.
    const hero = InspectionScene.quad("hero");
    const ownMaterial = hero.material;
    const handle = applyRenderInspection({
      scene: InspectionScene.scene(hero),
      request: InspectionScene.ask({ shade: "clay", settings: { clay: "25" } }),
      passes: [widened],
    });
    assert.equal(Number(seen?.tone), 25);
    handle.restore();
    assert.equal(hero.material, ownMaterial);
  });

  test("caches by own list contents and revalidates replaced, reordered, extended and equal fresh lists", (): void => {
    let reads: number = 0;
    const counted = (id: string): IAutoMovieRenderPass => ({
      ...CLAY_PASS,
      get id(): string {
        ++reads;
        return id;
      },
    });
    const a = counted("custom.a");
    const b = counted("custom.b");
    const own: IAutoMovieRenderPass[] = [a, b];
    const first = prepareRenderPasses(own);
    reads = 0;
    assert.equal(prepareRenderPasses(own), first);
    assert.equal(reads, 0);

    // A fresh array with the same passes revalidates.
    assert.deepEqual(prepareRenderPasses([a, b]).passes, first.passes);
    assert.ok(reads > 0);
    reads = 0;

    // Reordering the cached array itself revalidates, changes positions and leaves the earlier snapshot intact.
    [own[0], own[1]] = [own[1]!, own[0]!];
    const reordered = prepareRenderPasses(own);
    assert.notEqual(reordered, first);
    assert.equal(reordered.passes[RENDER_PASSES.length], b);
    assert.equal(reordered.passes[RENDER_PASSES.length + 1], a);
    assert.equal(reordered.positions.get("custom.b"), RENDER_PASSES.length);
    assert.equal(reordered.positions.get("custom.a"), RENDER_PASSES.length + 1);
    assert.equal(first.passes[RENDER_PASSES.length], a);
    assert.equal(first.passes[RENDER_PASSES.length + 1], b);
    assert.ok(reads > 0);
    reads = 0;

    // Replacing an element in the same array revalidates.
    own[1] = counted("custom.c");
    const replaced = prepareRenderPasses(own);
    assert.equal(replaced.passes[RENDER_PASSES.length + 1], own[1]);
    assert.ok(reads > 0);

    // Extending with a duplicate throws the same error every time.
    own.push(counted("clay"));
    for (let attempt = 0; attempt < 2; ++attempt)
      assert.throws(
        () => prepareRenderPasses(own),
        /"clay" has the id of another pass/u,
      );
  });
});
