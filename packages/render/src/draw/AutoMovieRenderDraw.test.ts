import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionRequest,
  IAutoMoviePlaybackLayer,
  IAutoMoviePlaybackTimeline,
  IAutoMovieSequence,
} from "@automovie/interface";
import { Object3D, PerspectiveCamera, Scene } from "three";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import {
  throwsError,
} from "../../../../test/src/features/internal/throwsError";
import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderDraw, type IAutoMovieRenderDrawScene } from "../index";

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

test("plans draw layers with their requested views and output paths", (): void => {
  /** The sampled transition positions and expected weights are exact dyadics. */
  const WEIGHT_TOLERANCE: number = 0;

  /** Shot A, then shot B through a one-second transition of `kind` at 2 s. */
  function cut(kind: "crossDissolve" | "fade"): {
    sequence: IAutoMovieSequence;
    cut: IAutoMoviePlaybackTimeline;
  } {
    const sequence: IAutoMovieSequence = {
      id: "seq",
      name: null,
      fps: 24,
      shots: [
        { shot: "shot:a", trim: null, transition: null },
        { shot: "shot:b", trim: null, transition: { kind, duration: 1 } },
      ],
    };
    const timeline: IAutoMoviePlaybackTimeline = {
      entries: [
        { entry: 0, shot: "shot:a", start: 0, played: 3, offset: 0 },
        { entry: 1, shot: "shot:b", start: 2, played: 4, offset: 0 },
      ],
      runtime: 6,
    };
    return { sequence, cut: timeline };
  }

  /** A shot placement that records nothing; the plan only checks it exists. */
  const SEEK_SHOT: NonNullable<
    IAutoMovieRenderDrawScene["seekShot"]
  > = async (): Promise<void> => {};

  function placed(
    kind: "crossDissolve" | "fade",
  ): ReturnType<typeof cut> & Pick<IAutoMovieRenderDrawScene, "seekShot"> {
    return {
      ...cut(kind),
      seekShot: SEEK_SHOT,
    };
  }
  const dissolve: ReturnType<typeof placed> = placed("crossDissolve");
  const fade: ReturnType<typeof placed> = placed("fade");
  function shots(
    layers: IAutoMoviePlaybackLayer[] | null,
  ): [string, number, boolean][] | null {
    return (
      layers?.map(
        (layer: IAutoMoviePlaybackLayer): [string, number, boolean] => [
          layer.shot,
          layer.weight,
          layer.live,
        ],
      ) ?? null
    );
  }
  function same(
    actual: [string, number, boolean][] | null,
    expected: [string, number, boolean][],
  ): boolean {
    return (
      actual !== null &&
      actual.length === expected.length &&
      actual.every(
        (
          [name, weight, live]: [string, number, boolean],
          index: number,
        ): boolean =>
          name === expected[index]![0] &&
          live === expected[index]![2] &&
          nclose(weight, expected[index]![1], WEIGHT_TOLERANCE),
      )
    );
  }

  // Direct pictures.
  assert.deepEqual(
    AutoMovieRenderDraw.planLayers("film", { cut: dissolve.cut }, 2.5),
    null,
    "a subject without a sequence plans nothing",
  );
  assert.deepEqual(
    [
      AutoMovieRenderDraw.planLayers("film", dissolve, 1),
      AutoMovieRenderDraw.planLayers("film", dissolve, 3.5),
    ],
    [null, null],
    "outside the transition the plan is null",
  );

  // Inside each kind.
  assert.equal(
    same(shots(AutoMovieRenderDraw.planLayers("film", dissolve, 2.5)), [
      ["shot:a", 0.5, false],
      ["shot:b", 0.5, true],
    ]),
    true,
    "a dissolve's midpoint mixes both shots",
  );
  assert.equal(
    same(shots(AutoMovieRenderDraw.planLayers("film", fade, 2.25)), [
      ["shot:a", 0.5, false],
    ]) &&
      same(shots(AutoMovieRenderDraw.planLayers("film", fade, 2.75)), [
        ["shot:b", 0.5, true],
      ]),
    true,
    "a fade draws one shot at a time",
  );

  // Without a shot placement.
  function placeless(
    subject: ReturnType<typeof placed>,
  ): ReturnType<typeof cut> {
    return {
      sequence: subject.sequence,
      cut: subject.cut,
    };
  }
  assert.equal(
    throwsError(
      (): unknown =>
        AutoMovieRenderDraw.planLayers("film", placeless(dissolve), 2.5),
      'Subject "film" draws a crossDissolve into sequence entry 1',
    ) &&
      throwsError(
        (): unknown =>
          AutoMovieRenderDraw.planLayers("film", placeless(fade), 2.25),
        "seekShot",
      ),
    true,
    "an outgoing shot without seekShot is refused by name",
  );
  assert.equal(
    same(shots(AutoMovieRenderDraw.planLayers("film", placeless(fade), 2.75)), [
      ["shot:b", 0.5, true],
    ]),
    true,
    "a fade's second half draws the live shot without seekShot",
  );
});

test("AutoMovieRenderDraw.planPicture decides which shots a drawn picture shows", (): void => {
  assert.deepEqual(
    AutoMovieRenderDraw.planPicture("hero", {}, 1),
    {
      layers: null,
      shown: null,
      placed: null,
    },
    "no sequence",
  );

  const sequence: IAutoMovieSequence = {
    id: "seq",
    name: "seq",
    fps: 24,
    shots: [
      { shot: "shot:a", trim: { start: 0, duration: 1 }, transition: null },
      {
        shot: "shot:b",
        trim: { start: 0, duration: 1.5 },
        transition: { kind: "crossDissolve", duration: 0.5 },
      },
    ],
  };
  const cut: IAutoMoviePlaybackTimeline = {
    entries: [
      { entry: 0, shot: "shot:a", start: 0, played: 1, offset: 0 },
      { entry: 1, shot: "shot:b", start: 0.5, played: 1.5, offset: 0 },
    ],
    runtime: 2,
  };
  const alone = AutoMovieRenderDraw.planPicture(
    "hero",
    { sequence, cut },
    0.25,
  );
  assert.deepEqual(
    [alone.layers, alone.shown, alone.placed?.shot],
    [null, null, "shot:a"],
    "lone shot",
  );
  assert.throws(
    (): void => {
    AutoMovieRenderDraw.planPicture("hero", { sequence, cut }, 0.75);
  },
    (): boolean => true,
    "outgoing cannot be placed",
  );
  const blended = AutoMovieRenderDraw.planPicture(
    "hero",
    { sequence, cut, seekShot: async (): Promise<void> => {} },
    0.75,
  );
  assert.deepEqual(blended.layers?.length, 2, "two layers");
  assert.equal(blended.shown !== null, true, "a shown layer");

  const mixed: AutoMovieRenderDraw.ILayerComposition | null =
    AutoMovieRenderDraw.composeLayers(blended.layers, blended.shown);
  assert.deepEqual(
    [mixed?.beforeShown.map(({ slot }) => slot), mixed?.shown?.slot],
    [[0], 1],
    "a tied dissolve holds the outgoing slot before the shown live slot",
  );
  assert.equal(
    mixed !== null &&
      mixed.layers.length === 2 &&
      mixed.layers[0]!.layer.shot === "shot:a" &&
      mixed.layers[1]!.layer.shot === "shot:b" &&
      nclose(mixed.layers[0]!.weight, 0.5, 1e-12) &&
      nclose(mixed.layers[1]!.weight, 0.5, 1e-12),
    true,
    "the compositor keeps both weights and outgoing first",
  );
  const fade: IAutoMovieSequence = {
    ...sequence,
    shots: [
      sequence.shots[0]!,
      { ...sequence.shots[1]!, transition: { kind: "fade", duration: 0.5 } },
    ],
  };
  const midpoint: AutoMovieRenderDraw.IPlanPicture =
    AutoMovieRenderDraw.planPicture(
      "hero",
      { sequence: fade, cut, seekShot: async (): Promise<void> => {} },
      0.75,
    );
  const clear: AutoMovieRenderDraw.ILayerComposition | null =
    AutoMovieRenderDraw.composeLayers(midpoint.layers, midpoint.shown);
  assert.equal(
    midpoint.placed !== null &&
      clear !== null &&
      clear.layers.length === 0 &&
      clear.beforeShown.length === 0 &&
      clear.shown === null,
    true,
    "fade midpoint keeps a placement and clears instead of holding a layer",
  );
  assert.deepEqual(
    AutoMovieRenderDraw.composeLayers(alone.layers, alone.shown),
    null,
    "ordinary placement bypasses transition composition",
  );
});

test("selectDrawSubject picks the named subject", (): void => {
  const two: string[] = ["starter", "sequel"];
  assert.deepEqual(
    [
      AutoMovieRenderDraw.selectAutoMovieDrawSubject(two, "sequel"),
      AutoMovieRenderDraw.selectAutoMovieDrawSubject(two, "starter"),
      AutoMovieRenderDraw.selectAutoMovieDrawSubject(["starter"], null),
    ],
    ["sequel", "starter", "starter"],
    "named",
  );
  assert.equal(
    throwsError(
      (): string => AutoMovieRenderDraw.selectAutoMovieDrawSubject(two, "prequel"),
      "starter, sequel",
    ) &&
      throwsError(
        (): string => AutoMovieRenderDraw.selectAutoMovieDrawSubject(two, null),
        "starter, sequel",
      ),
    true,
    "refusals list the offered subjects",
  );
  assert.equal(
    throwsError(
      (): string => AutoMovieRenderDraw.selectAutoMovieDrawSubject([], null),
      "offers no subject",
    ) &&
      throwsError(
        (): string => AutoMovieRenderDraw.selectAutoMovieDrawSubject([], "starter"),
        "offers no subject",
      ),
    true,
    "an empty module offers no subject",
  );
});
