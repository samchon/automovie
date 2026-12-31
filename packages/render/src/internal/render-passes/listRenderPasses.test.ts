import type { IAutoMovieInspectionPass } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { applyRenderInspection } from "../inspection-identity/applyRenderInspection";
import { overrideRenderModeMaterials } from "../render-modes/overrideRenderModeMaterials";
import { InspectionScene } from "../test/render/InspectionScene";
import { RENDER_PASSES } from "./RENDER_PASSES";
import { describeRenderPasses } from "./describeRenderPasses";
import { findRenderPass } from "./findRenderPass";
import { listRenderPasses } from "./listRenderPasses";

describe("listRenderPasses", (): void => {
  /** A pass that draws every surface in the colour of its limit. */
  function speed(id: string): IAutoMovieRenderPass {
    return {
      id,
      label: "Speed",
      description: "Speed of each part.",
      parameters: [
        { type: "number", id: "limit", label: "White at", unit: "m/s", minimum: 0, default: 10 },
      ],
      apply: (
        scene: THREE.Scene,
        values: IAutoMovieInspectionPass.IValues,
      ): IAutoMovieRenderModeHandle =>
        overrideRenderModeMaterials(scene, id, (): THREE.Material =>
          new THREE.MeshBasicMaterial({ color: Number(values.limit) }),
        ),
    };
  }

  test("Index placed steps and render passes before matching diagnostic ranges", (): void => {
    const counts = [8, 16].map((size) => {
      let reads = 0;
      const own = Array.from({ length: size }, (_, at) => ({
        ...speed("base"),
        get id(): string { ++reads; return `custom.${at}`; },
      }));
      const result = listRenderPasses(own);
      const count = reads;
      for (const [i, pass] of own.entries()) assert.equal(result[RENDER_PASSES.length + i], pass);
      assert.throws(() => listRenderPasses([...own, own[0]!]), /id of another pass/u);
      return count;
    });
    assert.deepEqual(counts, [8, 16]);
  });

  test("checks a list again only when it holds other passes", (): void => {
    let reads: number = 0;
    const counted = (id: string): IAutoMovieRenderPass => ({
      ...speed("base"),
      get id(): string {
        ++reads;
        return id;
      },
    });
    const own: IAutoMovieRenderPass[] = [counted("custom.a"), counted("custom.b")];
    const first = listRenderPasses(own);
    reads = 0;
    assert.equal(listRenderPasses(own), first);
    assert.equal(reads, 0);
    assert.ok(Object.isFrozen(first));

    own[1] = counted("custom.c");
    const changed = listRenderPasses(own);
    assert.deepEqual(changed.slice(RENDER_PASSES.length), own);
    assert.equal(findRenderPass("custom.c", own), own[1]);
    assert.throws(() => findRenderPass("custom.b", own), /"custom.b" is not one of /u);
    own.push(counted("depth"));
    for (let time: number = 0; time < 2; ++time)
      assert.throws(() => listRenderPasses(own), /"depth" has the id of another pass/u);
  });

  test("adds the subject's passes after the built-in ones and describes them as data", (): void => {
    const own: IAutoMovieRenderPass = speed("speed");
    assert.deepEqual(listRenderPasses([own]), [...RENDER_PASSES, own]);
    assert.deepEqual(describeRenderPasses([own]).at(-1), {
      id: "speed",
      label: "Speed",
      description: "Speed of each part.",
      colors: false,
      parameters: own.parameters,
    });
  });

  test("refuses an id that another pass or a request key has, or that no request can hold", (): void => {
    assert.throws((): unknown => listRenderPasses([speed("depth")]), /"depth" has the id of another pass/u);
    assert.throws((): unknown => listRenderPasses([speed("a"), speed("a")]), /"a" has the id of another pass/u);
    assert.throws((): unknown => listRenderPasses([speed("views")]), /"views" has the name of a request key/u);
    assert.throws((): unknown => listRenderPasses([speed("a,b")]), /"a,b" needs an id/u);
  });

  test("draws a scene in a subject's pass with the request's settings and puts it back", (): void => {
    const hero: THREE.Mesh = InspectionScene.quad("hero");
    const own: THREE.Material | THREE.Material[] = hero.material;
    const handle: IAutoMovieRenderInspectionHandle = applyRenderInspection({
      scene: InspectionScene.scene(hero),
      request: InspectionScene.ask({ shade: "speed", settings: { speed: "25" } }),
      passes: [speed("speed")],
    });
    assert.ok(hero.material instanceof THREE.MeshBasicMaterial);
    assert.equal(hero.material.color.getHex(), 25);
    handle.restore();
    assert.equal(hero.material, own);
  });

  test("refuses a pass or a setting the subject does not have before the scene changes", (): void => {
    const hero: THREE.Mesh = InspectionScene.quad("hero");
    const own: THREE.Material | THREE.Material[] = hero.material;
    const scene: THREE.Scene = InspectionScene.scene(hero);
    assert.throws(
      (): unknown => applyRenderInspection({ scene, request: InspectionScene.ask({ shade: "speed" }) }),
      /Inspection shade "speed" is not one of beauty, depth, /u,
    );
    assert.throws(
      (): unknown =>
        applyRenderInspection({
          scene,
          request: InspectionScene.ask({ shade: "speed", settings: { speed: "-1" } }),
          passes: [speed("speed")],
        }),
      /speed limit "-1" is not a number in m\/s of at least 0/u,
    );
    assert.equal(hero.material, own);
  });
});
