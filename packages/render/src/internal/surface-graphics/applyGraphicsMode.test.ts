import * as THREE from "three";

import type { IAutoMovieRenderModeHandle } from "../../scene/IAutoMovieRenderModeHandle";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applyGraphicsMode } from "./applyGraphicsMode";
import { SURFACE_GRAPHIC_KEY } from "./SURFACE_GRAPHIC_KEY";

function scene(): [THREE.Scene, THREE.Mesh, THREE.Mesh, THREE.Mesh] {
  const stage: THREE.Scene = new THREE.Scene();
  stage.background = new THREE.Color(0.5, 0.5, 0.5);
  const graphic: THREE.Group = new THREE.Group();
  graphic.userData[SURFACE_GRAPHIC_KEY] = true;
  const lettering: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial());
  graphic.add(lettering);
  const body: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  const glass: THREE.Mesh = new THREE.Mesh(
    new THREE.SphereGeometry(),
    new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.25, side: THREE.DoubleSide }),
  );
  stage.add(graphic, body, glass);
  return [stage, lettering, body, glass];
}

describe("applyGraphicsMode", (): void => {
  test("keeps the graphics' materials, holds everything else out by depth alone and drops the background", (): void => {
    const [stage, lettering, body] = scene();
    const own: THREE.Material | THREE.Material[] = lettering.material;
    const handle: IAutoMovieRenderModeHandle = applyGraphicsMode(stage);
    assert.deepEqual([handle.mode, handle.semantic, stage.background], ["graphics", null, null]);
    assert.equal(lettering.material, own);
    const holdout: THREE.Material | THREE.Material[] = body.material;
    assert.ok(holdout instanceof THREE.MeshBasicMaterial);
    assert.deepEqual([holdout.colorWrite, holdout.depthWrite], [false, true]);
  });

  test("holds out a blended material below full opacity by only its opacity, writing no depth", (): void => {
    const [stage, , , glass] = scene();
    applyGraphicsMode(stage);
    const holdout: THREE.Material | THREE.Material[] = glass.material;
    assert.ok(holdout instanceof THREE.MeshBasicMaterial);
    // dst·(1 - opacity) for colour and alpha alike: the stored colour scales, the coverage drops.
    assert.deepEqual(
      [holdout.opacity, holdout.depthWrite, holdout.side, holdout.blending, holdout.blendSrc, holdout.blendDst, holdout.blendSrcAlpha, holdout.blendDstAlpha],
      [0.25, false, THREE.DoubleSide, THREE.CustomBlending, THREE.ZeroFactor, THREE.OneMinusSrcAlphaFactor, THREE.ZeroFactor, THREE.OneMinusSrcAlphaFactor],
    );
  });

  test("restores every material and the background, once", (): void => {
    const [stage, , body, glass] = scene();
    const background: THREE.Scene["background"] = stage.background;
    const materials: (THREE.Material | THREE.Material[])[] = [body.material, glass.material];
    const handle: IAutoMovieRenderModeHandle = applyGraphicsMode(stage);
    handle.restore();
    assert.deepEqual([stage.background, body.material, glass.material], [background, ...materials]);
    stage.background = null;
    handle.restore();
    assert.equal(stage.background, null);
  });
});
