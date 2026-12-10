import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieInspectionDiagnostics as Diagnostics,
  IAutoMovieInspectionLegendEntry,
} from "@automovie/interface";
import * as THREE from "three";

import { createInspectionDiagnosticOverlay } from "./createInspectionDiagnosticOverlay";

describe("createInspectionDiagnosticOverlay", (): void => {
  /** Float32 vertex storage of a centre plus half a 5 cm side, metres. */
  const VERTEX_TOLERANCE: number = 1e-6;

  interface IWitness {
    x: number;
    confidence?: Diagnostics.IFinding["confidence"];
    category?: Diagnostics.IFinding["category"];
    filmTime?: number;
    located?: false;
  }

  /** A sample at 1 s with one collision finding per witness. */
  function packet(witnesses: IWitness[]): Diagnostics {
    return {
      scope: "s",
      time: { filmTime: 1 },
      coverage: [],
      findings: witnesses.map((witness: IWitness, index: number): Diagnostics.IFinding => ({
        check: "collision",
        key: `k${index}`,
        code: "scene-penetration",
        paths: [`a${index}`],
        category: witness.category ?? "error",
        confidence: witness.confidence ?? "confirmed",
        message: "Overlap.",
        witness: {
          ...(witness.located === false ? {} : { point: { x: witness.x, y: 0, z: 0 } }),
          ...(witness.filmTime === undefined ? {} : { time: { filmTime: witness.filmTime } }),
        },
      })),
    };
  }

  /** Draws through one overlay and records the object attached during each render. */
  function harness() {
    const scene: THREE.Scene = new THREE.Scene();
    const overlay = createInspectionDiagnosticOverlay();
    const seen: (THREE.Object3D | undefined)[] = [];
    const draw = (witnesses: IWitness[], stroke: number = 2): IAutoMovieInspectionLegendEntry[] =>
      overlay.render({
        scene,
        diagnostics: packet(witnesses),
        width: 640,
        height: 360,
        stroke,
        render: (): void => {
          seen.push(scene.children.at(-1));
        },
      });
    return { scene, overlay, seen, draw };
  }

  function left(object: THREE.Object3D | undefined): number {
    assert.ok(object !== undefined);
    return new THREE.Box3().setFromObject(object).min.x;
  }

  test("moves the kept cubes in place while the colour sequence and stroke repeat", (): void => {
    const { scene, seen, draw } = harness();
    draw([{ x: 1 }]);
    assert.ok(Math.abs(left(seen[0]) - 0.975) <= VERTEX_TOLERANCE);
    draw([{ x: 2 }]);
    assert.equal(seen[1], seen[0]);
    assert.ok(Math.abs(left(seen[1]) - 1.975) <= VERTEX_TOLERANCE);
    // Attached only for the caller's render.
    assert.equal(scene.children.length, 0);
  });

  test("rebuilds for another colour sequence or stroke and releases the old cubes", (): void => {
    const { seen, draw } = harness();
    draw([{ x: 2 }]);
    const disposed: string[] = [];
    const [first] = seen;
    assert.ok(first !== undefined);
    first.traverse((object: THREE.Object3D): void => {
      if (object instanceof THREE.Mesh)
        object.geometry.addEventListener("dispose", (): void => {
          disposed.push("first");
        });
    });
    const legend: IAutoMovieInspectionLegendEntry[] = draw([{ x: 2 }, { x: 3, confidence: "candidate" }]);
    assert.notEqual(seen[1], seen[0]);
    assert.ok(disposed.length > 0);
    assert.deepEqual(legend, [
      { label: "production error", color: 0xff0000, count: 1 },
      { label: "possible production error", color: 0xe6a300, count: 1 },
    ]);
    draw([{ x: 2 }, { x: 3, confidence: "candidate" }], 3);
    assert.notEqual(seen[2], seen[1]);
  });

  test("draws located errors and warnings of the sample's own time", (): void => {
    const { seen, draw } = harness();
    const legend: IAutoMovieInspectionLegendEntry[] = draw([
      { x: 1, category: "warning" },
      { x: 2, located: false },
      { x: 3, filmTime: 2 },
      { x: 4, filmTime: 1 },
    ]);
    assert.deepEqual(legend, [
      { label: "production error", color: 0xff0000, count: 1 },
      { label: "production warning", color: 0xe6a300, count: 1 },
    ]);
    const group: THREE.Object3D | undefined = seen[0];
    assert.ok(group !== undefined);
    const bounds: THREE.Box3 = new THREE.Box3().setFromObject(group);
    assert.ok(Math.abs(bounds.min.x - 0.975) <= VERTEX_TOLERANCE);
    assert.ok(Math.abs(bounds.max.x - 4.025) <= VERTEX_TOLERANCE);
  });

  test("renders without attaching anything when no witness is located or findings are empty", (): void => {
    const { scene, seen, draw, overlay } = harness();
    assert.deepEqual(draw([{ x: 1, located: false }]), []);
    assert.deepEqual(seen, [undefined]);
    assert.equal(scene.children.length, 0);
    let rendered: number = 0;
    assert.deepEqual(
      overlay.render({
        scene,
        diagnostics: { scope: "s", time: { filmTime: 1 }, coverage: [], findings: [] },
        width: 640,
        height: 360,
        stroke: 2,
        render: (): void => {
          ++rendered;
        },
      }),
      [],
    );
    assert.equal(rendered, 1);
    assert.equal(scene.children.length, 0);
  });

  test("detaches the overlay when the render throws and disposes idempotently", (): void => {
    const { scene, overlay } = harness();
    assert.throws(
      (): unknown =>
        overlay.render({
          scene,
          diagnostics: packet([{ x: 1 }]),
          width: 640,
          height: 360,
          stroke: 2,
          render: (): never => {
            throw new Error("draw failed");
          },
        }),
      /draw failed/u,
    );
    assert.equal(scene.children.length, 0);
    overlay.dispose();
    overlay.dispose();
  });
});
