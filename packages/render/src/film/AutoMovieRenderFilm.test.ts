import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieConstraintViolation,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
} from "@automovie/interface";
import * as THREE from "three";

import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderFilm,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionMarks,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderFilmProduction,
} from "../index";
import { InspectionScene } from "../internal/test/render/InspectionScene";

describe("film inspection", (): void => {
  /**
   * Inspect an in-memory film through its draw subject on playback, a reverse
   * seek, selected capture frames and a delivery pass.
   *
   * Scenarios:
   *
   * 1. Playback reports the planted foot's 5 cm lift on frames 3 and 4 only, with
   *    its measured gap, and the raw authored clip's malformed track on every
   *    frame.
   * 2. Seeking back to frame 3 after the last frame reports exactly the packet
   *    playback reported there.
   * 3. Capture samples produce a support episode first seen on frame 3.
   * 4. A delivery pass over every frame observes the whole schedule and holds a
   *    blocking finding.
   */
  test("reports playback, reverse seek, capture and delivery packets", async (): Promise<void> => {
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      45,
      16 / 9,
      0.1,
      100,
    );
    camera.position.set(0, 1.5, 5);
    camera.lookAt(0, 0, 0);
    const deck: THREE.Group = new THREE.Group();
    deck.name = "deck";
    const top: THREE.Group = new THREE.Group();
    top.name = "top";
    top.position.y = 0.05;
    deck.add(top);
    const foot: THREE.Group = new THREE.Group();
    foot.name = "foot";
    scene.add(deck, foot);

    const track: IAutoMovieConstraintViolation[] = [{
      kind: "type", severity: "error", path: "film.clips[0].tracks[0].values",
      expected: "Two translation keys with three components each.", value: [0],
    }];

    const production: IAutoMovieRenderFilmProduction =
      {
        scene,
        camera,
        seek: (seconds: number): void => {
          deck.position.set(0.3 * seconds, 0, 0);
          const frame: number = Math.round(seconds * FPS);
          foot.position.set(
            deck.position.x + 0.2,
            0.05 + (frame === 3 || frame === 4 ? 0.05 : 0),
            0,
          );
          scene.updateMatrixWorld(true);
        },
        inspectionChecks: (
          sample: IAutoMovieRenderDrawScene.IPlacedSample,
        ): ReturnType<
          NonNullable<IAutoMovieRenderFilmProduction["inspectionChecks"]>
        > => [
          ...AutoMovieRenderInspection.selectPlacedChecks({
            scene: sample.scene,
            time: sample.time,
            fps: FPS,
            supports: [
              {
                key: "foot",
                required: true,
                path: "film.supports[0]",
                paths: ["foot"],
                maxGap: 0.01,
                maxSlip: 0.02,
                phases: [
                  {
                    from: 0,
                    to: FRAMES / FPS,
                    socket: foot,
                    support: top,
                    anchor: { x: 0.2, y: 0, z: 0 },
                  },
                ],
              },
            ],
          }),
          {
            key: "lantern-clip",
            required: true,
            input: { kind: "track", path: "film.clips[0]", violations: track },
          },
        ],
        dispose: (): void => {
          scene.clear();
        },
      };
    const subject: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject(
      "proof",
      {
        durationSeconds: FRAMES / FPS,
        fps: FPS,
        create: async (): Promise<typeof production> => production,
      },
    ).create();
    async function observe(
      frame: number,
      mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
    ): Promise<IAutoMovieInspectionDiagnostics> {
      await subject.seek(frame / FPS);
      return AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
        subject,
        frame / FPS,
        mode,
      )!;
    }
    function gapOf(
      packet: IAutoMovieInspectionDiagnostics,
    ): number | string | undefined {
      return packet.findings
        .find(
          (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
            finding.check === "support",
        )
        ?.witness.measurements?.find(
          (measure: IAutoMovieInspectionDiagnostics.IMeasurement): boolean =>
            measure.name === "gap",
        )?.value;
    }
    function hasTrack(packet: IAutoMovieInspectionDiagnostics): boolean {
      return packet.findings.some(
        (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
          finding.check === "authored-track" &&
          finding.paths.some((path: string): boolean =>
            path.startsWith("film.clips[0].tracks[0]"),
          ),
      );
    }

    try {
      const playback: IAutoMovieInspectionDiagnostics[] = [];
      for (let frame: number = 0; frame < FRAMES; ++frame)
        playback.push(await observe(frame, "viewer"));
      assert.deepEqual(playback
          .map(gapOf)
          .map((gap: number | string | undefined) =>
            typeof gap === "number" ? Math.round(gap * 1000) / 1000 : gap,
          ),
        [undefined, undefined, undefined, 0.05, 0.05, undefined],
      );
      assert.ok(playback.every(hasTrack),
      );
      assert.deepEqual(await observe(3, "viewer"),
        playback[3],
      );

      const sampled: IAutoMovieInspectionDiagnostics[] = [
        await observe(2, "capture"),
        await observe(3, "capture"),
        await observe(4, "capture"),
      ];
      const capture: IAutoMovieInspectionDiagnostics.IAudit =
        AutoMovieRenderInspectionMarks.reduceEpisodes(sampled);
      const support: IAutoMovieInspectionDiagnostics.IEpisode | undefined =
        capture.episodes.find(
          (episode: IAutoMovieInspectionDiagnostics.IEpisode): boolean =>
            episode.first.finding.check === "support",
        );
      assert.ok(support?.first.time.outputFrame === 3 && support.samples === 2,
      );

      const delivery: IAutoMovieInspectionDiagnostics[] = [];
      for (let frame: number = 0; frame < FRAMES; ++frame)
        delivery.push(await observe(frame, "delivery"));
      const audit: IAutoMovieInspectionDiagnostics.IAudit =
        AutoMovieRenderInspectionMarks.reduceEpisodes(delivery, FRAMES);
      assert.ok(audit.observedOutputFrames === FRAMES && audit.hasBlockingFinding,
      );
    } finally {
      subject.dispose();
    }
  });

  /** Output frames per second of the inspected film. */
  const FPS: number = 10;

  /** Output frames of the inspected film. */
  const FRAMES: number = 6;
});

describe("film mark demand", (): void => {
  test("reads the film's own marks only when a placed request needs them, as last placed", async (): Promise<void> => {
    let placed: number = 0;
    const reads: string[] = [];
    const production: IAutoMovieRenderFilmProduction = {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      seek: (seconds: number): void => {
        placed = seconds;
      },
      dispose: (): void => {},
      marks(seconds: number): readonly IAutoMovieMark[] {
        assert.ok(this === production);
        assert.deepEqual(seconds, placed);
        reads.push("custom");
        return [
          InspectionScene.mark("hero/witness", "witness/custom", 0x007bff, {
            type: "arrows",
            origins: [0, 0, 0],
            vectors: [1, 0, 0],
          }),
        ];
      },
    };
    const instance: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject("marks", {
      durationSeconds: 2,
      fps: 4,
      create: async (): Promise<IAutoMovieRenderFilmProduction> => production,
    }).create();
    const draw: AutoMovieRenderDrawPlacement = new AutoMovieRenderDrawPlacement(
      "marks",
      instance,
      { localClippingEnabled: false },
    );
    try {
      await draw.inspect(InspectionScene.ask({}), 1);
      assert.deepEqual(reads.splice(0), []);
      // A kind that nobody declared is found by asking for the marks.
      await draw.inspect(InspectionScene.ask({ color: [{ pattern: "witness/custom", color: 0xc04030 }] }), 1);
      assert.deepEqual(reads.splice(0), ["custom"]);
      const marked = await draw.inspect(InspectionScene.ask({ marks: ["witness"] }), 0.5);
      assert.deepEqual(marked.selected, ["hero/witness"]);
    } finally {
      draw.restore();
      instance.dispose();
    }
  });
});
