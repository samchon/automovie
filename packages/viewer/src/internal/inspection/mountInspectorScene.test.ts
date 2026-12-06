import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionTrail,
  IAutoMovieMark,
  IAutoMoviePlaybackEvent,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import {
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorScene,
  type IAutoMovieViewerInspectorSceneHost,
} from "@automovie/viewer";
import * as THREE from "three";

import { createRecordedFilmSubject } from "../../../../../tooling/test-runner/src/support/render/createRecordedFilmSubject";
import { filmResponseRendererFields } from "../../../../../tooling/test-runner/src/support/viewer/filmResponseRendererFields";
import { InspectorMountRecording } from "../../../../../tooling/test-runner/src/support/viewer/InspectorMountRecording";
import { nrows } from "../../../../../tooling/test-runner/src/support/render/nrows";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { describeInspectorPicks } from "./describeInspectorPicks";
import { mountInspectorScene } from "./mountInspectorScene";
import { readInspectorAddress } from "./readInspectorAddress";

describe("scene mount lifecycle", () => {
  // The recorded instance marks its axis and a contact on [1, 1.25) seconds.
  const request: IAutoMovieCapturePlanRequest = readInspectorAddress("marks=contact&at=0.25");

  test("disposes an instance that arrives after its mount and reports only the surviving mount", async (): Promise<void> => {
    const host = new InspectorMountRecording.Host();
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const first = new InspectorMountRecording.Subject(2);
    const firstReport = new InspectorMountRecording.Report();
    mountInspectorScene({
      name: "recorded", subject: first, request, playhead, host, report: firstReport,
    }).dispose();
    const second = new InspectorMountRecording.Subject(2);
    const report = new InspectorMountRecording.Report();
    const mounted = mountInspectorScene({
      name: "recorded", subject: second, request, playhead, host, report,
    });
    try {
      await first.arrive();
      await second.arrive();
      assert.equal(first.disposed, 1);
      assert.deepEqual([host.renderers.length, host.frames.size], [1, 1]);
      assert.equal(firstReport.facts.length, 0);
      assert.equal(report.facts.length, 1);
      // A declared kind is admitted before any contact mark appears.
      assert.deepEqual(report.refusals, []);
      const facts: IAutoMovieViewerInspectorScene.IFacts = report.facts[0]!;
      assert.deepEqual(facts.markKinds, ["contact"]);
      assert.deepEqual(facts.paths, ["hero", "prop", "hero/axis"]);
      assert.equal(facts.marks.length, 1);
      assert.equal(facts.marks[0]!.kind, "curve/axis");
      assert.ok(facts.views.includes("front"));
      assert.deepEqual(
        [playhead.getSnapshot().durationSeconds, playhead.getSnapshot().seconds],
        [2, 0.25],
      );
    } finally {
      mounted.dispose();
    }
  });

  test("draws only on change and renders again for a new canvas size", async (): Promise<void> => {
    const { host, subject, mounted } = await mountRecorded(request);
    try {
      const renderer = host.renderers[0]!;
      await host.run(0);
      assert.equal(renderer.renders, 1);
      assert.equal(subject.instance!.seeks.at(-1), 0.25);
      await host.run(16);
      assert.equal(renderer.renders, 1);
      host.width = 800;
      await host.run(32);
      assert.deepEqual([renderer.sizes.at(-1), renderer.renders], [[800, 360], 2]);
    } finally {
      mounted.dispose();
    }
  });

  test("advances playback by elapsed frame time and stops at the duration", async (): Promise<void> => {
    const { host, playhead, subject, mounted } = await mountRecorded(request);
    try {
      await host.run(32);
      playhead.play();
      await host.run(532);
      assert.equal(subject.instance!.seeks.at(-1), 0.75);
      await host.run(10_000);
      assert.deepEqual([playhead.getSnapshot().seconds, playhead.getSnapshot().playing], [2, false]);
    } finally {
      mounted.dispose();
    }
  });

  test("refuses an unmatched mark pattern with the drawn request and draws an accepted one", async (): Promise<void> => {
    const { host, playhead, report, mounted } = await mountRecorded(request);
    try {
      const renderer = host.renderers[0]!;
      await host.run(0);
      mounted.apply(readInspectorAddress("marks=nothing"));
      assert.equal(report.refusals.length, 1);
      assert.equal(report.refusals[0]![0], request);
      mounted.apply(readInspectorAddress("marks=contact*&at=1"));
      assert.equal(report.refusals.length, 1);
      assert.deepEqual(report.legends.at(-1), []);
      assert.equal(playhead.getSnapshot().seconds, 1);
      const drawn: number = renderer.renders;
      await host.run(100);
      assert.equal(renderer.renders, drawn + 1);
      assert.ok(
        report.legends.at(-1)!.some(
          (entry: IAutoMovieInspectionLegendEntry): boolean => entry.label === "contact" && entry.count === 1,
        ),
      );
    } finally {
      mounted.dispose();
    }
  });

  test("holds other seeks and drawing while a seek is pending, then seeks the newest second", async (): Promise<void> => {
    const { host, playhead, report, subject, mounted } = await mountRecorded(
      readInspectorAddress("marks=contact*&at=1"),
    );
    try {
      const renderer = host.renderers[0]!;
      await host.run(0);
      const drawn: number = renderer.renders;
      const instance = subject.instance!;
      instance.hold = true;
      playhead.seek(1.5);
      await host.run(16);
      assert.equal(instance.seeks.at(-1), 1.5);
      assert.equal(renderer.renders, drawn);
      playhead.seek(1.75);
      const started: number = instance.seeks.length;
      await host.run(32);
      assert.equal(instance.seeks.length, started);
      instance.hold = false;
      await instance.settle();
      // The completed seek draws its expired contact second with no contact.
      assert.deepEqual(report.legends.at(-1), []);
      assert.equal(renderer.renders, drawn + 1);
      await host.run(48);
      assert.deepEqual([instance.seeks.at(-1), renderer.renders], [1.75, drawn + 2]);
    } finally {
      mounted.dispose();
    }
  });

  test("cancels a pending seek on dispose, releases once and leaves one renderer to a later mount", async (): Promise<void> => {
    const { host, playhead, subject, mounted } = await mountRecorded(request);
    const renderer = host.renderers[0]!;
    await host.run(0);
    const drawn: number = renderer.renders;
    const instance = subject.instance!;
    instance.hold = true;
    playhead.seek(0.5);
    await host.run(16);
    mounted.dispose();
    await instance.settle();
    assert.equal(renderer.renders, drawn);
    assert.equal(host.frames.size, 0);
    assert.deepEqual(instance.scene.children.map((child: THREE.Object3D): string => child.name), ["hero", "prop"]);
    assert.deepEqual([renderer.disposed, subject.disposed], [1, 1]);
    mounted.dispose();
    assert.deepEqual([renderer.disposed, subject.disposed], [1, 1]);

    const third = new InspectorMountRecording.Subject(2);
    const again = mountInspectorScene({
      name: "recorded", subject: third, request, playhead, host, report: new InspectorMountRecording.Report(),
    });
    await third.arrive();
    assert.equal(alive(host), 1);
    assert.equal(host.frames.size, 1);
    again.dispose();
  });

  test("reports a failed creation and a zero duration without a live renderer", async (): Promise<void> => {
    const host = new InspectorMountRecording.Host();
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const failing = new InspectorMountRecording.Subject(2);
    const failed = new InspectorMountRecording.Report();
    mountInspectorScene({ name: "recorded", subject: failing, request, playhead, host, report: failed });
    await failing.fail(new Error("no such film"));
    assert.deepEqual(failed.errors, ["no such film"]);

    const empty = new InspectorMountRecording.Subject(0);
    const invalid = new InspectorMountRecording.Report();
    mountInspectorScene({ name: "recorded", subject: empty, request, playhead, host, report: invalid });
    await empty.arrive();
    assert.equal(invalid.errors.length, 1);
    assert.ok(invalid.errors[0]!.includes("duration"), invalid.errors[0]);
    assert.equal(empty.disposed, 1);
    assert.equal(alive(host), 0);
  });
});

describe("scene mount cameras", () => {
  /**
   * A five-metre eye distance and a 2:1 raster give the origin a horizontal
   * NDC of -seconds / (10 tan(fov / 2)) on the track view.
   */
  function mountTrack(): {
    host: InspectorMountRecording.Host;
    playhead: AutoMovieViewerInspectorPlayhead;
    report: InspectorMountRecording.Report;
    film: THREE.PerspectiveCamera;
    track: IAutoMovieCapturePlanRequest;
    mounted: IAutoMovieViewerInspectorScene;
  } {
    const host = new InspectorMountRecording.Host();
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const report = new InspectorMountRecording.Report();
    const film = new THREE.PerspectiveCamera();
    film.position.z = 5;
    const instance: IAutoMovieRenderDrawScene = {
      scene: new THREE.Scene(),
      camera: film,
      width: 100,
      height: 50,
      durationSeconds: 2,
      fps: 30,
      views: {
        track: (seconds: number) => ({
          position: { x: seconds, y: 0, z: 5 },
          target: { x: seconds, y: 0, z: 0 },
        }),
      },
      seek: async (seconds: number): Promise<void> => {
        film.fov = seconds < 1 ? 90 : 60;
        film.updateProjectionMatrix();
      },
      dispose: (): void => {},
    };
    const track: IAutoMovieCapturePlanRequest = readInspectorAddress("views=track");
    const mounted = mountInspectorScene({
      name: "recorded",
      subject: { create: async (): Promise<IAutoMovieRenderDrawScene> => instance },
      request: track,
      playhead,
      host,
      report,
    });
    return { host, playhead, report, film, track, mounted };
  }

  test("draws every placement of a moving named view through one camera that takes the placed lens", async (): Promise<void> => {
    const { host, playhead, report, mounted } = mountTrack();
    try {
      await settle();
      const renderer = host.renderers[0]!;
      const origin = new THREE.Vector3();
      for (let index: number = 0; index < 8; ++index) {
        const seconds: number = index / 8;
        playhead.seek(seconds);
        await host.run(index * 16);
        const x: number = origin.clone().project(renderer.cameras.at(-1)!).x;
        assert.ok(nclose(x, -seconds / 10, 1e-9), `placement ${seconds}: ${x}`);
      }
      assert.equal(renderer.cameras.length, 8);
      assert.equal(new Set(renderer.cameras.map((camera: THREE.Camera): number => camera.id)).size, 1);
      const perspective: THREE.Camera = renderer.cameras[0]!;
      playhead.seek(1);
      await host.run(128);
      assert.equal(renderer.cameras.at(-1), perspective);
      // A 60 degree field has tan(fov / 2) = 1 / sqrt 3.
      assert.ok(nclose(origin.clone().project(perspective).x, -Math.sqrt(3) / 10, 1e-9));
      assert.deepEqual(report.errors, []);
    } finally {
      mounted.dispose();
    }
  });

  test("gives fixed orthographic views their own camera and returns to the named and film cameras", async (): Promise<void> => {
    const { host, report, film, track, mounted } = mountTrack();
    try {
      await settle();
      const renderer = host.renderers[0]!;
      await host.run(0);
      const perspective: THREE.Camera = renderer.cameras.at(-1)!;
      mounted.apply(readInspectorAddress("views=0,0,5:0,0,0@ortho=0.1"));
      await host.run(16);
      const ortho: THREE.Camera = renderer.cameras.at(-1)!;
      assert.notEqual(ortho.id, perspective.id);
      // At 0.1 m per pixel a 100 by 50 raster spans 10 by 5 m.
      const point = new THREE.Vector3(2, 1, 0);
      const first = point.clone().project(ortho);
      assert.ok(nclose(first.x, 0.4, 1e-9) && nclose(first.y, 0.4, 1e-9), `${first.x}, ${first.y}`);
      mounted.apply(readInspectorAddress("views=0,0,6:0,0,0@ortho=0.2@up=1,0,0"));
      await host.run(32);
      assert.equal(renderer.cameras.at(-1), ortho);
      // Up along +x rolls the picture a quarter turn at twice the scale.
      const rolled = point.clone().project(ortho);
      assert.ok(nclose(rolled.x, -0.1, 1e-9) && nclose(rolled.y, 0.4, 1e-9), `${rolled.x}, ${rolled.y}`);
      mounted.apply(track);
      await host.run(48);
      assert.equal(renderer.cameras.at(-1), perspective);
      mounted.apply(readInspectorAddress("views=film"));
      await host.run(64);
      assert.equal(renderer.cameras.at(-1), film);
      assert.deepEqual(report.errors, []);
    } finally {
      mounted.dispose();
    }
  });
});

describe("scene mount picks", () => {
  /**
   * The camera stands 8 m back on +Z with a 40 degree vertical field at 16:9,
   * so u = 0.3 meets the quads' plane at x = -0.4 * 8 tan 20 deg * 16 / 9,
   * inside the hero's [-3, -1]; u = 0.5 passes between the quads.
   */
  const x: number = -0.4 * 8 * Math.tan(Math.PI / 9) * (16 / 9);
  const address: string = "at=0&shade=clay&pick=0.3:0.5,0.5:0.5,0.7:0.5";

  async function mountPicks(): Promise<{
    host: InspectorMountRecording.Host;
    playhead: AutoMovieViewerInspectorPlayhead;
    subject: InspectorMountRecording.Subject;
    report: PickReport;
    request: IAutoMovieCapturePlanRequest;
    mounted: IAutoMovieViewerInspectorScene;
  }> {
    const subject = new InspectorMountRecording.Subject(4);
    const host = new InspectorMountRecording.Host();
    const report = new PickReport();
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const request = readInspectorAddress(address);
    const mounted = mountInspectorScene({ subject, name: "quads", request, playhead, host, report });
    await subject.arrive();
    await host.run(0);
    return { host, playhead, subject, report, request, mounted };
  }

  test("reports each point's ordered hits with the delivered material under the clay shade", async (): Promise<void> => {
    const { subject, report, mounted } = await mountPicks();
    try {
      assert.deepEqual(report.errors, []);
      assert.equal(report.picked.length, 1);
      const { picks, seconds } = report.picked[0]!;
      assert.equal(seconds, 0);
      assert.deepEqual(picks.map((pick: IAutoMovieInspectionPick) => pick.point), [
        { u: 0.3, v: 0.5 }, { u: 0.5, v: 0.5 }, { u: 0.7, v: 0.5 },
      ]);
      assert.deepEqual(
        picks.map((pick: IAutoMovieInspectionPick) =>
          pick.hits.map((hit) => [hit.path, hit.node, hit.material, hit.materialType, hit.opaque]),
        ),
        [
          [["hero", "hero", null, "MeshBasicMaterial", true]],
          [],
          [["prop", "prop", null, "MeshBasicMaterial", true]],
        ],
      );
      const hit = picks[0]!.hits[0]!;
      assert.ok(nclose(hit.depth, 8, 1e-9), `depth ${hit.depth}`);
      assert.ok(nclose(hit.point.x, x, 1e-9) && nclose(hit.point.y, 0, 1e-9) && nclose(hit.point.z, 0, 1e-9));
      const hero = subject.instance!.scene.getObjectByName("hero") as THREE.Mesh;
      assert.equal((hero.material as THREE.Material).type, "MeshLambertMaterial");
    } finally {
      mounted.dispose();
    }
  });

  test("describes each pick at its picture fractions and leaves an unreported pick unanswered", async (): Promise<void> => {
    const { report, request, mounted } = await mountPicks();
    try {
      const { picks } = report.picked[0]!;
      const at = (value: number): number => Number(value.toFixed(3));
      assert.deepEqual(describeInspectorPicks(request.inspection.pick, picks), [
        {
          label: "1", left: "30%", top: "50%", point: "u 0.3, v 0.5",
          hits: [`hero · node hero · material (unnamed) MeshBasicMaterial · opaque · depth 8 m · at ${at(x)}, 0, 0`],
          skipped: [],
        },
        { label: "2", left: "50%", top: "50%", point: "u 0.5, v 0.5", hits: [], skipped: [] },
        {
          label: "3", left: "70%", top: "50%", point: "u 0.7, v 0.5",
          hits: [`prop · node prop · material (unnamed) MeshBasicMaterial · opaque · depth 8 m · at ${at(-x)}, 0, 0`],
          skipped: [],
        },
      ]);
      assert.deepEqual(describeInspectorPicks(request.inspection.pick, []).map((entry) => entry.hits), [null, null, null]);
    } finally {
      mounted.dispose();
    }
  });

  test("clears the report once when playing", async (): Promise<void> => {
    const { host, playhead, report, mounted } = await mountPicks();
    try {
      playhead.play();
      await host.run(100);
      await host.run(200);
      assert.deepEqual(report.picked.slice(1).map((entry: IPicked) => entry.picks), [[]]);
    } finally {
      mounted.dispose();
    }
  });
});

describe("scene mount motion trails", () => {
  /*
   * The two-shot subject cuts at output 2 s. The trail grid at 2 is 1.5, 2 and
   * 2.5; output frames 36, 48 and 60 and shot clocks 2.5, 0 and 0.5 tell the
   * entries apart. A newer unselected request seeks to 3 and a later playing
   * tick to 3.25.
   */
  test("reads a selected trail across the cut, discards it for a late request and plays only the pose", async (): Promise<void> => {
    const { subject, calls } = createRecordedFilmSubject({ transition: null, seekShot: true, optics: false });
    const reads: number[] = [];
    subject.inspectMotionTrail = {
      read(query) {
        reads.push(query.time.filmTime);
        return { forwardAxis: { x: 0, y: 0, z: 1 } };
      },
    };
    const seek = subject.seek;
    let hold: Promise<void> | undefined;
    subject.seek = async (seconds: number): Promise<void> => {
      await seek(seconds);
      if (seconds === 1.5) await hold;
    };
    let release: () => void = (): void => {};
    const held: Promise<void> = new Promise<void>((resolve: () => void): void => {
      release = resolve;
    });
    const playhead = new AutoMovieViewerInspectorPlayhead();
    let frame: ((now: number) => void) | undefined;
    let paints: number = 0;
    let legend: readonly IAutoMovieInspectionLegendEntry[] = [];
    const errors: string[] = [];
    const reports: { trails: readonly IAutoMovieInspectionTrail[]; seconds: number; paints: number }[] = [];
    const mounted = mountInspectorScene({
      name: "two shots",
      subject: { create: async () => subject },
      request: readInspectorAddress("at=2&trail=hero&reach=.5&ticks=2&marks=trail,trail/now"),
      playhead,
      host: {
        size: () => ({ width: 64, height: 36, pixelRatio: 1 }),
        requestFrame: (callback) => {
          frame = callback;
          return 1;
        },
        cancelFrame: () => {
          frame = undefined;
        },
        createRenderer: () => ({
          compositor: null,
          renderer: {
            ...filmResponseRendererFields(),
            localClippingEnabled: false,
            setPixelRatio: () => {},
            setSize: () => {},
            dispose: () => {},
            render: () => {
              paints++;
            },
          },
        }),
      },
      report: {
        ready: () => {},
        legend: (entries) => {
          legend = entries;
        },
        labels: () => {},
        motionTrails: (trails, seconds) => {
          reports.push({ trails, seconds, paints });
        },
        error: (message) => {
          if (message !== null) errors.push(message);
        },
        refused: (_request, error) => {
          errors.push(error);
        },
      },
    });
    const positions = (): number[][] =>
      calls.splice(0).filter(({ name }) => name === "seek" || name === "seekShot").map(({ numbers }) => numbers);
    try {
      await settle();
      assert.ok(nrows(positions(), [[2]]), "present origin");
      frame!(0);
      await settle();
      assert.ok(nrows(positions(), [[2], [1.5], [2], [2.5], [2]]), "sampled origins");
      assert.equal(playhead.getSnapshot().seconds, 2);
      assert.equal(paints, 1);
      assert.deepEqual(legend.map(({ label, count }) => [label, count]), [
        ["trail", 2],
        ["trail at the drawn second", 1],
      ]);
      assert.ok(nrows([reads], [[1.5, 2, 2.5]]), "source reads");
      assert.equal(reports.length, 1);
      assert.equal(reports[0]!.seconds, 2);
      assert.equal(reports[0]!.paints, 1);
      assert.deepEqual(
        reports[0]!.trails.map(({ motion, positions }) => ({
          positions,
          samples: motion?.samples.map(({ time, entry, forward, support }) => ({ time, entry, forward, support })),
        })),
        [
          {
            positions: [-1, 0, -5],
            samples: [
              {
                time: { filmTime: 1.5, outputFrame: 36, shot: { path: "shot:a", time: 2.5 } },
                entry: 0, forward: { x: 0, y: 0, z: 1 }, support: undefined,
              },
            ],
          },
          {
            positions: [1, 0, -5, 1, 0, -5],
            samples: [
              {
                time: { filmTime: 2, outputFrame: 48, shot: { path: "shot:b", time: 0 } },
                entry: 1, forward: { x: 0, y: 0, z: 1 }, support: undefined,
              },
              {
                time: { filmTime: 2.5, outputFrame: 60, shot: { path: "shot:b", time: 0.5 } },
                entry: 1, forward: { x: 0, y: 0, z: 1 }, support: undefined,
              },
            ],
          },
        ],
      );

      hold = held;
      mounted.apply(readInspectorAddress("at=2&trail=hero&reach=1&ticks=2&marks=trail,trail/now"));
      frame!(100);
      await settle();
      assert.ok(nrows(positions(), [[2], [1], [1.5]]), "late origins");
      mounted.apply(readInspectorAddress("at=3"));
      release();
      await settle();
      // The held trail is discarded without a paint.
      assert.equal(paints, 1);
      assert.ok(nrows(positions(), []), "no origins");
      assert.equal(playhead.getSnapshot().seconds, 3);
      frame!(200);
      await settle();
      assert.equal(paints, 2);
      assert.ok(nrows(positions(), [[3]]), "settled origin");
      assert.deepEqual(legend, []);

      playhead.play();
      frame!(450);
      await settle();
      assert.equal(paints, 3);
      assert.ok(nrows(positions(), [[3.25]]), "played origin");
      assert.deepEqual(reports.slice(1), [{ trails: [], seconds: 2, paints: 1 }]);
      assert.ok(nrows([reads], [[1.5, 2, 2.5, 1]]), "all source reads");
      assert.deepEqual(errors, []);
    } finally {
      release();
      mounted.dispose();
    }
  });
});

describe("scene mount cross dissolve", () => {
  /*
   * Shot A runs from 0 to 2 s on its clock 1 + t; shot B enters at 1 s through
   * a one-second cross dissolve. At 1.25 the outgoing A dominates, at 1.75 the
   * incoming B.
   */
  test("places the dominant shot last, observes its sample and reads marks only when requested", async (): Promise<void> => {
    const recorded = createRecordedFilmSubject({
      transition: { kind: "crossDissolve", duration: 1 },
      seekShot: true,
      optics: false,
    });
    const calls: createRecordedFilmSubject.ICall[] = recorded.calls;
    const subject: IAutoMovieRenderDrawScene = {
      ...recorded.subject,
      playedCues: [0, 1].map(
        (entry: number): IAutoMoviePlaybackEvent => ({
          id: "contact",
          kind: "attach",
          source: "scriptedCue",
          time: entry === 0 ? 2.25 : 0.75,
          shotTime: entry === 0 ? 2.25 : 0.75,
          globalTime: entry === 0 ? 1.25 : 1.75,
          entry,
          shot: entry === 0 ? "shot:a" : "shot:b",
          actor: "actor",
          target: "actor",
          object: null,
          point: null,
          actionIndex: 0,
          reaction: null,
        }),
      ),
      place: (seconds: number): void => {
        calls.push({ name: "place", shot: null, numbers: [seconds] });
      },
      inspectPlaced: (sample: IAutoMovieRenderDrawScene.IPlacedSample): IAutoMovieInspectionDiagnostics => {
        calls.push({
          name: "inspect",
          shot: null,
          numbers: [sample.time.filmTime, sample.place === undefined ? 0 : 1],
        });
        return { scope: "film", time: sample.time, findings: [], coverage: [] };
      },
      markKinds: ["contact"],
      marks: (seconds: number): readonly IAutoMovieMark[] => {
        calls.push({ name: "marks", shot: null, numbers: [seconds] });
        return [];
      },
    };
    let frame: ((nowMs: number) => void) | undefined;
    const host: IAutoMovieViewerInspectorSceneHost = {
      size: (): IAutoMovieViewerInspectorSceneHost.ISize => ({ width: 320, height: 180, pixelRatio: 1 }),
      requestFrame: (callback: (nowMs: number) => void): number => {
        frame = callback;
        return 1;
      },
      cancelFrame: (): void => {
        frame = undefined;
      },
      createRenderer: (): IAutoMovieViewerInspectorSceneHost.ICreated => ({
        compositor: null,
        renderer: {
          ...filmResponseRendererFields(),
          localClippingEnabled: false,
          setPixelRatio: (): void => {},
          setSize: (): void => {},
          dispose: (): void => {},
          render: (): void => {},
        },
      }),
    };
    const errors: string[] = [];
    const refusals: string[] = [];
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const mounted = mountInspectorScene({
      subject: { create: async (): Promise<IAutoMovieRenderDrawScene> => subject },
      name: "film",
      request: readInspectorAddress("cue=contact&entry=0&marks=contact"),
      playhead,
      host,
      report: {
        ready: (): void => {},
        legend: (): void => {},
        labels: (): void => {},
        error: (message: string | null): void => {
          if (message !== null) errors.push(message);
        },
        refused: (_request, reason): void => {
          refusals.push(reason);
        },
      },
    });
    try {
      await settle();
      calls.length = 0;
      frame!(0);
      await settle();
      assert.deepEqual(errors, []);
      sameSteps(calls.splice(0), [
        step("seekShot", "shot:a", 2.25, 1.25),
        step("inspect", null, 1.25, 0),
        step("marks", null, 1.25),
      ]);

      mounted.apply(readInspectorAddress("cue=contact"));
      assert.ok(refusals[0]?.includes("entry 0 at 1.25 s, entry 1 at 1.75 s"), refusals[0]);
      assert.equal(playhead.getSnapshot().seconds, 1.25);
      mounted.apply(readInspectorAddress("cue=contact&entry=1"));
      frame!(16);
      await settle();
      assert.deepEqual(errors, []);
      sameSteps(calls.splice(0), [step("seek", null, 1.75), step("inspect", null, 1.75, 1)]);
    } finally {
      mounted.dispose();
    }
  });
});

/** The recording report, also keeping every picks report. */
class PickReport extends InspectorMountRecording.Report {
  /** Every picks report, in order. */
  public readonly picked: IPicked[] = [];

  /** Keep the picks and their second. */
  public picks(picks: readonly IAutoMovieInspectionPick[], seconds: number): void {
    this.picked.push({ picks, seconds });
  }
}

/** One picks report. */
interface IPicked {
  picks: readonly IAutoMovieInspectionPick[];
  seconds: number;
}

async function mountRecorded(request: IAutoMovieCapturePlanRequest): Promise<{
  host: InspectorMountRecording.Host;
  playhead: AutoMovieViewerInspectorPlayhead;
  report: InspectorMountRecording.Report;
  subject: InspectorMountRecording.Subject;
  mounted: IAutoMovieViewerInspectorScene;
}> {
  const host = new InspectorMountRecording.Host();
  const playhead = new AutoMovieViewerInspectorPlayhead();
  const report = new InspectorMountRecording.Report();
  const subject = new InspectorMountRecording.Subject(2);
  const mounted = mountInspectorScene({ name: "recorded", subject, request, playhead, host, report });
  await subject.arrive();
  return { host, playhead, report, subject, mounted };
}

function alive(host: InspectorMountRecording.Host): number {
  return host.renderers.filter((candidate: InspectorMountRecording.Renderer): boolean => candidate.disposed === 0).length;
}

function step(name: string, shot: string | null, ...numbers: number[]): createRecordedFilmSubject.ICall {
  return { name, shot, numbers };
}

/** Require the same step names and shots, and numbers to 1e-9. */
function sameSteps(
  actual: readonly createRecordedFilmSubject.ICall[],
  expected: readonly createRecordedFilmSubject.ICall[],
): void {
  assert.deepEqual(
    actual.map(({ name, shot }) => [name, shot]),
    expected.map(({ name, shot }) => [name, shot]),
  );
  assert.ok(
    nrows(
      actual.map(({ numbers }) => numbers),
      expected.map(({ numbers }) => numbers),
    ),
    JSON.stringify(actual),
  );
}

/** Let every pending promise reaction run: a macrotask follows the queue. */
function settle(): Promise<void> {
  return new Promise<void>((resolve: () => void): void => {
    setImmediate(resolve);
  });
}
