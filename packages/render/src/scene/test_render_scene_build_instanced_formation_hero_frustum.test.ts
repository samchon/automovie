import { AutoMovieEnginePopulationRuntime } from "@automovie/engine";
import { AutoMovieRenderFormation } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import { Group, PerspectiveCamera } from "three";

import { createFormationShadowInputs } from "../../../../tooling/test-runner/src/support/render/createFormationShadowInputs";

/**
 * Cull placed heroes against each frame's resolved camera and cropped lens.
 *
 * Scenarios:
 *
 * 1. Both promoted actors stand inside an uncropped forward camera.
 * 2. A right-half delivery view keeps only the right actor.
 * 3. A camera turning away hides both actors. Seeking back with the whole view
 *    restores both and discards the prior camera's culling planes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names two placed actors, the half-width gate, camera rotation and reverse seeking.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the ordinary instanced formation and reads each supplied hero object's visibility and the native hero count after camera updates.
 * @evidence contracts/development/testing.md#independent-expectations At ten metres the 60-degree square gate spans both two-metre lateral offsets. The cropped gate admits only positive x. The two actors are behind the near plane after the camera turns away.
 */
export function test_render_scene_build_instanced_formation_hero_frustum(): void {
  const input = createFormationShadowInputs(2, false);
  input.formation =
    AutoMovieEnginePopulationRuntime.materializeCompiledFormation({
      formation: {
        id: "two-heroes",
        model: "box",
        count: 2,
        layout: {
          kind: "line",
          files: 2,
          ranks: 1,
          spacing: { lateral: 4, depth: 1 },
        },
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        seed: 7,
        capabilities: [],
        heroOverrides: [
          { slot: 0, actor: "left" },
          { slot: 1, actor: "right" },
        ],
      },
      projectionRadii: new Map([["box", 0.1]]),
    });
  const left: Group = new Group();
  left.position.set(-2, 0, 0);
  const right: Group = new Group();
  right.position.set(2, 0, 0);
  input.heroObjects = new Map([
    ["left", left],
    ["right", right],
  ]);
  const runtime = AutoMovieRenderFormation.buildInstancedFormation(input);
  const camera: PerspectiveCamera = new PerspectiveCamera(60, 1, 0.1, 20);
  camera.position.z = 10;
  const visible = (): [boolean, boolean, number] => [
    left.visible,
    right.visible,
    runtime.stats.visible.hero,
  ];
  try {
    camera.lookAt(0, 0, 0);
    runtime.update(camera, 720, 0);
    TestValidator.equals("both heroes fit the uncropped frame", visible(), [
      true,
      true,
      2,
    ]);
    camera.setViewOffset(720, 720, 360, 0, 360, 720);
    runtime.update(camera, 720, 1);
    TestValidator.equals("right half excludes the left hero", visible(), [
      false,
      true,
      1,
    ]);
    camera.lookAt(0, 0, 20);
    runtime.update(camera, 720, 2);
    TestValidator.equals("camera turning away hides both heroes", visible(), [
      false,
      false,
      0,
    ]);
    camera.clearViewOffset();
    camera.lookAt(0, 0, 0);
    runtime.update(camera, 720, 0);
    TestValidator.equals("reverse seek uses the restored camera", visible(), [
      true,
      true,
      2,
    ]);
  } finally {
    runtime.dispose();
  }
}
