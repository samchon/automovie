import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
} from "@automovie/interface";
import {
  AutoMovieRenderDrawPlacement,
  type IAutoMovieRenderInspectionHandle,
} from "../../index";
import * as THREE from "three";

import { InspectionScene } from "../test/render/InspectionScene";
import { singleMaterial } from "../test/render/singleMaterial";

/**
 * The draw inspection, with the contact and support kinds declared, admits
 * `marks=contact,support/*` at a frame that has none. At a frame of two clamped
 * contact arrows and one support shortfall, `contact` selects both arrows under
 * their clamp label and the shortfall counts under its flag entry. Seeking back
 * to the first frame clears both, and returning draws them again.
 */
test("draws force marks by the declared kinds and follows a seek back and forth", async (): Promise<void> => {
  function arrow(
    path: string,
    kind: string,
    label: string,
    vectors: number[],
    flagged: boolean,
  ): IAutoMovieMark {
    return {
      path, kind, label, flagged, color: 0xffffff, anchor: null,
      shape: { type: "arrows", origins: [0, 0, 0], vectors },
    };
  }
  const clamped: string = "contact force clamped at 0.1 m (at least 100 N)";
  const falling: IAutoMovieMark[] = [];
  const contact: IAutoMovieMark[] = [
    arrow("ball/contact", "contact/clamped", clamped, [0, 0.1, 0], false),
    arrow("floor/contact", "contact/clamped", clamped, [0, -0.1, 0], false),
    arrow("ball/support", "support/allocated", "support force", [0.005, 0.05, 0], false),
    arrow("ball/support", "support/shortfall", "support force shortfall", [0.095, 0, 0], true),
  ];
  const scene: THREE.Scene = new THREE.Scene();
  const ball: THREE.Mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.1),
    new THREE.MeshBasicMaterial(),
  );
  ball.name = "ball";
  scene.add(ball);
  let active: IAutoMovieRenderInspectionHandle | null = null;
  try {
    const counts: number[][] = [];
    for (const marks of [falling, contact, falling, contact]) {
      active = await AutoMovieRenderDrawPlacement.replaceInspection({
        previous: active,
        scene,
        request: InspectionScene.ask({ marks: ["contact", "support/*"] }),
        markKinds: [
          "contact",
          "contact/clamped",
          "support/allocated",
          "support/shortfall",
        ],
        place: async (): Promise<readonly IAutoMovieMark[]> => {
          scene.updateMatrixWorld(true);
          return marks;
        },
      });
      const legend: readonly IAutoMovieInspectionLegendEntry[] = active.legend;
      counts.push(
        [clamped, "support force shortfall (flagged)"].map(
          (label: string): number =>
            legend.find(
              (entry: IAutoMovieInspectionLegendEntry): boolean =>
                entry.label === label,
            )?.count ?? 0,
        ),
      );
    }
    assert.deepEqual(counts, [[0, 0], [2, 1], [0, 0], [2, 1]]);
  } finally {
    active?.restore();
    ball.geometry.dispose();
    singleMaterial(ball.material).dispose();
  }
});
