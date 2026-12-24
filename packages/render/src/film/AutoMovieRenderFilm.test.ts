import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieConstraintViolation,
  IAutoMovieContactReceipt,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionRequest,
  IAutoMovieMark,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSupportWrench,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawPlacement,
  AutoMovieRenderFilm,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionMarks,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
  type IAutoMovieRenderFilmProduction,
  type IAutoMovieRenderInspectionHandle,
} from "../index";
import { listDrawFaults } from "../internal/draw-faults/listDrawFaults";
import { InspectionScene } from "../internal/test/render/InspectionScene";

describe("film inspection", (): void => {
  test("draws a human performance without a verdict reader and says that nothing judges it", async (): Promise<void> => {
    let disposals: number = 0;
    const subject: IAutoMovieRenderDrawSubject = AutoMovieRenderFilm.subject("cast", {
      durationSeconds: 1,
      fps: 24,
      create: async (): Promise<IAutoMovieRenderFilmProduction<unknown>> => ({
        scene: new THREE.Scene(),
        camera: new THREE.PerspectiveCamera(),
        seek: (): void => {},
        dispose: (): void => { ++disposals; },
        humanPerformance: (): unknown => ({}),
      }),
    });
    const mounted: IAutoMovieRenderDrawScene = await subject.create();
    const told: readonly IAutoMovieInspectionDiagnostics.IFinding[] = listDrawFaults(mounted.scene).findings;
    assert.deepEqual(told.map(({ code }): string => code), ["performance-unread"]);
    assert.match(told[0]!.message, /AutoMovieMotionHumanVerdictInspection\.read/u);
    assert.equal(disposals, 0);
    mounted.dispose();
    assert.equal(disposals, 1);
  });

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
   * 5. The film's supplied performance report is asked for once however many capture
   *    and delivery samples read it and never by playback; each capture packet
   *    holds its `partner` verdict at the violation's own second with each
   *    observation at the packet's sample time, and playback packets hold no
   *    verdict finding or coverage.
   *
   */
  test("reports playback, reverse seek, capture and delivery packets and asks for the verdict report once", async (): Promise<void> => {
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

    const violation: IAutoMovieMotionHumanVerdicts.IFinding = {
      check: "partner",
      subject: "a+b",
      act: "stand",
      instance: 1,
      value: 0.05,
      limit: 0.01,
      time: 0.2,
      where: "a/calf and b/calf",
    };
    let asked: number = 0;
    const production: IAutoMovieRenderFilmProduction<IAutoMovieMotionHumanVerdicts.IReport> =
      {
        scene,
        camera,
        humanPerformance: (): IAutoMovieMotionHumanVerdicts.IReport => {
          ++asked;
          return { clean: false, findings: [violation] };
        },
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
      (
        source: IAutoMovieMotionHumanVerdicts.IReport,
      ): IAutoMovieRenderFilmProduction.IVerdicts =>
        verdictPacket(source),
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
    function isVerdict(row: { check: string }): boolean {
      return row.check.startsWith("human-");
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
      assert.ok(asked === 0 &&
          playback.every(
            (packet: IAutoMovieInspectionDiagnostics): boolean =>
              !packet.findings.some(isVerdict) &&
              !packet.coverage.some(isVerdict),
          ),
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

      for (const packet of sampled) {
        const found: IAutoMovieInspectionDiagnostics.IFinding | undefined =
          packet.findings.find(
            (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
              finding.check === "human-partner",
          );
        assert.deepEqual(found?.witness.measurements?.find(
            (measure: IAutoMovieInspectionDiagnostics.IMeasurement): boolean =>
              measure.name === "seconds",
          )?.value,
          violation.time,
        );
        assert.ok(found?.witness.time === undefined &&
            packet.coverage.some(
              (row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
                row.check === "human-partner" && row.key === "a+b" && row.success,
            ),
        );
      }
      const partner: IAutoMovieInspectionDiagnostics.IEpisode | undefined =
        capture.episodes.find(
          (episode: IAutoMovieInspectionDiagnostics.IEpisode): boolean =>
            episode.first.finding.check === "human-partner",
        );
      assert.ok(partner?.first.time.outputFrame === 2 && partner.samples === 3,
      );

      const delivery: IAutoMovieInspectionDiagnostics[] = [];
      for (let frame: number = 0; frame < FRAMES; ++frame)
        delivery.push(await observe(frame, "delivery"));
      const audit: IAutoMovieInspectionDiagnostics.IAudit =
        AutoMovieRenderInspectionMarks.reduceEpisodes(delivery, FRAMES);
      assert.ok(audit.observedOutputFrames === FRAMES && audit.hasBlockingFinding,
      );
      assert.deepEqual(asked,
        1,
      );
    } finally {
      subject.dispose();
    }
  });

  /** Output frames per second of the inspected film. */
  const FPS: number = 10;

  /** Output frames of the inspected film. */
  const FRAMES: number = 6;

  /**
   * The inspection packet of a verdict report: each finding of a pair or
   * performer as a confirmed error at its own second, with a checked row.
   *
   * It stands for the motion package's report reader, which the renderer only
   * receives as the production's verdict adapter.
   */
  function verdictPacket(
    report: IAutoMovieMotionHumanVerdicts.IReport,
  ): IAutoMovieRenderFilmProduction.IVerdicts {
    return {
      findings: report.findings.map(
        (
          finding: IAutoMovieMotionHumanVerdicts.IFinding,
        ): IAutoMovieInspectionDiagnostics.IFinding => ({
          check: `human-${finding.check}`,
          key: finding.subject,
          code: `${finding.check}-exceeded`,
          paths: ["film.performers[0]", "film.performers[1]"],
          category: "error",
          confidence: "confirmed",
          message: `${finding.check} ${finding.value} exceeds ${finding.limit}`,
          witness: {
            rank: finding.value / finding.limit,
            measurements: [{ name: "seconds", value: finding.time, unit: "s" }],
          },
        }),
      ),
      coverage: report.findings.map(
        (
          finding: IAutoMovieMotionHumanVerdicts.IFinding,
        ): IAutoMovieInspectionDiagnostics.ICoverage => ({
          check: `human-${finding.check}`,
          key: finding.subject,
          required: true,
          success: true,
        }),
      ),
    };
  }
});

describe("film mark demand", (): void => {
  /**
   * Film mark readers follow the placed request and clock.
   *
   * Scenarios:
   *
   * 1. Plain placement skips all mark readers. An undeclared custom kind still
   *    admits a colour-only request without reading the film's physical marks.
   * 2. Contact and support requests read only their selected physical families.
   *    An in-place change to a live receipt is present on the next placement.
   * 3. Mount-lifetime histories are prepared once across request changes, later
   *    and repeated reverse seeks. The declarations admit a silent frame, a
   *    contact step ends at its right boundary, and support expires independently.
   *
   */
  test("reads only the mark families a placed request selects, preparing histories once per mount", async (): Promise<void> => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const sample: IAutoMovieContactReceipt.ISample = {
      start: 1,
      end: 1.25,
      impulse: 10,
      point: origin,
      normal: { x: 0, y: 1, z: 0 },
      separation: 0,
      compression: 0,
    };
    const a: IAutoMovieContactReceipt["a"] = {
      body: "hero",
      bone: "hand",
      shape: "palm",
      material: "skin",
    };
    let prepared: number = 0;
    const receipt: IAutoMovieContactReceipt = {
      ...sample,
      id: "touch",
      source: "solver",
      get a(): IAutoMovieContactReceipt["a"] {
        ++prepared;
        return a;
      },
      b: { body: "floor", bone: "root", shape: "plane", material: "stone" },
      samples: [sample],
    };
    const receipts: readonly IAutoMovieContactReceipt[] = [receipt];
    const wrench: IAutoMoviePhysicalSupportWrench = {
      body: "hero",
      time: 1,
      origin,
      requested: { force: { x: 0, y: 1, z: 0 }, torque: origin },
      allocated: { force: { x: 0, y: 1, z: 0 }, torque: origin },
      residual: { force: origin, torque: origin },
      pointCount: 1,
    };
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
        assert.ok(this === production,
        );
        assert.deepEqual(seconds,
          placed,
        );
        reads.push("custom");
        return [
          InspectionScene.mark("hero/witness", "witness/custom", 0x007bff, {
            type: "arrows",
            origins: [0, 0, 0],
            vectors: [1, 0, 0],
          }),
        ];
      },
      performance: {
        bodies: [],
        frame: (): IAutoMoviePhysicalFrame => {
          reads.push("frame");
          return { time: placed, bodies: {} };
        },
        contacts: (): readonly IAutoMovieContactReceipt[] => {
          reads.push("contact");
          return receipts;
        },
        supports: (): IAutoMovieRenderFilmProduction.ISupportHistory => {
          reads.push("support");
          return { wrenches: [wrench], interval: 0.5 };
        },
        metresPerNewton: 0.01,
        maximumArrowLength: 0.2,
      },
    };
    const subject: IAutoMovieRenderDrawSubject = AutoMovieRenderFilm.subject(
      "marks",
      {
        durationSeconds: 2,
        fps: 4,
        create: async (): Promise<IAutoMovieRenderFilmProduction> => production,
      },
    );
    const instance: IAutoMovieRenderDrawScene = await subject.create();
    const renderer = { localClippingEnabled: false };
    const draw: AutoMovieRenderDrawPlacement = new AutoMovieRenderDrawPlacement(
      "marks",
      instance,
      renderer,
    );

    try {
      await draw.inspect(InspectionScene.ask({}), 1);
      assert.deepEqual(reads.splice(0), []);
      await draw.inspect(
        InspectionScene.ask({
          color: [{ pattern: "witness/custom", color: 0xc04030 }],
        }),
        1,
      );
      assert.deepEqual(reads.splice(0),
        ["custom"],
      );
      const contact: IAutoMovieInspectionRequest = InspectionScene.ask({
        marks: ["contact/*"],
      });
      const first: IAutoMovieRenderInspectionHandle = await draw.inspect(
        contact,
        1,
      );
      assert.deepEqual(first.selected, [
        "hero/hand/contact/touch",
        "floor/root/contact/touch",
      ]);
      assert.deepEqual(reads.splice(0),
        ["custom", "contact"],
      );
      receipt.id = "replaced";
      assert.deepEqual((await draw.inspect(contact, 1)).selected,
        ["hero/hand/contact/replaced", "floor/root/contact/replaced"],
      );
      reads.splice(0);
      assert.deepEqual((await draw.inspect(InspectionScene.ask({ marks: ["support/*"] }), 1)).selected,
        ["hero/support/allocated"],
      );
      assert.deepEqual(reads.splice(0),
        ["support", "custom"],
      );
    } finally {
      draw.restore();
      instance.dispose();
    }

    let supportPrepared: number = 0;
    const wrenches: readonly IAutoMoviePhysicalSupportWrench[] = [wrench];
    production.performance!.contacts = receipts;
    production.performance!.supports = {
      get wrenches(): readonly IAutoMoviePhysicalSupportWrench[] {
        ++supportPrepared;
        return wrenches;
      },
      interval: 0.5,
    };
    const stable: IAutoMovieRenderDrawScene = await subject.create();
    const playback: AutoMovieRenderDrawPlacement =
      new AutoMovieRenderDrawPlacement("marks", stable, renderer);
    try {
      const both: IAutoMovieInspectionRequest = InspectionScene.ask({
        marks: ["contact", "support"],
      });
      const count = async (seconds: number): Promise<number> =>
        (await playback.inspect(both, seconds)).selected.length;
      assert.deepEqual(await count(0.75),
        0,
      );
      const afterPrepare: number = prepared;
      assert.ok(afterPrepare > 0,
      );
      assert.deepEqual([await count(1), await count(1.25), await count(1.5), await count(1)],
        [3, 1, 0, 3],
      );
      await playback.inspect(InspectionScene.ask({ marks: ["contact/*"] }), 1);
      assert.deepEqual([prepared, supportPrepared],
        [afterPrepare, 1],
      );
    } finally {
      playback.restore();
      stable.dispose();
    }
  });
});
