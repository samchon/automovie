import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieRenderSceneLayout,
  AutoMovieRenderThreeKind,
} from "../../index";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import * as THREE from "three";

/**
 * Generating-line display preserves declared geometry and owns its resources.
 *
 * Scenarios:
 *
 * 1. Closed and open generating lines retain point order and share one owned
 *    material.
 * 2. Repeated disposal emits each native disposal event once.
 * 3. Duplicate identities refuse; exceeding `maxPoints` draws up to the budget
 *    and records a `"construction-point-budget"` draw fault.
 */
test("builds a construction's curves, members and labels as drawn lines and meshes", async (): Promise<void> => {
  const lines: Parameters<typeof AutoMovieRenderSceneLayout.buildConstruction>[0]["lines"] = [
    {
      id: "section",
      closed: true,
      points: [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ],
    },
    {
      id: "guide",
      closed: false,
      points: [
        [0, 0, 0],
        [0, 0, 1],
      ],
    },
  ];
  const result: ReturnType<typeof AutoMovieRenderSceneLayout.buildConstruction> =
    AutoMovieRenderSceneLayout.buildConstruction({
      lines,
      options: { color: 0xff9900, maxPoints: 5 },
    });
  assert.deepEqual(readDrawFaults(result.object), []);
  const [section, guide]: (THREE.Object3D | undefined)[] =
    result.object.children;
  if (
    section === undefined ||
    guide === undefined ||
    !AutoMovieRenderThreeKind.isLine(section) ||
    !AutoMovieRenderThreeKind.isLine(guide)
  )
    throw new Error("Expected a section and a guide line");
  assert.ok(section.type === "LineLoop" && guide.type !== "LineLoop",
  );
  assert.deepEqual(Array.from(section.geometry.getAttribute("position").array),
    [0, 0, 0, 1, 0, 0, 0, 1, 0],
  );
  assert.ok(section.material === guide.material,
  );
  const material: THREE.Material | THREE.Material[] = section.material;
  if (!AutoMovieRenderThreeKind.isMaterial(material))
    throw new Error("Expected one line material");
  let disposals: number = 0;
  section.geometry.addEventListener("dispose", (): void => {
    disposals++;
  });
  guide.geometry.addEventListener("dispose", (): void => {
    disposals++;
  });
  material.addEventListener("dispose", (): void => {
    disposals++;
  });
  await result.dispose();
  await result.dispose();
  assert.deepEqual(disposals, 3);
  const variants: {
    id: string;
    closed: boolean;
    points: [number, number, number][];
  }[][] = [
    [
      {
        id: "same",
        closed: false,
        points: [
          [0, 0, 0],
          [1, 0, 0],
        ],
      },
      {
        id: "same",
        closed: false,
        points: [
          [0, 0, 0],
          [1, 0, 0],
        ],
      },
    ],
  ];
  /** Whether an error is the builder's own refusal; any other error is a crash. */
  const refusal =
    (message: string) =>
    (error: unknown): boolean =>
      error instanceof Error && error.message === message;
  for (const invalid of variants)
    assert.throws(
      (): unknown =>
        AutoMovieRenderSceneLayout.buildConstruction({
          lines: invalid,
          options: { color: 0, maxPoints: 5 },
        }),
      refusal("Construction lines need unique identities and enough ordered points"),
    );

  // Exceeding maxPoints draws up to the budget and reports the omitted remainder as a draw fault.
  const clipped: ReturnType<typeof AutoMovieRenderSceneLayout.buildConstruction> =
    AutoMovieRenderSceneLayout.buildConstruction({
      lines,
      options: { color: 0x3366cc, maxPoints: 4 },
    });
  try {
    assert.equal(clipped.object.children.length, 1);
    assert.equal(clipped.object.children[0]?.name, "section");
    assert.deepEqual(
      readDrawFaults(clipped.object).map(({ code }): string => code),
      ["construction-point-budget"],
    );
  } finally {
    await clipped.dispose();
  }
});

test("draws a multi-segment 3D frame up to maxPoints and reports truncated points as a draw fault", async (): Promise<void> => {
  const frame: ReturnType<typeof AutoMovieRenderSceneLayout.buildConstruction> =
    AutoMovieRenderSceneLayout.buildConstruction({
      lines: [
        {
          id: "ridge",
          closed: false,
          points: [
            [-2, 0, -1],
            [-1, 1.5, 0],
            [0, 2, 0.5],
            [1, 1.5, 0],
            [2, 0, -1],
            [2, 0, 1],
          ],
        },
        {
          id: "base-ring",
          closed: true,
          points: [
            [-2, 0, -1],
            [2, 0, -1],
            [2, 0, 1],
            [-2, 0, 1],
          ],
        },
      ],
      options: { color: 0x22aa88, maxPoints: 4 },
    });
  try {
    assert.equal(frame.object.children.length, 1);
    const [ridge]: (THREE.Object3D | undefined)[] = frame.object.children;
    assert.ok(ridge !== undefined && AutoMovieRenderThreeKind.isLine(ridge));
    assert.equal(ridge.name, "ridge");
    assert.equal(ridge.geometry.getAttribute("position").count, 4);
    assert.deepEqual(
      readDrawFaults(frame.object).map(({ code }): string => code),
      ["construction-point-budget"],
    );
  } finally {
    await frame.dispose();
  }
});
