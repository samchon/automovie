import type { IAutoMovieInspectionDiagnostics, IAutoMovieInspectionRequest } from "@automovie/interface";
import { AutoMovieRenderDraw, type IAutoMovieRenderDrawScene } from "@automovie/render";
import { Object3D, PerspectiveCamera, Scene } from "three";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("placed inspection", () => {
  type Sample = IAutoMovieRenderDrawScene.IPlacedSample;
  type Time = IAutoMovieInspectionDiagnostics.ITime;

  function subject(inspectPlaced?: IAutoMovieRenderDrawScene["inspectPlaced"]): IAutoMovieRenderDrawScene {
    return {
      scene: new Scene(),
      camera: new PerspectiveCamera(90, 1, 1, 20),
      durationSeconds: 1,
      fps: 4,
      width: 320,
      height: 160,
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
      ...(inspectPlaced === undefined ? {} : { inspectPlaced }),
    };
  }

  function diagnostics(time: Time): IAutoMovieInspectionDiagnostics {
    return { scope: "set/hold", time, findings: [], coverage: [] };
  }

  test("passes the delivery projection and attaches an output frame to the source clock", () => {
    const shot: IAutoMovieInspectionDiagnostics.IShotTime = { path: "shot:hold", time: 0.125 };
    const placed: IAutoMovieRenderDrawScene = subject((sample: Sample): IAutoMovieInspectionDiagnostics => {
      assert.equal(sample.scene, placed.scene);
      assert.equal(sample.camera, placed.camera);
      assert.equal(sample.width, 320);
      assert.equal(sample.height, 160);
      const projection: number[] = sample.camera.projectionMatrix.elements;
      assert.ok(Math.abs(projection[5]! / projection[0]! - 2) < 16 * Number.EPSILON);
      assert.deepEqual(sample.time, { filmTime: 0.5, outputFrame: 2 });
      return diagnostics({ filmTime: sample.time.filmTime, shot });
    });
    assert.deepEqual(
      AutoMovieRenderDraw.observeAutoMoviePlacedInspection(placed, 0.5, "viewer"),
      diagnostics({ filmTime: 0.5, outputFrame: 2, shot }),
    );
  });

  test("refreshes camera and subject matrices on a synchronous placement", () => {
    const placed: IAutoMovieRenderDrawScene = subject();
    const root: Object3D = new Object3D();
    placed.scene.add(root);
    const placements: number[] = [];
    placed.place = (seconds: number): void => {
      placements.push(seconds);
      placed.camera.position.x = 4 * seconds;
      root.position.x = 8 * seconds;
    };
    placed.inspectPlaced = (sample: Sample): IAutoMovieInspectionDiagnostics => {
      assert.ok(sample.place);
      sample.place(0.25);
      assert.equal(sample.camera.matrixWorld.elements[12], 1);
      assert.equal(root.matrixWorld.elements[12], 2);
      sample.place(sample.time.filmTime);
      return diagnostics(sample.time);
    };
    AutoMovieRenderDraw.observeAutoMoviePlacedInspection(placed, 0.5, "viewer");
    assert.deepEqual(placements, [0.25, 0.5]);
  });

  test("omits frame indices at off-grid times and the end, and omits placement on shot seeks", () => {
    const samples: Sample[] = [];
    const placed: IAutoMovieRenderDrawScene = {
      ...subject((sample: Sample): IAutoMovieInspectionDiagnostics => {
        samples.push(sample);
        return diagnostics(sample.time);
      }),
      place: (): void => {},
    };
    assert.deepEqual(
      AutoMovieRenderDraw.observeAutoMoviePlacedInspection(placed, 0.375, "capture", undefined, true)?.time,
      { filmTime: 0.375 },
    );
    assert.deepEqual(
      AutoMovieRenderDraw.observeAutoMoviePlacedInspection(placed, 1, "delivery")?.time,
      { filmTime: 1 },
    );
    assert.equal(samples.length, 2);
    assert.equal(samples[0]!.place, undefined);
    assert.ok(samples[1]!.place);
  });

  test("refuses an inspection packet on the wrong clock", () => {
    const cases: readonly [number, Time][] = [
      [0.5, { filmTime: 0.25 }],
      [0.5, { filmTime: 0.5, outputFrame: 1 }],
      [0.375, { filmTime: 0.375, outputFrame: 2 }],
    ];
    for (const [seconds, time] of cases)
      assert.throws(
        () => AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
          subject((): IAutoMovieInspectionDiagnostics => diagnostics(time)),
          seconds,
          "viewer",
        ),
        /Inspection diagnostics do not match the placed sample/u,
      );
  });

  test("returns no observation when the subject has no inspection callback", () => {
    assert.equal(AutoMovieRenderDraw.observeAutoMoviePlacedInspection(subject(), 0.5, "viewer"), undefined);
  });
});

describe("plain beauty requests", () => {
  const beauty: IAutoMovieInspectionRequest = {
    shade: "beauty", surface: true, parts: [], hide: [], marks: [],
    sliver: null, section: null, xray: false, stroke: 3, label: [],
    color: [], trail: [], reach: 1, ticks: 5, grid: null, underlay: null, pick: [],
  };

  test("allows stroke and reach options on an ordinary beauty render", () => {
    assert.equal(AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest(beauty), true);
    assert.equal(AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest({ ...beauty, stroke: 5 }), true);
    assert.equal(AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest({ ...beauty, reach: 2 }), true);
  });

  test("requires the inspection path when a visual override is present", () => {
    const overrides: readonly Partial<IAutoMovieInspectionRequest>[] = [
      { shade: "depth" },
      { parts: ["hero"] },
      { hide: ["hero"] },
      { marks: ["defect"] },
      { trail: ["hero"] },
      { color: [{ pattern: "hero", color: 0xff0000 }] },
      { label: ["hero"] },
      { section: { point: { x: 0.2, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } } },
      { xray: true },
    ];
    for (const override of overrides)
      assert.equal(AutoMovieRenderDraw.isAutoMoviePlainBeautyRequest({ ...beauty, ...override }), false, JSON.stringify(override));
  });
});
