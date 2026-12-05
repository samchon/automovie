import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../test/src/support/unit";
import {
  AutoMovieRenderInspectionOverlay,
  type IAutoMovieRenderInspectionDiagnosticOverlay,
} from "../index";

test("A kept witness overlay moves its cubes in place while their colours repeat", (): void => {
  /** The lowest x the drawn overlay reaches, or zero when nothing is drawn. */
  function firstStart(object: THREE.Object3D | undefined): number {
    return object === undefined
      ? 0
      : new THREE.Box3().setFromObject(object).min.x;
  }

  /** One placed sample at 1 s with a collision finding per point. */
  function packet(
    points: { x: number; confidence: "confirmed" | "candidate" }[],
  ): IAutoMovieInspectionDiagnostics {
    return {
      scope: "s",
      time: { filmTime: 1 },
      coverage: [],
      findings: points.map(
        (
          point: { x: number; confidence: "confirmed" | "candidate" },
          index: number,
        ): IAutoMovieInspectionDiagnostics.IFinding => ({
          check: "collision",
          key: `k${index}`,
          code: "scene-penetration",
          paths: [`a${index}`],
          category: "error",
          confidence: point.confidence,
          message: "Overlap.",
          witness: { point: { x: point.x, y: 0, z: 0 } },
        }),
      ),
    };
  }

  const scene: THREE.Scene = new THREE.Scene();
  const overlay: IAutoMovieRenderInspectionDiagnosticOverlay =
    AutoMovieRenderInspectionOverlay.createDiagnosticOverlay();
  const seen: { object: THREE.Object3D | undefined; start: number }[] = [];
  function draw(
    points: { x: number; confidence: "confirmed" | "candidate" }[],
  ): IAutoMovieInspectionLegendEntry[] {
    return overlay.render({
      scene,
      diagnostics: packet(points),
      width: 640,
      height: 360,
      stroke: 2,
      render: (): void => {
        const object: THREE.Object3D | undefined = scene.children.at(-1);
        seen.push({ object, start: firstStart(object) });
      },
    });
  }

  // Moved in place.
  draw([{ x: 1, confidence: "confirmed" }]);
  assert.deepEqual(scene.children.length, 0, "detached after the first");
  draw([{ x: 2, confidence: "confirmed" }]);
  assert.equal(
    seen[0]!.object !== undefined &&
      seen[1]!.object === seen[0]!.object &&
      Math.abs(seen[0]!.start - (1 - 0.025)) < 1e-6 &&
      Math.abs(seen[1]!.start - (2 - 0.025)) < 1e-6 &&
      scene.children.length === 0,
    true,
    "the same cubes move to the new witness and leave the scene",
  );

  // Rebuilt for another colour sequence.
  const legend: IAutoMovieInspectionLegendEntry[] = draw([
    { x: 2, confidence: "confirmed" },
    { x: 3, confidence: "candidate" },
  ]);
  assert.equal(
    seen[2]!.object !== seen[1]!.object &&
      legend
        .map(
          (entry: IAutoMovieInspectionLegendEntry): string =>
            `${entry.color}:${entry.count}`,
        )
        .join() === `${0xff0000}:1,${0xe6a300}:1`,
    true,
    "an added witness rebuilds the cubes with both legend entries",
  );

  // Nothing located.
  assert.deepEqual(draw([]), [], "no witness, no legend");
  overlay.dispose();
  overlay.dispose();
  assert.deepEqual(scene.children.length, 0, "nothing stays attached");
});
