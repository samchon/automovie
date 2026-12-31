import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieRouteError,
  IAutoMovieRoutePlan,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspection } from "../../index";
import { AutoMovieRenderInspectionOverlay } from "../../scene/inspection/AutoMovieRenderInspectionOverlay";
import { InspectionScene } from "../test/render/InspectionScene";
import { createInspectionDiagnosticOverlay } from "./createInspectionDiagnosticOverlay";

describe("createInspectionDiagnosticOverlay", (): void => {
  /** Float32 vertex storage of a centre, metres. A fill's bounds hold its unopened unit box. */
  const VERTEX_TOLERANCE: number = 1e-6;

  interface IWitness {
    x: number;
    confidence?: IAutoMovieInspectionDiagnostics.IFinding["confidence"];
    category?: IAutoMovieInspectionDiagnostics.IFinding["category"];
    filmTime?: number;
    located?: false;
  }

  /** A sample at 1 s with one collision finding per witness. */
  function packet(witnesses: IWitness[]): IAutoMovieInspectionDiagnostics {
    return {
      scope: "s",
      time: { filmTime: 1 },
      coverage: [],
      findings: witnesses.map((witness: IWitness, index: number): IAutoMovieInspectionDiagnostics.IFinding => ({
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
    assert.ok(Math.abs(left(seen[0]) - 1) <= VERTEX_TOLERANCE);
    draw([{ x: 2 }]);
    assert.equal(seen[1], seen[0]);
    assert.ok(Math.abs(left(seen[1]) - 2) <= VERTEX_TOLERANCE);
    // Attached only for the caller's render.
    assert.equal(scene.children.length, 0);
  });

  test("outlines the part a finding names, for the picture alone", (): void => {
    const { scene, overlay } = harness();
    const [finding] = packet([{ x: 1 }]).findings;
    const sizes: number[] = [];
    function draw(changes: Partial<IAutoMovieInspectionDiagnostics.IFinding>): void {
      overlay.render({
        scene,
        diagnostics: { ...packet([]), findings: [{ ...finding!, ...changes }] },
        width: 640,
        height: 360,
        stroke: 2,
        render: (): void => {
          sizes.push(new THREE.Box3().setFromObject(scene).max.y);
        },
      });
      assert.equal(scene.children.length, 0);
    }
    const part = {
      name: "instance",
      index: 17,
      bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 6, z: 1 } },
    };
    draw({ subjects: [{ path: "herd", part }] });
    draw({ subjects: [{ path: "herd" }] });
    draw({ subjects: [{ path: "herd", part }], witness: { time: { filmTime: 3 } } });
    assert.ok(Math.abs(sizes[0]! - 6) <= VERTEX_TOLERANCE);
    assert.ok(sizes[1]! < 6);
    assert.equal(sizes[2], -Infinity);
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
    assert.ok(Math.abs(bounds.min.x - 1) <= VERTEX_TOLERANCE);
    assert.ok(Math.abs(bounds.max.x - 4) <= VERTEX_TOLERANCE);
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

  test("draws route failures, fallback motion refusals and timed constraint warnings", (): void => {
    function offFloor(kind: "start" | "goal", x: number): IAutoMovieRouteError {
      const point = { x, y: 0, z: 0 };
      return {
        domain: "route", kind, severity: "error",
        path: kind === "start" ? "$input.from" : "$input.to", value: point, location: { point },
        place: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 }, heading: 0 },
        taken: null, limit: "gap", measured: null, bound: 0, solid: null,
        expected: "Ground under every contact",
        reason: "The placement lies outside the floor",
        fix: "Move the placement onto the hall floor",
      };
    }
    const route: IAutoMovieResult<IAutoMovieRoutePlan.IRoute, IAutoMovieRouteError, null> = {
      success: false, value: null, warnings: [],
      errors: [offFloor("start", 2), offFloor("goal", 4)],
    };
    const overlay = AutoMovieRenderInspectionOverlay.createDiagnosticOverlay();
    const scene: THREE.Scene = new THREE.Scene();
    const bounds: THREE.Box3 = new THREE.Box3();
    try {
      assert.deepEqual(overlay.render({
        scene, validation: route, width: 640, height: 360, stroke: 2,
        render: (): void => { bounds.setFromObject(scene); },
      }), [{ label: "production error", color: 0xff0000, count: 2 }]);
      assert.ok(Math.abs(bounds.min.x - 1) <= VERTEX_TOLERANCE);
      assert.ok(Math.abs(bounds.max.x - 5) <= VERTEX_TOLERANCE);
      assert.equal(scene.children.length, 0);
      const warning: IAutoMovieConstraintError = {
        domain: "constraint", kind: "physics", severity: "warning",
        path: "actor.support", value: 0.05, expected: "Full planted support",
        reason: "The heel lifts", fix: "Lower the support target",
        location: { subject: "actor", filmTime: 1, point: { x: 2, y: 0, z: 0 } },
      };
      assert.deepEqual(overlay.render({
        scene, validation: { success: true, value: null, warnings: [warning] }, filmTime: 1,
        width: 640, height: 360, stroke: 2,
        render: (): void => { bounds.setFromObject(scene); },
      }), [{ label: "production warning", color: 0xe6a300, count: 1 }]);
      assert.ok(Math.abs(bounds.min.x - 2) <= VERTEX_TOLERANCE);
      const unlocated: IAutoMovieArchetypeError = {
        domain: "archetype", kind: "parameter", severity: "error",
        path: "measure.width", archetype: "desk", axis: "width", value: -1,
        expected: "A positive width", reason: "The width is negative",
        fix: "Choose a width in range", feasible: null,
      };
      const refusal: IAutoMovieMotionError = {
        domain: "motion", kind: "parameter", severity: "error",
        path: "actor.hand",
        axis: "hand", value: 1, expected: "A reachable grip point",
        reason: "The hand falls short", fix: "Bring the grip within reach",
        feasible: null,
        location: { subject: "actor", filmTime: 1, point: { x: 3, y: 0, z: 0 } },
      };
      assert.deepEqual(overlay.render({
        scene, diagnostics: packet([{ x: 1, confidence: "candidate" }]),
        validation: { success: false, value: { support: "planted" }, errors: [refusal, unlocated], warnings: [
          warning,
          { ...warning, location: { filmTime: 2, point: { x: 6, y: 0, z: 0 } } },
        ] },
        width: 640, height: 360, stroke: 2,
        render: (): void => { bounds.setFromObject(scene); },
      }), [
        { label: "production error", color: 0xff0000, count: 1 },
        { label: "possible production error", color: 0xe6a300, count: 1 },
        { label: "production warning", color: 0xe6a300, count: 1 },
      ]);
      assert.ok(Math.abs(bounds.min.x - 1) <= VERTEX_TOLERANCE);
      assert.ok(Math.abs(bounds.max.x - 4) <= VERTEX_TOLERANCE);
      assert.deepEqual(overlay.render({
        scene, validation: { success: false, value: null, errors: [refusal, unlocated], warnings: [warning] },
        filmTime: 1.5, holdMotionWitnesses: true, width: 640, height: 360, stroke: 2,
        render: (): void => { bounds.setFromObject(scene); },
      }), [{ label: "production error", color: 0xff0000, count: 1 }]);
      assert.ok(Math.abs(bounds.min.x - 2) <= VERTEX_TOLERANCE);
      assert.ok(Math.abs(bounds.max.x - 4) <= VERTEX_TOLERANCE);
    } finally {
      overlay.dispose();
    }
  });

  /**
   * A plan's contact marks and the findings in one picture.
   *
   * Scenarios:
   *
   * 1. Supplied contact marks nobody asks for add nothing to the scene or the
   *    legend.
   * 2. Asked for, they are drawn with a finding in one picture, and the two
   *    legends list the contacts and the error.
   * 3. Every object of the finding, its fill included, draws after the marks even
   *    when the marks are seen through surfaces.
   * 4. The marks and the finding each release what they made once.
   */
  test("draws planned contacts only when asked, under the findings", (): void => {
    const scene: THREE.Scene = InspectionScene.scene();
    const contacts: IAutoMovieMark[] = [
      InspectionScene.mark("a/contact/leftFoot", "plan/contact/foot", 0x0072b2, {
        type: "points",
        points: [0, 0, 0],
      }),
      InspectionScene.mark("a/contact/rightHand", "plan/contact/body", 0x56b4e9, {
        type: "points",
        points: [0, 1, 0],
      }),
    ];
    const silent = AutoMovieRenderInspection.apply({
      scene,
      request: InspectionScene.ask({ xray: true }),
      marks: contacts,
    });
    assert.deepEqual(silent.legend, []);
    assert.deepEqual(InspectionScene.dots(scene), []);
    assert.deepEqual(InspectionScene.strokes(scene), []);
    silent.restore();

    const handle = AutoMovieRenderInspection.apply({
      scene,
      request: InspectionScene.ask({ marks: ["plan/**"], xray: true }),
      marks: contacts,
    });
    const dots: THREE.Points[] = InspectionScene.dots(scene);
    const orders: number[] = dots.map(({ renderOrder }): number => renderOrder);
    assert.ok(orders.length > 0);
    const overlay = createInspectionDiagnosticOverlay();
    const refusal: IAutoMovieMotionError = {
      domain: "motion", kind: "parameter", severity: "error",
      path: "a.rightHand",
      axis: "hand", value: 1, expected: "A reachable hand",
      reason: "The hand falls short", fix: "Stand closer", feasible: null,
      location: { subject: "a", filmTime: 1, point: { x: 0, y: 1, z: 0 } },
    };
    const released: THREE.BufferGeometry[] = [];
    const watched: THREE.BufferGeometry[] = [];
    function watch(geometry: THREE.BufferGeometry): void {
      watched.push(geometry);
      geometry.addEventListener("dispose", (): void => {
        released.push(geometry);
      });
    }
    const errors: IAutoMovieInspectionLegendEntry[] = overlay.render({
      scene,
      validation: { success: false, value: null, errors: [refusal] },
      filmTime: 1,
      width: 640,
      height: 360,
      stroke: 2,
      render: (): void => {
        // The contacts stay in the picture the finding is drawn in.
        assert.deepEqual(InspectionScene.dots(scene), dots);
        const drawn: THREE.Mesh[] = [];
        scene.children.at(-1)!.traverse((object: THREE.Object3D): void => {
          if (object instanceof THREE.Mesh) drawn.push(object);
        });
        // The outline and the fill.
        assert.equal(drawn.length, 2);
        for (const mesh of drawn) {
          assert.ok(mesh.renderOrder > Math.max(...orders));
          watch(mesh.geometry);
        }
      },
    });
    assert.deepEqual([...handle.legend, ...errors], [
      { label: "plan/contact/foot", color: 0x0072b2, count: 1 },
      { label: "plan/contact/body", color: 0x56b4e9, count: 1 },
      { label: "production error", color: 0xff0000, count: 1 },
    ]);

    for (const { geometry } of dots) watch(geometry);
    for (const _ of [0, 1]) {
      overlay.dispose();
      handle.restore();
    }
    assert.equal(released.length, watched.length);
    assert.deepEqual(new Set(released), new Set(watched));
    assert.deepEqual(InspectionScene.dots(scene), []);
  });

  test.each([8, 16])("projects each of %i marks once over the pictures of one sample", (count: number): void => {
    const { scene, overlay } = harness();
    let reads: number = 0;
    function sample(): IAutoMovieInspectionDiagnostics {
      const whole: IAutoMovieInspectionDiagnostics = packet(
        Array.from({ length: count }, (_, x): IWitness => ({ x })),
      );
      for (const finding of whole.findings) {
        const point = finding.witness.point!;
        Object.defineProperty(finding.witness, "point", {
          get: () => {
            ++reads;
            return point;
          },
        });
      }
      return whole;
    }
    const draw = (diagnostics: IAutoMovieInspectionDiagnostics, filmTime?: number): number =>
      overlay.render({
        scene,
        diagnostics,
        filmTime,
        width: 640,
        height: 360,
        stroke: 2,
        render: (): void => {},
      })[0]!.count;
    const first: IAutoMovieInspectionDiagnostics = sample();
    assert.equal(draw(first), count);
    assert.equal(draw(first), count);
    assert.equal(reads, count);
    // Another sample, and the same one read at another time, are projected anew.
    assert.equal(draw(sample()), count);
    assert.equal(reads, 2 * count);
    draw(first, 2);
    assert.equal(reads, 3 * count);
    overlay.dispose();
    draw(first, 2);
    assert.equal(reads, 4 * count);
    overlay.dispose();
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
