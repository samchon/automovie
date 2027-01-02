import { nclose, nrows, ulps, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, test, vi } from "vitest";
import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieFilmOptics,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionTrail,
  IAutoMovieMark,
  IAutoMoviePlaybackEvent,
} from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  AutoMovieRenderFilm,
  AutoMovieRenderInspectionEffect,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderFilmProduction,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import {
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorScene,
  type IAutoMovieViewerInspectorSceneHost,
} from "../../index";
import * as THREE from "three";

import { createCutRecording } from "../test/viewer/createCutRecording";
import { createPageRecording } from "../test/viewer/createPageRecording";
import { filmResponseRendererFields } from "../test/viewer/filmResponseRendererFields";
import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";

import { InspectorTimeReadout } from "../inspection-ui/InspectorTimeReadout";
import { prepareInspectorSecond } from "./prepareInspectorSecond";
import { describeInspectorPicks } from "./describeInspectorPicks";
import { findInspectorPass } from "./findInspectorPass";
import { formatInspectorSecond } from "./formatInspectorSecond";
import { prepareInspectorPasses } from "./prepareInspectorPasses";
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

  test("starts at the first second of a request applied while the subject gets ready", async (): Promise<void> => {
    const host = new InspectorMountRecording.Host();
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const subject = new InspectorMountRecording.Subject(2);
    const report = new InspectorMountRecording.Report();
    subject.hold = true;
    const mounted = mountInspectorScene({
      name: "recorded", subject, request, playhead, host, report,
    });
    try {
      await subject.arrive();
      const instance = subject.instance!;
      assert.deepEqual(instance.seeks, [0.25]);
      mounted.apply(readInspectorAddress("marks=contact&at=1"));
      await instance.settle();
      assert.deepEqual(instance.seeks, [0.25, 1]);
      assert.equal(report.facts.length, 0);
      // The same first second needs no further seek.
      mounted.apply(readInspectorAddress("at=1"));
      await instance.settle();
      assert.deepEqual(instance.seeks, [0.25, 1]);
      assert.equal(report.facts.length, 1);
      assert.equal(playhead.getSnapshot().seconds, 1);
      // The facts list the marks of that second, the contact among them.
      assert.equal(report.facts[0]!.marks.length, 2);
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

  test("renders the placed scene itself in a surface pass without a WebGL renderer", async (): Promise<void> => {
    const { host, report, subject, mounted } = await mountRecorded(readInspectorAddress("at=1&shade=clay"));
    try {
      const renderer = host.renderers[0]!;
      const drawn: [THREE.Object3D, string][] = [];
      renderer.render = (scene: THREE.Object3D): void => {
        const hero = scene.getObjectByName("hero") as THREE.Mesh;
        drawn.push([scene, (hero.material as THREE.Material).type]);
      };
      await host.run(0);
      assert.deepEqual(report.errors, []);
      assert.equal(drawn.length, 1);
      assert.equal(drawn[0]![0], subject.instance!.scene);
      assert.equal(drawn[0]![1], "MeshLambertMaterial");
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
      // The clock stands halfway between two of the subject's 30 frames a second and shows the earlier one.
      assert.equal(playhead.cursor, 0.75);
      assert.equal(subject.instance!.seeks.at(-1), 22 / 30);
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
      await host.run(16);
      assert.equal(report.refusals.length, 1);
      assert.equal(report.refusals[0]![0], request);
      // The refused request asked for second 0; the kept one samples 0.25.
      assert.equal(playhead.getSnapshot().seconds, 0.25);
      assert.deepEqual(report.legends.at(-1), []);
      mounted.apply(readInspectorAddress("marks=contact*&at=1"));
      assert.equal(playhead.getSnapshot().seconds, 1);
      const drawn: number = renderer.renders;
      await host.run(100);
      assert.equal(report.refusals.length, 1);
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

describe("scene mount samples of a paused picture", () => {
  /** Mount a subject, with 3 moments of a shutter or none, on a page. */
  async function mountPaused(
    averaged: boolean,
    address: string = "at=1",
    extra: Pick<IAutoMovieRenderDrawScene, "optics" | "shading"> = {},
  ) {
    const { host, clock, opened, placed, targets }: createPageRecording.IRecording =
      createPageRecording();
    const instance = Object.assign(
      new InspectorMountRecording.Instance(4, new InspectorMountRecording.Subject(4)),
      extra,
      averaged
        ? {
            optics: (): IAutoMovieFilmOptics => ({
              ev100: 9,
              toneMapping: "none",
              shutter: { angle: 180 },
              samples: 3,
            }),
          }
        : {},
    );
    const told: string[] = [];
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const report = Object.assign(new InspectorMountRecording.Report(), {
      precision: ({
        status,
        side,
        moments,
      }: IAutoMovieViewerInspectorScene.IPrecision): void => {
        told.push(
          `${status} ${side.drawn}${moments === null ? "" : ` ${moments.drawn}/${moments.of}`}`,
        );
      },
    });
    const mounted: IAutoMovieViewerInspectorScene = mountInspectorScene({
      ...{ name: "recorded", subject: { create: async () => instance } },
      ...{ request: readInspectorAddress(address), playhead, host, report },
    });
    await clock.run(0);
    instance.seeks.length = 0;
    return { mounted, clock, opened, placed, targets, instance, told, playhead, report };
  }

  test("searches the occlusion of a delivered picture once an output pixel in each sample", async (): Promise<void> => {
    const optics: IAutoMovieFilmOptics = {
      ...{ ev100: 9, samples: 4, shutter: { angle: 180 } },
      toneMapping: "none",
    };
    const { mounted, clock, placed, targets, report } = await mountPaused(false, "at=1", {
      optics: (): IAutoMovieFilmOptics => optics,
      shading: () => ({ occlusion: { radius: 0.4 } }),
    });
    try {
      let frames: number = 0;
      while (placed.length < 1 && frames < 20) await clock.run(16 * ++frames);
      targets.length = 0;
      while (placed.length < 2 && frames < 40) await clock.run(16 * ++frames);
      assert.equal(placed.at(-1)!.canvas, "1280x720");
      // The search of each of the four samples visits another cell of an output
      // pixel, as a capture of the same second does.
      assert.equal(targets.filter((size) => size === "640x360").length, 4);
      assert.deepEqual(report.errors, []);
    } finally {
      mounted.dispose();
    }
  });

  test("shows one sample at once and the delivery's pixels a side on the next frame", async (): Promise<void> => {
    const { mounted, clock, opened, placed, told, playhead, report } = await mountPaused(false);
    try {
      await clock.run(16);
      const area = { x: 0, y: 0, width: 640, height: 360 };
      assert.deepEqual(placed, [{ ...area, canvas: "640x360" }]);
      await clock.run(32);
      await clock.run(48);
      assert.deepEqual(placed, [
        { ...area, canvas: "640x360" },
        { ...area, canvas: "1280x720" },
      ]);
      assert.equal(opened.length, 1);
      assert.deepEqual(told, ["preview 1", "delivery 2"]);

      // Playback goes back to one sample.
      playhead.play();
      await clock.run(64);
      assert.equal(placed.at(-1)!.canvas, "640x360");
      playhead.pause();
      mounted.refine(false);
      for (const nowMs of [80, 96, 112]) await clock.run(nowMs);
      assert.equal(placed.at(-1)!.canvas, "640x360");
      assert.deepEqual(report.errors, []);
    } finally {
      mounted.dispose();
    }
  });

  test("draws a surface pass by its own drawer with the settings and the size of the request", async (): Promise<void> => {
    for (const [range, first, count] of [["relative", ["640x360", "320x180"], 12], ["linear", ["canvas"], 1]] as const) {
      const { mounted, clock, targets, report } = await mountPaused(false, `at=1&shade=depth&depth=${range}`);
      try {
        targets.length = 0;
        await clock.run(16);
        assert.deepEqual(report.errors, []);
        // Only the relative range is drawn into a target of the picture's size, and halved ten times down to one pixel.
        assert.deepEqual(targets.slice(0, first.length), first, range);
        assert.deepEqual([targets.length, targets.at(-1)], [count, "canvas"], range);
      } finally {
        mounted.dispose();
      }
    }
  });

  test("leaves a pass that averages nothing as it is drawn first", async (): Promise<void> => {
    const { mounted, clock, placed, told } = await mountPaused(false, "at=1&shade=depth");
    try {
      for (const nowMs of [16, 32, 48]) await clock.run(nowMs);
      assert.deepEqual(placed.map(({ canvas }) => canvas), ["640x360"]);
      assert.deepEqual(told, ["delivery 1"]);
    } finally {
      mounted.dispose();
    }
  });

  test("draws one moment a frame, keeps the first picture until the last and drops them for a newer second", async (): Promise<void> => {
    const { mounted, clock, placed, instance, told, playhead, report } = await mountPaused(true);
    try {
      let frames: number = 0;
      while (placed.length < 2 && frames < 20) await clock.run(16 * ++frames);
      // The second itself, its three moments within the open shutter, itself.
      const [plain, first, ...rest] = instance.seeks;
      assert.deepEqual([plain, first, rest.at(-1)], [1, 1, 1]);
      const moments: number[] = rest.slice(0, -1);
      assert.equal(moments.length, 3);
      moments.forEach((at: number, index: number): void => {
        assert.ok(at < 1 && at > 1 - 0.5 / 30, `${at}`);
        if (index > 0) assert.ok(at > moments[index - 1]!);
      });
      assert.ok(frames >= 6);
      assert.deepEqual(told, [
        "preview 1",
        ...["drawing 2 1/3", "drawing 2 2/3", "drawing 2 3/3"],
        "delivery 2",
      ]);

      playhead.seek(2);
      await clock.run(400);
      await clock.run(416);
      await clock.run(432);
      const before: number = placed.length;
      instance.seeks.length = 0;
      playhead.seek(3);
      for (const nowMs of [448, 464]) await clock.run(nowMs);
      assert.equal(instance.seeks.at(-1), 3);
      assert.equal(placed.length, before + 1);
      assert.deepEqual(report.errors, []);
    } finally {
      mounted.dispose();
    }
  });
});

describe("scene mount of several pictures", () => {
  /** Mount two quads on a page and keep what is told of their pictures. */
  async function mountSheet(address: string, passes: readonly IAutoMovieRenderPass[] = []) {
    const { host, clock, opened, placed }: createPageRecording.IRecording =
      createPageRecording();
    const instance = Object.assign(
      new InspectorMountRecording.Instance(4, new InspectorMountRecording.Subject(4)),
      { passes },
    );
    const told: IAutoMovieViewerInspectorScene.IPictures[] = [];
    const picked: [IAutoMovieInspectionPick[], readonly string[]][] = [];
    const statuses: string[] = [];
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const report = Object.assign(new InspectorMountRecording.Report(), {
      pictures: (state: IAutoMovieViewerInspectorScene.IPictures): void => {
        told.push(state);
      },
      picks: (
        picks: readonly IAutoMovieInspectionPick[],
        _seconds: number,
        views: readonly string[],
      ): void => {
        picked.push([[...picks], views]);
      },
      precision: ({ status }: IAutoMovieViewerInspectorScene.IPrecision): void => {
        statuses.push(status);
      },
    });
    const mounted: IAutoMovieViewerInspectorScene = mountInspectorScene({
      ...{ name: "recorded", subject: { create: async () => instance } },
      ...{ request: readInspectorAddress(address), playhead, host, report },
    });
    await clock.run(0);
    instance.seeks.length = 0;
    return { mounted, clock, opened, placed, instance, told, picked, statuses, playhead, report };
  }

  test("draws every view in every pass of one placement, and one picture alone again", async (): Promise<void> => {
    const { mounted, clock, opened, placed, instance, told, playhead, report } =
      await mountSheet("at=1&views=front;left;top&passes=clay,depth");
    try {
      await clock.run(16);
      assert.deepEqual(report.errors, []);
      assert.deepEqual(instance.seeks, [1]);
      assert.deepEqual(opened, [{ width: 640, height: 360 }]);
      // Three rows leave 358 / 3 px, so a picture of 16:9 is 212 x 119.
      assert.deepEqual(new Set(placed.map(({ canvas }) => canvas)), new Set(["212x119"]));
      assert.equal(new Set(placed.map(({ x, y }) => `${x} ${y}`)).size, 6);
      const { pictures, missing } = told.at(-1)!;
      assert.equal(missing, 0);
      assert.deepEqual(
        pictures.map(({ view, pass, error }) => [view, pass, error]),
        ["front", "left", "top"].flatMap((view) =>
          ["clay", "depth"].map((pass) => [view, pass, null]),
        ),
      );

      // Every picture shows the second of its frame while playing.
      placed.length = 0;
      instance.seeks.length = 0;
      playhead.play();
      await clock.run(116);
      assert.equal(instance.seeks.length, 1);
      assert.equal(placed.length, 6);
      playhead.pause();

      placed.length = 0;
      mounted.apply(readInspectorAddress("at=1&views=left&shade=depth"));
      await clock.run(132);
      assert.deepEqual(placed, [
        { x: 0, y: 0, width: 640, height: 360, canvas: "640x360" },
      ]);
      assert.equal(opened.length, 2);
      assert.equal(told.at(-1)!.pictures.length, 1);
      assert.deepEqual(report.errors, []);
      assert.deepEqual(report.refusals, []);
    } finally {
      mounted.dispose();
    }
  });

  test("tells why one picture is missing, draws the others and picks through their views", async (): Promise<void> => {
    const { mounted, clock, placed, told, picked, report } = await mountSheet(
      "at=1&views=front;roof;left&passes=clay,heat&pick=0.5:0.5",
    );
    try {
      await clock.run(16);
      assert.deepEqual(report.errors, []);
      assert.deepEqual(report.refusals, []);
      assert.equal(placed.length, 2);
      const errors = told.at(-1)!.pictures.map(({ error }) => error);
      assert.deepEqual(
        errors.map((error) => error === null),
        [true, false, false, false, true, false],
      );
      assert.match(errors[1]!, /heat/u);
      assert.match(errors[2]!, /roof/u);
      assert.equal(picked.length, 1);
      assert.equal(picked[0]![0].length, 2);
      assert.deepEqual(picked[0]![1], ["front", "left"]);
    } finally {
      mounted.dispose();
    }
  });

  test("fails with its reason when no picture can be drawn", async (): Promise<void> => {
    const { mounted, clock, placed, report } = await mountSheet("at=1&views=roof;attic");
    try {
      await clock.run(16);
      assert.equal(placed.length, 0);
      assert.equal(report.errors.length, 1);
      assert.match(report.errors[0]!, /roof/u);
    } finally {
      mounted.dispose();
    }
  });

  test("draws the paused pictures that average samples as delivered, one after another", async (): Promise<void> => {
    const { mounted, clock, placed, statuses, report } = await mountSheet(
      "at=1&views=front;left&passes=clay,beauty",
    );
    try {
      for (const nowMs of [16, 32, 48, 64, 80]) await clock.run(nowMs);
      assert.deepEqual(report.errors, []);
      const [first, ...rest] = placed.map(({ canvas }) => canvas);
      const [width, height] = first!.split("x").map(Number) as [number, number];
      const fine: string = `${width * 2}x${height * 2}`;
      assert.deepEqual(rest, [first, first, first, fine, fine]);
      const places: string[] = placed.map(({ x, y }) => `${x} ${y}`);
      assert.deepEqual(places.slice(4), places.slice(2, 4));
      assert.equal(statuses.at(-1), "delivery");
      assert.ok(statuses.slice(0, -1).every((status) => status === "preview"));
    } finally {
      mounted.dispose();
    }
  });

  /** A pass of the subject that writes down when it is put on its scene and taken off. */
  function ownPass(id: string, apply: (scene: THREE.Scene) => void, restore: () => void = (): void => {}): IAutoMovieRenderPass {
    return {
      id,
      label: id,
      description: `Draws the scene ${id}.`,
      parameters: [],
      apply: (scene: THREE.Scene) => {
        apply(scene);
        return { mode: id, effects: AutoMovieRenderInspectionEffect.MATERIAL, semantic: null, restore };
      },
    };
  }

  test("preserves pass identity with and without a prepared table", () => {
    const pass = ownPass("custom", () => {});
    const instance = { passes: [pass] };
    const prepared = prepareInspectorPasses(instance.passes);
    assert.equal(findInspectorPass(instance, "custom"), pass);
    assert.equal(findInspectorPass(instance, "custom", prepared.byId), pass);
    const duplicate = { passes: [pass, pass] };
    assert.throws(() => prepareInspectorPasses(duplicate.passes), /id of another pass/u);
    assert.throws(() => findInspectorPass(duplicate, "custom"), /id of another pass/u);
    let reads = 0;
    const counted = { get passes() { ++reads; return instance.passes; } };
    for (const count of [8, 16]) {
      reads = 0;
      for (let i = 0; i < count; ++i) {
        assert.equal(findInspectorPass(counted, "custom", prepared.byId), pass);
        assert.equal(findInspectorPass(counted, "missing", prepared.byId), undefined);
      }
      assert.equal(reads, 0);
      // Unprepared negative control through the same getter scales linearly with lookup count.
      for (let i = 0; i < count; ++i) {
        assert.equal(findInspectorPass(counted, "custom"), pass);
        assert.equal(findInspectorPass(counted, "missing"), undefined);
      }
      assert.equal(reads, 2 * count);
    }
  });

  test("never gives a pass the marks to draw, and leaves them over the picture", async (): Promise<void> => {
    const given: string[] = [];
    const passes: IAutoMovieRenderPass[] = ["warm", "cold"].map((id: string) =>
      ownPass(id, (scene): void => {
        given.push(`${id} gets ${scene.children.map(({ name }) => name || "marks").join(" and ")}`);
      }),
    );
    const { mounted, clock, placed, instance, report } = await mountSheet(
      "at=1&views=front&passes=warm,cold&marks=contact", passes,
    );
    try {
      await clock.run(16);
      assert.deepEqual(report.errors, []);
      assert.equal(placed.length, 2);
      assert.deepEqual([...new Set(given)].sort(), ["cold gets hero and prop", "warm gets hero and prop"]);
      assert.deepEqual(
        instance.scene.children.map(({ name, visible }) => [name === "hero" || name === "prop", visible]),
        [[true, true], [true, true], [false, true]],
      );
    } finally {
      mounted.dispose();
    }
  });

  test("takes each pass off before the next one, and puts all of them on again after one failed", async (): Promise<void> => {
    const journal: string[] = [];
    let fails: boolean = true;
    const passes: IAutoMovieRenderPass[] = ["warm", "cold"].map((id: string) =>
      ownPass(id, (): void => {
        if (id === "cold" && fails) {
          fails = false;
          throw new Error("the cold pass failed");
        }
        journal.push(`${id} on`);
      }, (): void => void journal.push(`${id} off`)),
    );
    const { mounted, clock, placed, told, playhead, report } = await mountSheet(
      "at=1&views=front&passes=beauty,warm,cold", passes,
    );
    try {
      await clock.run(16);
      assert.deepEqual(report.errors, []);
      assert.equal(placed.length, 2);
      assert.deepEqual(
        told.at(-1)!.pictures.map(({ pass, error }) => [pass, error]),
        [["beauty", null], ["warm", null], ["cold", "the cold pass failed"]],
      );
      assert.deepEqual(journal, ["warm on", "warm off"]);

      // The warm pass is no longer on the scene, so the next frame puts it on again.
      playhead.seek(1.5);
      await clock.run(32);
      assert.deepEqual(report.errors, []);
      assert.equal(placed.length, 5);
      assert.deepEqual(told.at(-1)!.pictures.map(({ error }) => error), [null, null, null]);
      assert.deepEqual(journal, ["warm on", "warm off", "warm on", "warm off", "cold on"]);
    } finally {
      mounted.dispose();
    }
    assert.equal(journal.at(-1), "cold off");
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
      // The film view stands where the film camera stands, in the raster's
      // shape, and the film camera keeps its own.
      const shown: THREE.Camera = renderer.cameras.at(-1)!;
      assert.notEqual(shown, film);
      assert.deepEqual(shown.matrixWorld.elements, film.matrixWorld.elements);
      const { elements } = shown.projectionMatrix;
      assert.equal(elements[5], film.projectionMatrix.elements[5]);
      assert.ok(nclose(elements[5]! / elements[0]!, 2, 1e-12));
      assert.equal(film.aspect, 1);
      assert.equal(film.projectionMatrix.elements[0], film.projectionMatrix.elements[5]);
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
          pick.hits.map((hit) => [hit.path, hit.attributes.map(({ value }) => value), hit.opaque]),
        ),
        [
          [["hero", ["hero", "MeshBasicMaterial"], true]],
          [],
          [["prop", ["prop", "MeshBasicMaterial"], true]],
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
      const { picks, pixels } = report.picked[0]!;
      // One of 360 pixels spans 16 mm at 8 m, so a place has two decimals.
      const pixel: number = (2 * 8 * Math.tan(Math.PI / 9)) / 360;
      assert.deepEqual(pixels.map((spans) => spans.length), [1, 0, 1]);
      for (const span of pixels.flat()) assert.ok(nclose(span, pixel, 1e-9));
      const hits = (path: string, at: number) => [{
        path,
        rows: [
          `node ${path}`,
          "material type MeshBasicMaterial",
          "opaque",
          "depth 8 m",
          `at (${Number(at.toFixed(2))} m, 0 m, 0 m)`,
        ],
      }];
      assert.deepEqual(describeInspectorPicks(request.inspection.pick, picks, pixels), [
        {
          label: "1", point: "u 0.3, v 0.5",
          hits: hits("hero", x), skipped: [], failures: [],
        },
        { label: "2", point: "u 0.5, v 0.5", hits: [], skipped: [], failures: [] },
        {
          label: "3", point: "u 0.7, v 0.5",
          hits: hits("prop", -x), skipped: [], failures: [],
        },
      ]);
      assert.deepEqual(describeInspectorPicks(request.inspection.pick, [], []).map((entry) => entry.hits), [null, null, null]);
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
    const { subject, calls } = createCutRecording(null);
    const reads: number[] = [];
    subject.motionTrails = {
      channels: [
        {
          owner: "the test",
          path: "hero",
          id: "second",
          label: "Second read",
          unit: "s",
          type: "scalar",
          read(query): number {
            reads.push(query.time.filmTime);
            return query.time.filmTime;
          },
        },
      ],
    };
    const seek = subject.seek;
    let hold: Promise<void> | undefined;
    subject.seek = async (seconds: number): Promise<void> => {
      await seek(seconds);
      if (seconds === 1) await hold;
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
      assert.ok(nrows(positions(), [[2]], ulps(4, 4)), "present origin");
      // The rest of the request is painted before its trail is sampled.
      frame!(0);
      await settle();
      assert.ok(nrows(positions(), [[2]], ulps(4, 4)), "untraced origin");
      assert.equal(paints, 1);
      assert.deepEqual(legend, []);
      frame!(16);
      await settle();
      assert.ok(nrows(positions(), [[1.5], [2.5], [2], [2]], ulps(4, 4)), "sampled origins");
      assert.equal(playhead.getSnapshot().seconds, 2);
      assert.equal(paints, 2);
      assert.deepEqual(legend.map(({ label, count }) => [label, count]), [
        ["trail", 2],
        ["trail at the drawn second", 1],
      ]);
      assert.ok(nrows([reads], [[1.5, 2.5, 2]], ulps(4, 4)), "source reads");
      assert.equal(reports.length, 1);
      assert.equal(reports[0]!.seconds, 2);
      assert.equal(reports[0]!.paints, 2);
      assert.deepEqual(
        reports[0]!.trails.map(({ samples, channels, positions }) => ({
          positions,
          samples: samples?.map(({ time, entry }) => ({ time, entry })),
          values: channels.map(({ id, values }) => [id, values]),
        })),
        [
          {
            positions: [-1, 0, -5],
            samples: [
              {
                time: { filmTime: 1.5, outputFrame: 36, shot: { path: "shot:a", time: 2.5 } },
                entry: 0,
              },
            ],
            values: [["second", [1.5]]],
          },
          {
            positions: [1, 0, -5, 1, 0, -5],
            samples: [
              {
                time: { filmTime: 2, outputFrame: 48, shot: { path: "shot:b", time: 0 } },
                entry: 1,
              },
              {
                time: { filmTime: 2.5, outputFrame: 60, shot: { path: "shot:b", time: 0.5 } },
                entry: 1,
              },
            ],
            values: [["second", [2, 2.5]]],
          },
        ],
      );

      hold = held;
      mounted.apply(readInspectorAddress("at=2&trail=hero&reach=1&ticks=2&marks=trail,trail/now"));
      frame!(100);
      await settle();
      // The wider window keeps 1.5, 2 and 2.5 and starts with its own first second.
      assert.ok(nrows(positions(), [[1]], ulps(4, 4)), "late origins");
      mounted.apply(readInspectorAddress("at=3"));
      release();
      await settle();
      // The held trail is discarded without a paint.
      assert.equal(paints, 2);
      assert.ok(nrows(positions(), [], ulps(4, 4)), "no origins");
      assert.equal(playhead.getSnapshot().seconds, 3);
      frame!(200);
      await settle();
      assert.equal(paints, 3);
      assert.ok(nrows(positions(), [[3]], ulps(4, 4)), "settled origin");
      assert.deepEqual(legend, []);

      playhead.play();
      frame!(450);
      await settle();
      assert.equal(paints, 4);
      assert.ok(nrows(positions(), [[3.25]], ulps(4, 4)), "played origin");
      assert.deepEqual(reports.slice(1), [{ trails: [], seconds: 2, paints: 2 }]);
      assert.ok(nrows([reads], [[1.5, 2.5, 2]], ulps(4, 4)), "all source reads");
      assert.deepEqual(errors, []);
    } finally {
      release();
      mounted.dispose();
    }
  });

  /*
   * The trail source of this subject always throws. The link also hides a part,
   * which is hidden in the first picture and stays hidden after the trail is
   * refused, and the page hears that it waited for the trail.
   */
  test("shows the rest of a link at once and keeps it when the trail cannot be read", async (): Promise<void> => {
    const host = new InspectorMountRecording.Host();
    const subject = new InspectorMountRecording.Subject(2);
    const sampling: boolean[] = [];
    const report = Object.assign(new InspectorMountRecording.Report(), {
      sampling: (active: boolean): void => {
        sampling.push(active);
      },
    });
    const mounted = mountInspectorScene({
      name: "gearbox",
      subject: {
        create: async (): Promise<IAutoMovieRenderDrawScene> => {
          void subject.create();
          await subject.arrive();
          return Object.assign(subject.instance!, {
            motionTrails: {
              continuity: (): never => {
                throw new Error("no shaft angle");
              },
            },
          });
        },
      },
      request: readInspectorAddress("at=0.5&hide=prop&trail=hero&marks=trail"),
      playhead: new AutoMovieViewerInspectorPlayhead(),
      host,
      report,
    });
    try {
      await settle();
      await settle();
      await host.run(0);
      const prop: THREE.Object3D = subject.instance!.scene.getObjectByName("prop")!;
      assert.equal(host.renderers[0]!.renders, 1);
      assert.equal(prop.layers.mask, 0);
      assert.equal(report.refusals.length, 0);
      await host.run(16);
      await settle();
      assert.deepEqual(sampling, [true, false]);
      assert.equal(report.refusals.length, 1);
      const [kept, reason] = report.refusals[0]!;
      assert.ok(reason.includes("no shaft angle"), reason);
      assert.deepEqual(kept.inspection.hide, ["prop"]);
      assert.deepEqual([kept.inspection.trail, kept.inspection.marks], [[], []]);
      await host.run(32);
      assert.equal(prop.layers.mask, 0);
      assert.equal(host.renderers[0]!.renders, 2);
      assert.deepEqual(report.errors, []);
    } finally {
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
    const recorded = createCutRecording({
      kind: "crossDissolve",
      duration: 1,
    });
    const calls: createCutRecording.ICall[] = recorded.calls;
    const subject: IAutoMovieRenderDrawScene = {
      ...recorded.subject,
      playedCues: [0, 1].map(
        (entry: number): IAutoMoviePlaybackEvent => ({
          id: "contact",
          kind: "begin",
          shotTime: entry === 0 ? 2.25 : 0.75,
          globalTime: entry === 0 ? 1.25 : 1.75,
          entry,
          shot: entry === 0 ? "shot:a" : "shot:b",
          bodies: ["actor"],
          point: null,
          normal: null,
          impulse: null,
          speed: null,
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
    const alone: (string | null)[] = [];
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
        alone: (shot: string | null): void => {
          alone.push(shot);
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
      // Without a compositor each picture shows its heavier shot alone.
      assert.deepEqual(alone, ["shot:a", "shot:b"]);
    } finally {
      mounted.dispose();
    }
  });
});

/** The recording report, also keeping every picks report. */
class PickReport extends InspectorMountRecording.Report {
  /** Every picks report, in order. */
  public readonly picked: IPicked[] = [];

  /** Keep the picks, their second and what a pixel spans at their hits. */
  public picks(
    picks: readonly IAutoMovieInspectionPick[],
    seconds: number,
    _views: readonly string[],
    pixels: readonly (readonly number[])[],
  ): void {
    this.picked.push({ picks, seconds, pixels });
  }
}

/** One picks report. */
/**
 * An opted-in subject keeps an inspection that leaves the observed scene
 * unchanged, and restores one that changes it before each observation.
 *
 * Scenarios:
 *
 * 1. Under the default request, three painted seconds render with one and the same
 *    inspection overlay group, so the inspection is applied once, and each
 *    observation sees the prop on its own layer.
 * 2. After a request that hides the prop, each of two observations still sees the
 *    prop on its own layer, and each painted second renders with a newly
 *    applied overlay group with the prop off every layer.
 * 3. Returning to a request that changes nothing applies it once more, then keeps
 *    it across the following seconds.
 */
describe("scene mount inspection reapplication", () => {
  test("keeps an inspection that leaves the observed scene and restores one that changes it", async (): Promise<void> => {
    const scene: THREE.Scene = new THREE.Scene();
    const prop: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    prop.name = "prop";
    scene.add(prop);
    const observedMasks: number[] = [];
    let inspectionReads: number = 0;
    const subject: IAutoMovieRenderDrawScene = {
      scene,
      camera: new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 50),
      durationSeconds: 1,
      fps: 24,
      width: 640,
      height: 360,
      get markKinds(): readonly string[] {
        inspectionReads += 1;
        return [];
      },
      seek: async (): Promise<void> => {},
      inspectPlaced: (sample: IAutoMovieRenderDrawScene.IPlacedSample): IAutoMovieInspectionDiagnostics => {
        observedMasks.push(prop.layers.mask);
        return { scope: "s", time: sample.time, findings: [], coverage: [] };
      },
      dispose: (): void => {},
    };
    const rendered: { applications: number; children: number; mask: number }[] = [];
    let frame: FrameRequestCallback | undefined;
    const host: IAutoMovieViewerInspectorSceneHost = {
      size: (): IAutoMovieViewerInspectorSceneHost.ISize => ({ width: 320, height: 180, pixelRatio: 1 }),
      requestFrame: (callback: FrameRequestCallback): number => {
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
          render: (): void => {
            rendered.push({
              applications: inspectionReads,
              children: scene.children.length,
              mask: prop.layers.mask,
            });
          },
        },
      }),
    };
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const report = new InspectorMountRecording.Report();
    const mounted: IAutoMovieViewerInspectorScene = mountInspectorScene({
      subject: { create: async (): Promise<IAutoMovieRenderDrawScene> => subject },
      name: "s",
      request: readInspectorAddress("at=0"),
      playhead,
      host,
      report,
    });
    let timestamp: number = 0;
    async function visit(seconds: number): Promise<void> {
      playhead.seek(seconds);
      frame!((timestamp += 16));
      await settle();
    }
    try {
      await settle();

      // 1. The default request is applied once and adds no empty overlay group.
      for (const seconds of [0.25, 0.5, 0.75]) await visit(seconds);
      const kept: number | undefined = rendered[0]?.applications;
      assert.equal(rendered.length, 3);
      assert.ok(kept !== undefined && kept <= 2, "arrival reads facts and applies the default inspection at most once each");
      assert.ok(rendered.every((entry): boolean => entry.applications === kept), "the default inspection is kept across painted seconds");
      assert.ok(rendered.every((entry): boolean => entry.children === 1), "the default inspection leaves no empty overlay group in the scene");
      assert.ok(observedMasks.every((mask: number): boolean => mask === 1));

      // 2. A hiding request is restored for every observation and re-applied after it.
      mounted.apply(readInspectorAddress("at=0.75&hide=prop"));
      for (const seconds of [0.25, 0.5]) await visit(seconds);
      const hiding: typeof rendered = rendered.slice(3);
      assert.equal(hiding.length, 2);
      assert.deepEqual(
        hiding.map((entry): number => entry.applications),
        [kept! + 1, kept! + 2],
        "a hiding inspection is re-applied after each observation",
      );
      assert.ok(hiding.every((entry): boolean => entry.mask === 0));
      assert.ok(observedMasks.every((mask: number): boolean => mask === 1), "each observation sees the prop on its own layer");

      // 3. Back to a request that changes nothing.
      mounted.apply(readInspectorAddress("at=0.5"));
      for (const seconds of [0.25, 0.75]) await visit(seconds);
      const back: typeof rendered = rendered.slice(5);
      assert.ok(back.length >= 2);
      assert.equal(back.at(-1)!.applications, back.at(-2)!.applications, "the returning request is applied once and then kept");
      assert.equal(back.at(-1)!.children, 1);
      assert.equal(back.at(-1)!.mask, 1);
      assert.deepEqual([report.errors, report.refusals], [[], []]);
    } finally {
      mounted.dispose();
    }
  });

  /*
   * A subject with one step of its own and no `inspectPlaced`: the step reads
   * the layers of a prop that the request hides. A second step draws, and this
   * host has no renderer for it.
   */
  test("runs a step the mount does not know on the scene as placed", async (): Promise<void> => {
    const seen: number[] = [];
    const unprepared: (readonly string[])[] = [];
    const host = new InspectorMountRecording.Host();
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const report = Object.assign(new InspectorMountRecording.Report(), {
      unprepared: (steps: readonly string[]): void => {
        unprepared.push(steps);
      },
    });
    const prop: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshBasicMaterial(),
    );
    prop.name = "prop";
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(prop);
    const subject: IAutoMovieRenderDrawScene = {
      scene,
      camera: new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 50),
      durationSeconds: 1,
      fps: 24,
      width: 640,
      height: 360,
      placedSteps: [
        {
          id: "gap",
          phase: "observe",
          disturbedBy: AutoMovieRenderInspectionEffect.VISIBILITY,
          run: (): undefined => {
            seen.push(prop.layers.mask);
          },
        },
        {
          id: "mirror",
          phase: "prepare",
          disturbedBy: AutoMovieRenderInspectionEffect.APPEARANCE,
          run: (): void => {
            throw new Error("There is no renderer to draw the mirror with.");
          },
        },
      ],
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
    };
    const mounted: IAutoMovieViewerInspectorScene = mountInspectorScene({
      subject: { create: async (): Promise<IAutoMovieRenderDrawScene> => subject },
      name: "crank",
      request: readInspectorAddress("at=0&hide=prop"),
      playhead,
      host,
      report,
    });
    try {
      await settle();
      await host.run(0);
      assert.equal(prop.layers.mask, 0);
      playhead.seek(0.5);
      await host.run(16);
      assert.deepEqual(seen, [1, 1]);
      assert.equal(prop.layers.mask, 0);
      assert.deepEqual(unprepared, [["mirror"]]);
      // 1. ID-collision correctness: distinct sequences ["a\nb"], ["a","b"], [""], [] each report once without colliding.
      const gapStep = subject.placedSteps![0]!;
      const subjectStep = subject.placedSteps![1]!;
      let frame = 1;
      for (const ids of [["a\nb"], ["a", "b"], [""], []]) {
        Object.assign(subject, {
          placedSteps: ids.map((id) => ({ ...subjectStep, id })),
        });
        playhead.seek(++frame / 120);
        await host.run(16 * frame);
      }
      assert.deepEqual(unprepared, [["mirror"], ["a\nb"], ["a", "b"], [""], []]);
      assert.deepEqual([report.errors, report.refusals], [[], []]);

      // 2. Separate N=8 and 2N=16 repeated-seek work phases with independent counters and no shared notifications.
      const readsByCount: number[] = [];
      for (const count of [8, 16]) {
        const beforeNotified: number = unprepared.length;
        const beforeSeen: number = seen.length;
        let stepReads: number = 0;
        let phaseReads: number = 0;
        let disturbReads: number = 0;
        const tracked = (base: typeof gapStep, id: string) => {
          const copy = { ...base, id };
          Object.defineProperty(copy, "phase", {
            enumerable: true,
            get() {
              ++phaseReads;
              return base.phase;
            },
          });
          Object.defineProperty(copy, "disturbedBy", {
            enumerable: true,
            get() {
              ++disturbReads;
              return base.disturbedBy;
            },
          });
          return copy;
        };
        const fixedSteps = [
          tracked(gapStep, gapStep.id),
          tracked({ ...subjectStep, id: `steady-${count}` }, `steady-${count}`),
        ];
        Object.defineProperty(subject, "placedSteps", {
          configurable: true,
          get() {
            ++stepReads;
            return fixedSteps;
          },
        });
        for (let i = 0; i < count; ++i) {
          playhead.seek(++frame / 120);
          await host.run(16 * frame);
        }
        // Only the first frame of each distinct steady sequence emits an unprepared notification.
        assert.equal(unprepared.length - beforeNotified, 1);
        assert.deepEqual(unprepared[unprepared.length - 1], [`steady-${count}`]);
        // Every seek frame actually executes the draw step and reads placedSteps strictly linearly in count.
        assert.equal(seen.length - beforeSeen, count);
        // Per frame, the disturbance check reads the first step's effect once, while the
        // observe and prepare phases each read both steps' phase: three readPlacedSteps
        // invocations per frame, each reading the placedSteps getter once.
        assert.equal(disturbReads, count);
        assert.equal(phaseReads, 4 * count);
        assert.ok(stepReads <= 3 * count, `stepReads=${stepReads} for N=${count}`);
        // Failing control: the pre-cache two-read pattern per phase exceeds the bound.
        let controlReads: number = 0;
        const control = {
          get placedSteps(): readonly unknown[] {
            ++controlReads;
            return fixedSteps;
          },
        };
        for (let i = 0; i < count; ++i)
          for (let phase = 0; phase < 3; ++phase) {
            if (control.placedSteps !== undefined) void control.placedSteps.length;
          }
        assert.ok(controlReads > 3 * count, `controlReads=${controlReads} for N=${count}`);
        readsByCount.push(stepReads);
      }
      assert.equal(readsByCount[1], 2 * readsByCount[0]!);
      assert.deepEqual([report.errors, report.refusals], [[], []]);
    } finally {
      mounted.dispose();
    }
    assert.equal(prop.layers.mask, 1);
  });
});

/**
 * An opted-in Inspector reads the actual asynchronous placement before its
 * review selection changes the scene.
 *
 * Scenarios:
 *
 * 1. The initial seek admits the subject. The framed draw's later pending seek
 *    emits no observation until it resolves.
 * 2. With an object hidden by the review request and a named review camera, the
 *    provider sees the original visibility, the settled world transform and the
 *    delivery camera at the delivery raster.
 * 3. One painted sample at frame three reports one confirmed error. Its red
 *    strokes are present only during the render, then leave the scene.
 * 4. Exact neighbors report the worst measured witness once when the episode
 *    closes. A backward replay paints the same cube without duplicate console
 *    evidence.
 * 5. Skipped frames and deferred coverage split episodes. After clearance, a new
 *    failure reports each of two pairs that share one actor.
 * 6. An off-grid playing streak reports its first visit once, and closes as one
 *    `playback` span of two painted samples when a seek interrupts it.
 *    Replaying its first visit is silent.
 * 7. Hidden witnesses draw no red stroke while the sample is still reported;
 *    showing them again redraws the cube. A pending seek completed after
 *    disposal produces no observation or draw.
 */
describe("scene mount placed diagnostics", () => {
  test("observes the settled placement before review edits and reports exact, playing and disposed episodes", async (): Promise<void> => {
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
    const hero: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    const prop: THREE.Mesh = new THREE.Mesh(hero.geometry, hero.material);
    hero.name = "hero";
    prop.name = "prop";
    scene.add(hero, prop);
    let seeks: number = 0;
    let completeSeek: ((value: undefined) => void) | undefined;
    const samples: IAutoMovieRenderDrawScene.IPlacedSample[] = [];
    const propMasks: number[] = [];
    const aspects: number[] = [];
    const positions: number[] = [];
    const subject: IAutoMovieRenderDrawScene = {
      scene,
      camera,
      durationSeconds: 1,
      fps: 24,
      width: 640,
      height: 360,
      views: {
        side: () => ({ position: { x: 2, y: 1, z: 4 }, target: { x: 0, y: 1, z: 0 } }),
      },
      seek: async (seconds: number): Promise<void> => {
        if (++seeks > 1)
          await new Promise<undefined>((resolve: (value: undefined) => void): void => {
            completeSeek = resolve;
          });
        hero.position.x = seeks > 1 ? seconds + 1 : 0;
      },
      inspectPlaced: (sample: IAutoMovieRenderDrawScene.IPlacedSample): IAutoMovieInspectionDiagnostics => {
        samples.push(sample);
        aspects.push(camera.aspect);
        propMasks.push(prop.layers.mask);
        positions.push(hero.matrixWorld.elements[12]!);
        const frameIndex: number | undefined = sample.time.outputFrame;
        const blocking: string[] = [5, 10, 13].includes(frameIndex ?? -1)
          ? []
          : frameIndex === 11
            ? ["prop", "stand"]
            : ["prop"];
        return {
          scope: "shot/duel",
          time: sample.time,
          findings: blocking.map((name: string): IAutoMovieInspectionDiagnostics.IFinding => ({
            check: "collision",
            key: `hero/${name}`,
            code: "penetration",
            paths: ["hero", name],
            category: "error",
            confidence: "confirmed",
            message: `Hero penetrates ${name}.`,
            witness: { point: { x: 1, y: 0, z: 0 }, rank: frameIndex },
          })),
          coverage: [
            {
              check: "collision",
              key: "hero/prop",
              required: true,
              ...(sample.time.outputFrame === 8
                ? { success: false, type: "deferred", reason: "Interactive inspection limit" }
                : { success: true }),
            },
            { check: "collision", key: "hero/stand", required: true, success: true },
          ],
        };
      },
      dispose: (): void => {
        hero.geometry.dispose();
        (hero.material as THREE.Material).dispose();
      },
    };
    const playhead = new AutoMovieViewerInspectorPlayhead();
    let frame: FrameRequestCallback | undefined;
    const renders: { camera: THREE.Camera; propMask: number; red: number }[] = [];
    const failures: (string | null)[] = [];
    const reported: IAutoMovieInspectionDiagnostics[] = [];
    const first: IAutoMovieInspectionDiagnostics.IObservation[] = [];
    const episodes: IAutoMovieInspectionDiagnostics.IEpisode[] = [];
    const bases: IAutoMovieViewerInspectorScene.EpisodeBasis[] = [];
    const legends: IAutoMovieInspectionLegendEntry[][] = [];
    const host: IAutoMovieViewerInspectorSceneHost = {
      size: (): IAutoMovieViewerInspectorSceneHost.ISize => ({ width: 320, height: 180, pixelRatio: 1 }),
      requestFrame: (callback: FrameRequestCallback): number => {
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
          render: (object: THREE.Object3D, view: THREE.Camera): void => {
            renders.push({ camera: view, propMask: prop.layers.mask, red: redStrokes(object) });
          },
        },
      }),
    };
    const mounted: IAutoMovieViewerInspectorScene = mountInspectorScene({
      subject: { create: async (): Promise<IAutoMovieRenderDrawScene> => subject },
      name: "duel",
      request: readInspectorAddress("at=0.125&views=side&hide=prop"),
      playhead,
      host,
      report: {
        ready: (): void => {},
        legend: (entries: IAutoMovieInspectionLegendEntry[]): void => {
          legends.push(entries);
        },
        labels: (): void => {},
        error: (message: string | null): void => {
          failures.push(message);
        },
        refused: (_request: IAutoMovieCapturePlanRequest, message: string): void => {
          failures.push(message);
        },
        diagnostics: (packet: IAutoMovieInspectionDiagnostics): void => {
          reported.push(packet);
        },
        diagnosticIncident: (entry: IAutoMovieViewerInspectorScene.IIncident): void => {
          if (entry.kind === "first") first.push(entry.observation);
          else {
            episodes.push(entry.episode);
            bases.push(entry.basis);
          }
        },
      },
    });

    // 1. The pending seek holds observation.
    await settle();
    frame!(0);
    assert.deepEqual([seeks, samples.length, renders.length], [2, 0, 0], "the pending seek has no diagnostic sample or render");
    completeSeek!(undefined);
    await settle();

    // 2. The observation reads the settled, unmasked scene through the delivery camera.
    const packet: IAutoMovieInspectionDiagnostics = reported[0]!;
    const observed: IAutoMovieRenderDrawScene.IPlacedSample = samples[0]!;
    assert.equal(propMasks[0], 1);
    assert.ok(nclose(positions[0]!, 1.125, ulps(4, 4)));
    assert.equal(observed.camera, camera);
    assert.ok(nclose(aspects[0]!, 16 / 9, ulps(4, 4)));
    assert.equal(camera.aspect, 1);
    assert.deepEqual([observed.width, observed.height, observed.mode], [640, 360, "viewer"]);

    // 3. One exact frame and one red stroke batch, through the review camera.
    assert.equal(packet.time.outputFrame, 3);
    assert.ok(nclose(packet.time.filmTime, 0.125, ulps(4, 4)));
    assert.equal(renders.length, 1);
    assert.notEqual(renders[0]!.camera, camera);
    assert.deepEqual([renders[0]!.propMask, renders[0]!.red, redStrokes(scene)], [0, 1, 0]);
    assert.ok(legends.at(-1)!.some((entry): boolean => entry.color === 0xff0000 && entry.count === 1));

    let timestamp: number = 16;
    async function tick(): Promise<void> {
      frame!(timestamp);
      timestamp += 16;
      completeSeek!(undefined);
      await settle();
    }
    async function visit(outputFrame: number): Promise<void> {
      playhead.seek(outputFrame / 24);
      await tick();
    }

    // 4. Neighbouring exact frames form one episode; a replay repaints.
    await visit(4);
    await visit(5);
    await visit(3);
    assert.deepEqual(
      [
        first.length,
        episodes.length,
        episodes[0]?.first.time.outputFrame,
        episodes[0]?.worst.time.outputFrame,
        episodes[0]?.last.outputFrame,
      ],
      [1, 1, 3, 4, 4],
      "one span keeps first, worst and last actual frame",
    );
    assert.equal(renders.at(-1)?.red, 1, "replay still paints the red witness");

    // 5. Gaps and deferred coverage split episodes.
    await visit(7);
    await visit(8);
    await visit(9);
    await visit(10);
    assert.equal(episodes.length, 1, "gaps and deferred observation close the run");
    const beforeTwoPairs: number = first.length;
    await visit(11);
    await visit(12);
    await visit(13);
    assert.deepEqual(
      first.slice(beforeTwoPairs).map((entry) => [entry.time.outputFrame, entry.finding.key]),
      [
        [11, "hero/prop"],
        [11, "hero/stand"],
      ],
      "a new failure after clearance reports both pairs independently",
    );
    assert.deepEqual(
      [episodes.length, episodes[1]?.first.finding.key, episodes[1]?.worst.time.outputFrame],
      [2, "hero/prop", 12],
      "only the continuing pair has another multi-frame episode",
    );

    // 6. An off-grid playing streak closes as one playback span.
    const beforePlaying: number = first.length;
    playhead.set({ grid: null });
    playhead.play();
    await tick();
    const offGrid: IAutoMovieInspectionDiagnostics.ITime = reported.at(-1)!.time;
    await tick();
    playhead.pause();
    playhead.seek(offGrid.filmTime);
    await tick();
    assert.ok(nclose(offGrid.filmTime, 13 / 24 + 0.016, ulps(4, 4)));
    assert.equal(offGrid.outputFrame, undefined);
    assert.equal(first.length, beforePlaying + 1, "off-grid playing keeps one immediate observation");
    assert.equal(episodes.length, 3);
    assert.equal(bases.join(), "frames,frames,playback");
    assert.equal(episodes[2]!.samples, 2);
    assert.ok(nclose(episodes[2]!.first.time.filmTime, 13 / 24 + 0.016, ulps(4, 4)));
    assert.ok(nclose(episodes[2]!.last.filmTime, 13 / 24 + 0.032, ulps(4, 4)));
    assert.deepEqual([episodes[2]!.first.time.outputFrame, episodes[2]!.last.outputFrame], [undefined, undefined]);

    // 7. Hidden witnesses keep the report; a late seek after disposal is silent.
    const reportedBeforeHiding: number = reported.length;
    mounted.overlay(false);
    playhead.seek(20 / 24);
    await tick();
    assert.equal(renders.at(-1)!.red, 0, "hidden witnesses draw no red stroke");
    assert.equal(reported.length, reportedBeforeHiding + 1);
    assert.equal(reported.at(-1)!.findings.length, 1, "the hidden sample is still reported");
    mounted.overlay(true);
    await tick();
    assert.equal(renders.at(-1)?.red, 1, "shown witnesses redraw the cube");
    const samplesBeforeDispose: number = samples.length;
    const paintsBeforeDispose: number = renders.length;
    playhead.seek(0.5);
    frame!(timestamp);
    mounted.dispose();
    completeSeek!(undefined);
    await settle();
    assert.deepEqual(
      [seeks, reported.length, renders.length, failures],
      [samplesBeforeDispose + 2, samplesBeforeDispose, paintsBeforeDispose, []],
      "a disposed late seek paints and reports nothing",
    );
  });
});

/**
 * The Inspector draws the real film observer's confirmed collision witness at
 * the measured time, including after a backward seek.
 *
 * Scenarios:
 *
 * 1. Two named unit boxes touch at frame zero, penetrate at frames one and two,
 *    and separate at frame three. Exact contact is clear, as separation is:
 *    only penetration yields a pair row and a diagnostic cube.
 * 2. Seeking backward with cubes hidden still reports the collision. Showing
 *    them and seeking backward again puts the cube back at each measured point.
 * 3. The same frame schedule for a plain subject and a film subject gives the
 *    same draw count. All visible cubes use one stroke geometry with updated coordinates.
 */
describe("scene mount film collision", () => {
  const FILM: string = "box-crossing";
  const FPS: number = 8;
  const CENTRES: readonly number[] = [1, 0.875, 0.75, 1.25];

  test("goes on with the checks of a paused picture whose time ran out, and then draws no more", async (): Promise<void> => {
    let slow: boolean = true;
    let first: number = 0;
    const film: ICollisionRecording = await record(
      true,
      async ({ clock, playhead, pictures }): Promise<void> => {
        await clock.run(8);
        assert.equal(pictures.length, 1);
        assert.equal(pictures[0]!.cubes.length, 0);
        playhead.seek(1 / FPS);
        await clock.run(16);
        first = pictures.length;
        assert.equal(first, 2);
        assert.equal(pictures.at(-1)!.cubes.length, 0, "the checks of this picture got no time");
        slow = false;
        await clock.run(32);
        assert.equal(pictures.at(-1)!.cubes.length, 1, "the standing picture shows what its checks found");
        const done: number = pictures.length;
        for (let at: number = 48; at < 128; at += 16) await clock.run(at);
        assert.equal(pictures.length, done, "nothing is left to check");
      },
      undefined,
      (): number | undefined => (slow ? 0 : undefined),
    );
    const [limited, checked] = [film.packets[first - 1]!, film.packets.at(-1)!].map((packet): boolean =>
      packet.coverage.some((row) => !row.success && row.code === "time-limit"));
    assert.deepEqual([limited, checked], [true, false]);
    assert.deepEqual(film.incidents.map((entry) =>
      entry.kind === "first" ? entry.observation.time.filmTime : entry.kind), [1 / FPS]);
    assert.ok(film.pictures.slice(first - 1).every(({ sliderX }): boolean => nclose(sliderX, CENTRES[1]!, ulps(1000, 16))));
  });

  test("draws a paused picture once while its checks go on and find nothing", async (): Promise<void> => {
    let slow: boolean = true;
    const film: ICollisionRecording = await record(
      true,
      async ({ clock, playhead }): Promise<void> => {
        await clock.run(8);
        // The boxes stand apart.
        playhead.seek(3 / FPS);
        await clock.run(16);
        slow = false;
        for (let at: number = 32; at < 112; at += 16) await clock.run(at);
      },
      undefined,
      (): number | undefined => (slow ? 0 : undefined),
    );
    const ended = film.packets.map((packet): boolean =>
      packet.coverage.every((row) => row.success || row.code !== "time-limit"));
    assert.deepEqual([ended[1], ended.at(-1)], [false, true]);
    assert.equal(film.pictures.length, 2);
  });

  test("draws a paused picture no second time for a check that no time would end", async (): Promise<void> => {
    const marked = vi.spyOn(AutoMovieRenderDraw, "reportMarkFindings");
    const film: ICollisionRecording = await record(true, async ({ clock }): Promise<void> => {
      for (let at: number = 16; at < 96; at += 16) await clock.run(at);
    }, "part-limit");
    assert.equal(film.pictures.length, 1);
    // The cubes and the status of one paint share its mark findings.
    assert.equal(marked.mock.calls.length, 1);
    marked.mockRestore();
  });

  test("clears prior collision diagnostics, closes open episodes and resets unfinished on a gap and reverse seeks", async (): Promise<void> => {
    const gapSecond: number = 2 / FPS;
    // Production runs at 24 fps: 1/8s = frame 3, 4/24s = frame 4 (both penetrating -> 2-sample episode),
    // 2/8s = frame 6 (gap -> closes episode + publishes empty gap packet), 3/8s = frame 9 (clean),
    // then reverse seeks back to frame 6 (gap) and frame 3 (penetration).
    const secondSequence: readonly number[] = [1 / FPS, 4 / 24, gapSecond, 3 / FPS, gapSecond, 1 / FPS];
    const film: ICollisionRecording = await record(
      true,
      async ({ clock, playhead }): Promise<void> => {
        await clock.run(16);
        for (const [idx, sec] of secondSequence.entries()) {
          playhead.seek(sec);
          await clock.run(16 * (idx + 2));
        }
      },
      undefined,
      undefined,
      gapSecond,
    );
    assert.equal(film.packets.length, 7);
    assert.deepEqual(
      film.packets.map((packet) => packet.findings.filter((f) => f.check === "collision").length),
      [0, 1, 1, 0, 0, 0, 1],
    );
    assert.deepEqual(
      film.packets.map((packet) => packet.time.filmTime),
      [0, ...secondSequence],
    );
    assert.deepEqual(
      film.packets.map((packet) => packet.time.outputFrame),
      [0, 3, 4, 6, 9, 6, 3],
    );
    assert.equal(film.packets[3]!.scope, "gap");
    assert.equal(film.packets[5]!.scope, "gap");
    // Multi-sample penetration episode (frames 3..4) closes when entering the gap at frame 6.
    assert.ok(film.incidents.some((entry) => entry.kind === "first"));
    assert.ok(film.incidents.some((entry) => entry.kind === "episode"));
  });

  test("a missing observer clears the mounted witness once and reverse seek restores it", async () => {
    for (const listen of [true, false]) {
      const film = await record(true, async ({ clock, playhead }) => {
        await clock.run(16);
        for (const [index, frame] of [1, 2, 3, 4, 1].entries()) {
          playhead.seek(frame / FPS);
          await clock.run(16 * (index + 2));
        }
      }, undefined, undefined, undefined, { absentFrom: 3 / FPS, listen });
      assert.deepEqual(film.packets.map(({ time }) => time.filmTime), [0, 1 / FPS, 2 / FPS, 3 / FPS, 1 / FPS]);
      assert.deepEqual(film.packets[3], { scope: "gap", time: { filmTime: 3 / FPS }, coverage: [], findings: [] });
      assert.deepEqual(film.pictures.map(({ cubes }) => cubes.length), [0, 1, 1, 0, 0, 1]);
      assert.deepEqual(film.incidents.flatMap((entry) => entry.kind === "episode" ? [entry.episode.samples] : []),
        listen ? [2] : []);
      if (!listen) assert.deepEqual(film.incidents, []);
    }
  });

  test("draws the film observer's collision witness at the measured time, after backward seeks too", async (): Promise<void> => {
    const films: readonly ICollisionRecording[] = [await record(false), await record(true)];
    const [baseline, film] = films as readonly [ICollisionRecording, ICollisionRecording];
    const frames: number[] = [0, 1, 2, 3, 2, 2, 1];
    const paths: string[] = ["block", "slider"];
    const pair: string = JSON.stringify([FILM, "frame", ...paths]);
    assert.deepEqual([baseline.pictures.length, film.pictures.length], [frames.length, frames.length], "one normal draw per changed picture");
    assert.deepEqual(
      [baseline.packets.length, ...film.packets.map((packet) => packet.time.outputFrame)],
      [0, ...frames],
      "only the film publishes one packet per draw",
    );
    assert.equal(baseline.placements.length, frames.length + 1, "the baseline places once per draw after admission");
    for (const frame of new Set(frames))
      assert.ok(film.placements.includes(frame / FPS), `the film visits frame ${frame}`);
    assert.deepEqual(
      film.pictures.map((picture) => picture.cubes.length),
      [0, 1, 1, 0, 0, 1, 1],
      "contact, clearance and hidden review emit no red stroke batch",
    );
    assert.equal(baseline.pictures.flatMap((picture) => picture.cubes).length, 0, "the ordinary subject emits no red stroke batch");
    assert.equal(
      new Set(film.pictures.flatMap((picture) => picture.cubes.map((cube) => cube.geometry))).size,
      1,
      "one retained red geometry spans forward seeks, hiding and reverse seeks",
    );

    for (const [index, frame] of frames.entries()) {
      const packet: IAutoMovieInspectionDiagnostics = film.packets[index]!;
      const picture: ICollisionPicture = film.pictures[index]!;
      const centre: number = CENTRES[frame]!;
      const gap: number = centre - 1;
      const seconds: number = frame / FPS;
      assert.ok(nclose(packet.time.filmTime, seconds, 1e-9), `frame ${frame} reports the requested time`);
      assert.ok(nclose(picture.sliderX, centre, ulps(1000, 16)) && nclose(baseline.pictures[index]!.sliderX, centre, ulps(1000, 16)), `frame ${frame} draws the requested pose`);
      const collisions: IAutoMovieInspectionDiagnostics.IFinding[] = packet.findings.filter((finding) => finding.check === "collision");
      assert.deepEqual(collisions.map((finding) => finding.key), gap < 0 ? [pair] : [], `frame ${frame} collision keys`);
      assert.ok(
        packet.coverage.some(
          (row) => row.check === "collision" && row.key === (gap < 0 ? pair : JSON.stringify([FILM, "layer"])) && row.success,
        ),
        `frame ${frame} completes the static collision check: ${JSON.stringify(
          packet.coverage.filter((row) => row.check === "collision"),
        )}`,
      );
      // Exact contact is clear (resolveCollisionHit): only penetration checks the pair.
      assert.equal(
        packet.coverage.some((row) => row.check === "collision" && row.key === pair),
        gap < 0,
        `frame ${frame} checks the pair only while it penetrates`,
      );
      if (gap >= 0) continue;

      const finding: IAutoMovieInspectionDiagnostics.IFinding = collisions[0]!;
      assert.deepEqual(
        [finding.code, finding.category, finding.confidence, finding.paths],
        ["scene-penetration", "error", "confirmed", paths],
        `frame ${frame} describes the exact pair`,
      );
      const { measurements, point, time } = finding.witness;
      const separation: IAutoMovieInspectionDiagnostics.IMeasurement | undefined = measurements?.find(
        (measurement) => measurement.name === "separation",
      );
      assert.equal(time?.outputFrame, frame);
      assert.ok(nclose(time!.filmTime, seconds, 1e-9));
      assert.equal(separation?.unit, "m");
      assert.ok(typeof separation?.value === "number" && nclose(separation.value, gap, 1e-5), `frame ${frame} measures the gap`);
      assert.ok(
        point !== undefined &&
          nclose(point.x, centre / 2, 1e-5) &&
          Math.abs(point.y) <= 0.5 + 1e-5 &&
          Math.abs(point.z) <= 0.5 + 1e-5,
        `frame ${frame} locates the witness between the faces`,
      );
      const cube: IRedCube | undefined = picture.cubes[0];
      if (cube !== undefined) {
        assert.equal(cube.edges, 12, `frame ${frame} paints twelve red edges`);
        assert.ok(vclose(cube.centre, point!, 1e-6), `frame ${frame} centres the cube on the reported point`);
        // The ends lie on the centre, and the shader opens them along the corners to a size in pixels.
        assert.ok(vclose(cube.size, { x: 0, y: 0, z: 0 }, 1e-6), `frame ${frame} keeps the size out of the scene's metres`);
        assert.ok(vclose(cube.corners.min, { x: -1, y: -1, z: -1 }, ulps(1, 4, "single")) && vclose(cube.corners.max, { x: 1, y: 1, z: 1 }, ulps(1, 4, "single")), `frame ${frame} opens a whole cube`);
      }
    }
  });

  test("holds a paused episode while checks run out of time and releases it when they finish without a second first", async (): Promise<void> => {
    let slow: boolean = false;
    const film: ICollisionRecording = await record(
      true,
      async ({ clock, playhead, incidents }): Promise<void> => {
        await clock.run(8);
        playhead.seek(1 / FPS);
        await clock.run(16);
        playhead.seek(2 / FPS);
        await clock.run(32);
        slow = true;
        playhead.seek(3 / FPS);
        await clock.run(48);
        assert.equal(incidents.filter((entry) => entry.kind === "episode").length, 0);
        slow = false;
        await clock.run(64);
        assert.equal(incidents.filter((entry) => entry.kind === "episode").length, 1);
        playhead.seek(4 / FPS);
        await clock.run(80);
        assert.equal(incidents.filter((entry) => entry.kind === "episode").length, 1);
      },
      undefined,
      (): number | undefined => (slow ? 0 : undefined),
    );
    const firsts: IAutoMovieViewerInspectorScene.IIncident[] = film.incidents.filter(
      (entry) => entry.kind === "first",
    );
    const episodes: IAutoMovieViewerInspectorScene.IIncident[] = film.incidents.filter(
      (entry) => entry.kind === "episode",
    );
    assert.equal(firsts.length, 1, "paused redraws do not report a finding again");
    assert.equal(episodes.length, 1);
    assert.ok(episodes[0]!.kind === "episode");
    assert.equal(episodes[0]!.episode.samples, 2);
    assert.equal(episodes[0]!.episode.first.time.outputFrame, 1);
    assert.equal(episodes[0]!.episode.last.outputFrame, 2);
    assert.equal(episodes[0]!.basis, "frames");
    const waiting: IAutoMovieInspectionDiagnostics | undefined = film.packets.find(
      (packet) =>
        packet.time.outputFrame === 3 &&
        packet.coverage.some((row) => !row.success && row.code === "time-limit"),
    );
    assert.ok(waiting !== undefined, "the unfinished paused instant is reported");
  });

  /** Seek through the frames forward, then back with hidden and with shown cubes. */
  async function visitAll({ clock, playhead, mounted }: ICollisionStage): Promise<void> {
    await clock.run(16);
    for (const frame of [1, 2, 3]) {
      playhead.seek(frame / FPS);
      await clock.run(16 * (frame + 1));
    }
    mounted.overlay(false);
    playhead.seek(2 / FPS);
    await clock.run(80);
    mounted.overlay(true);
    await clock.run(96);
    playhead.seek(1 / FPS);
    await clock.run(112);
    await clock.run(128);
  }

  /**
   * Mount either draw subject and record a series of Inspector frames.
   *
   * @param open Code of a check that the subject itself leaves open.
   */
  async function record(
    observe: boolean,
    visit: (stage: ICollisionStage) => Promise<void> = visitAll,
    open?: string,
    budget?: () => number | undefined,
    gapSecond?: number,
    observer?: { absentFrom: number; listen: boolean },
  ): Promise<ICollisionRecording> {
    const scene: THREE.Scene = new THREE.Scene();
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const block: THREE.Mesh = new THREE.Mesh(geometry, material);
    const slider: THREE.Mesh = new THREE.Mesh(geometry, material);
    block.name = "block";
    slider.name = "slider";
    scene.add(block, slider);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    camera.position.z = 6;
    const placements: number[] = [];
    const timing = { durationSeconds: 1, fps: FPS, width: 640, height: 360 };
    const production: IAutoMovieRenderFilmProduction = {
      scene,
      camera,
      seek: (seconds: number): void => {
        placements.push(seconds);
        const frame: number = seconds * FPS;
        const left: number = Math.min(Math.floor(frame), CENTRES.length - 1);
        const right: number = Math.min(left + 1, CENTRES.length - 1);
        slider.position.x = THREE.MathUtils.lerp(CENTRES[left]!, CENTRES[right]!, frame - left);
        scene.updateMatrixWorld(true);
      },
      dispose: (): void => {},
      ...(open === undefined ? {} : {
        inspectPlaced: ({ time }: IAutoMovieRenderDrawScene.IPlacedSample): IAutoMovieInspectionDiagnostics => ({
          scope: FILM, time, findings: [],
          coverage: [{ check: "collision", key: "open", required: true, success: false, type: "deferred", code: open, reason: open }],
        }),
      }),
    };
    const pictures: ICollisionPicture[] = [];
    const packets: IAutoMovieInspectionDiagnostics[] = [];
    const incidents: IAutoMovieViewerInspectorScene.IIncident[] = [];
    const clock = new InspectorMountRecording.Host();
    const host: IAutoMovieViewerInspectorSceneHost = {
      size: () => clock.size(),
      requestFrame: (callback) => clock.requestFrame(callback),
      cancelFrame: (handle) => clock.cancelFrame(handle),
      createRenderer: () => ({
        compositor: null,
        renderer: {
          ...filmResponseRendererFields(),
          localClippingEnabled: false,
          setPixelRatio: (): void => {},
          setSize: (): void => {},
          dispose: (): void => {},
          render: (root: THREE.Object3D): void => {
            pictures.push({ sliderX: slider.matrixWorld.elements[12]!, cubes: redCubes(root) });
          },
        },
      }),
    };
    const playhead = new AutoMovieViewerInspectorPlayhead();
    const report = Object.assign(new InspectorMountRecording.Report(), {
      ...(observer?.listen === false ? {} : {
        diagnosticIncident: (entry: IAutoMovieViewerInspectorScene.IIncident): void => {
          incidents.push(entry);
        },
      }),
      diagnostics: (packet: IAutoMovieInspectionDiagnostics): void => {
        packets.push(packet);
      },
    });
    let mounted: IAutoMovieViewerInspectorScene | undefined;
    try {
      const originalInstance: IAutoMovieRenderDrawScene = observe
        ? await AutoMovieRenderFilm.subject(FILM, { ...timing, create: async () => production }).create()
        : {
            ...timing,
            scene,
            camera,
            seek: async (seconds: number): Promise<void> => production.seek(seconds),
            dispose: production.dispose,
          };
      const rawInstance = observer ? { ...originalInstance } : originalInstance;
      if (observer) {
        const inspect = rawInstance.inspectPlaced;
        const seek = originalInstance.seek.bind(originalInstance);
        rawInstance.seek = async (seconds) => {
          await seek(seconds);
          if (seconds >= observer.absentFrom) delete rawInstance.inspectPlaced;
          else if (inspect) rawInstance.inspectPlaced = inspect;
        };
      }
      const baseInspectPlaced = rawInstance.inspectPlaced;
      const withBudget: IAutoMovieRenderDrawScene =
        budget === undefined || baseInspectPlaced === undefined
          ? rawInstance
          : {
              ...rawInstance,
              inspectPlaced: (sample) => {
                const inspectionBudget: number | undefined = budget();
                return baseInspectPlaced(
                  inspectionBudget === undefined
                    ? sample
                    : { ...sample, inspectionBudget },
                );
              },
            };
      const baseProduction =
        gapSecond === undefined ? undefined : createCutRecording(null).subject.production!;
      const instance: IAutoMovieRenderDrawScene =
        baseProduction === undefined
          ? withBudget
          : {
              ...withBudget,
              production: new Proxy(baseProduction, {
                get(target, prop, receiver): unknown {
                  if (prop === "plan") {
                    return (
                      seconds: number,
                      side?: Parameters<typeof baseProduction.plan>[1],
                    ) =>
                      seconds === gapSecond
                        ? {
                            success: true,
                            value: {
                              productionSecond: seconds,
                              picture: {
                                type: "gap" as const,
                                filler: { r: 0, g: 0, b: 0, a: 1, hex: null },
                              },
                              live: null,
                              shown: null,
                            },
                          }
                        : target.plan(seconds, side);
                  }
                  const value: unknown = Reflect.get(target, prop, receiver);
                  return typeof value === "function" ? value.bind(target) : value;
                },
              }),
            };
      mounted = mountInspectorScene({
        name: FILM,
        subject: { create: async () => instance },
        request: readInspectorAddress("at=0&collisions=motion"),
        playhead,
        host,
        report,
      });
      await clock.run(0);
      await visit({ clock, playhead, mounted, pictures, incidents });
      assert.deepEqual([report.errors, report.refusals], [[], []], "Inspector draws without errors or refused requests");
      assert.deepEqual(redCubes(scene), [], "witness geometry only attaches for drawing");
      return { placements, pictures, packets, incidents };
    } finally {
      mounted?.dispose();
      geometry.dispose();
      material.dispose();
    }
  }
});

test("plays the retained motion and paints its located error on the same Inspector picture", async (): Promise<void> => {
  const scene: THREE.Scene = new THREE.Scene();
  const actor: THREE.Group = new THREE.Group();
  actor.name = "actor";
  scene.add(actor);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 20);
  camera.position.z = 5;
  const point = { x: 2, y: 1, z: 0 };
  let sourceReads: number = 0;
  const production: IAutoMovieRenderFilmProduction = {
    scene, camera,
    seek: (seconds: number): void => { actor.position.x = Math.min(0.5, seconds); },
    inspectPlaced: ({ time }) => {
      ++sourceReads;
      return { scope: "partial", time, coverage: [], findings: time.filmTime !== 0.25 ? [] : [{
        check: "motion-refusal", key: "walk", code: "reach", paths: ["actor"], category: "error", confidence: "confirmed",
        hold: true, fill: true, message: "The aisle ends at a wall", witness: { time: { filmTime: 0.25 }, point },
      }] };
    },
    dispose: (): void => {},
  };
  const subjects: ReturnType<typeof AutoMovieRenderFilm.subjects> = AutoMovieRenderFilm.subjects(
    { partial: { durationSeconds: 1, fps: 8, width: 640, height: 360, create: async () => production } },
  );
  const clock = new InspectorMountRecording.Host();
  const playhead = new AutoMovieViewerInspectorPlayhead();
  const pictures: IMotionRefusalPicture[] = [];
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const report = Object.assign(new InspectorMountRecording.Report(), {
    diagnostics: (packet: IAutoMovieInspectionDiagnostics): void => {
      findings.push(...packet.findings.filter(({ check }): boolean => check === "motion-refusal"));
    },
  });
  const instance: IAutoMovieRenderDrawScene = await subjects(null).partial!.create();
  const mounted: IAutoMovieViewerInspectorScene = mountInspectorScene({
    name: "partial", subject: { create: async () => instance },
    request: readInspectorAddress("at=0"), playhead, report,
    host: {
      size: () => clock.size(),
      requestFrame: (callback) => clock.requestFrame(callback),
      cancelFrame: (handle) => clock.cancelFrame(handle),
      createRenderer: () => ({
        compositor: null,
        renderer: {
          ...filmResponseRendererFields(),
          localClippingEnabled: false,
          setPixelRatio: (): void => {}, setSize: (): void => {}, dispose: (): void => {},
          render: (root: THREE.Object3D): void => {
            const fills: THREE.Box3[] = [];
            root.traverse((object: THREE.Object3D): void => {
              if (object instanceof THREE.InstancedMesh && object.material instanceof THREE.MeshBasicMaterial) {
                assert.equal(object.material.color.getHex(), 0xff0000);
                assert.ok(object.material.transparent && object.material.opacity > 0 && object.material.opacity < 1);
                assert.equal(object.material.depthWrite, false);
                fills.push(new THREE.Box3().setFromObject(object));
              }
            });
            pictures.push({ displacement: actor.position.x, fills });
          },
        },
      }),
    },
  });
  // No time passes for the checks, so each picture is drawn once.
  const time = vi.spyOn(performance, "now").mockReturnValue(0);
  try {
    await clock.run(0);
    await clock.run(16);
    playhead.seek(0.25);
    await clock.run(32);
    playhead.seek(0.75);
    await clock.run(48);
    assert.deepEqual(pictures.map(({ displacement, fills }) => [displacement, fills.length]), [[0, 0], [0.25, 1], [0.5, 0]]);
    assert.deepEqual(findings.map(({ category, witness }) => [category, witness.point]), [["error", point]]);
    // The fill is a box of half side 1, which the shader scales to its size in pixels.
    const box: THREE.Box3 = pictures[1]!.fills[0]!;
    assert.ok(vclose(box.getCenter(new THREE.Vector3()), { x: 2, y: 1, z: 0 }, 1e-6), "the fill stands on the reported point");
    assert.ok(vclose(box.getSize(new THREE.Vector3()), { x: 2, y: 2, z: 2 }, 1e-6), "the fill keeps its unit box");
    assert.deepEqual([sourceReads > 0, report.errors, scene.children], [true, [], [actor]]);
  } finally {
    time.mockRestore();
    mounted.dispose();
  }
});

interface IMotionRefusalPicture {
  displacement: number;
  fills: THREE.Box3[];
}

interface ICollisionRecording {
  placements: number[];
  pictures: ICollisionPicture[];
  packets: IAutoMovieInspectionDiagnostics[];
  incidents: IAutoMovieViewerInspectorScene.IIncident[];
}

interface ICollisionStage {
  readonly clock: InspectorMountRecording.Host;
  readonly playhead: AutoMovieViewerInspectorPlayhead;
  readonly mounted: IAutoMovieViewerInspectorScene;
  readonly pictures: readonly ICollisionPicture[];
  readonly incidents: readonly IAutoMovieViewerInspectorScene.IIncident[];
}

interface ICollisionPicture {
  sliderX: number;
  cubes: IRedCube[];
}

interface IRedCube {
  geometry: THREE.BufferGeometry;
  edges: number;
  centre: THREE.Vector3;
  size: THREE.Vector3;
  /** Directions the shader opens the edges' ends in. */
  corners: THREE.Box3;
}

/** Count stroke meshes whose first instance is red, the witness colour. */
function redStrokes(root: THREE.Object3D): number {
  let count: number = 0;
  root.traverse((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const color = object.geometry.getAttribute("instanceColorStart");
    if (color !== undefined && color.getX(0) === 1 && color.getY(0) === 0 && color.getZ(0) === 0) ++count;
  });
  return count;
}

/** Snapshot the red segment endpoints while the renderer can see them. */
function redCubes(root: THREE.Object3D): IRedCube[] {
  const cubes: IRedCube[] = [];
  root.traverse((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const geometry: THREE.BufferGeometry = object.geometry;
    const color = geometry.getAttribute("instanceColorStart");
    if (color === undefined || color.getX(0) !== 1 || color.getY(0) !== 0 || color.getZ(0) !== 0) return;
    const start = geometry.getAttribute("instanceStart");
    const end = geometry.getAttribute("instanceEnd");
    const bounds: THREE.Box3 = new THREE.Box3();
    const point: THREE.Vector3 = new THREE.Vector3();
    for (const attribute of [start, end])
      for (let i: number = 0; i < attribute.count; ++i)
        bounds.expandByPoint(point.fromBufferAttribute(attribute, i).applyMatrix4(object.matrixWorld));
    const corners: THREE.Box3 = new THREE.Box3();
    for (const name of ["instanceCornerStart", "instanceCornerEnd"]) {
      const attribute = geometry.getAttribute(name);
      for (let i: number = 0; i < attribute.count; ++i)
        corners.expandByPoint(point.fromBufferAttribute(attribute, i));
    }
    cubes.push({
      geometry,
      edges: start.count,
      centre: bounds.getCenter(new THREE.Vector3()),
      size: bounds.getSize(new THREE.Vector3()),
      corners,
    });
  });
  return cubes;
}

interface IPicked {
  picks: readonly IAutoMovieInspectionPick[];
  seconds: number;
  pixels: readonly (readonly number[])[];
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

function step(name: string, shot: string | null, ...numbers: number[]): createCutRecording.ICall {
  return { name, shot, numbers };
}

/** Require the same step names and shots, and numbers to 1e-9. */
function sameSteps(
  actual: readonly createCutRecording.ICall[],
  expected: readonly createCutRecording.ICall[],
): void {
  assert.deepEqual(
    actual.map(({ name, shot }) => [name, shot]),
    expected.map(({ name, shot }) => [name, shot]),
  );
  assert.ok(
    nrows(
      actual.map(({ numbers }) => numbers),
      expected.map(({ numbers }) => numbers),
      ulps(4, 4),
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

describe("InspectorTimeReadout", (): void => {
  test("Keep the inspector duration label stable across playhead changes", (): void => {
    interface IHookState {
      memo: { value: unknown; deps: readonly unknown[] | undefined } | null;
      ref: { current: unknown } | null;
    }
    const internals = (
      React as unknown as {
        __CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE: {
          H: unknown;
        };
      }
    ).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;

    function createHarness() {
      const slots: IHookState[] = [];
      let cursor: number = 0;
      const dispatcher = {
        useSyncExternalStore<T>(
          _subscribe: (onStoreChange: () => void) => () => void,
          getSnapshot: () => T,
        ): T {
          return getSnapshot();
        },
        useRef<T>(initial: T): { current: T } {
          const index: number = cursor++;
          let slot: IHookState | undefined = slots[index];
          if (slot === undefined) {
            slot = { memo: null, ref: { current: initial } };
            slots[index] = slot;
          }
          return slot.ref as { current: T };
        },
        useEffect(): void {
          cursor++;
        },
        useMemo<T>(factory: () => T, deps: readonly unknown[] | undefined): T {
          const index: number = cursor++;
          let slot: IHookState | undefined = slots[index];
          if (slot === undefined) {
            const value: T = factory();
            slot = { memo: { value, deps }, ref: null };
            slots[index] = slot;
            return value;
          }
          const prev = slot.memo!;
          const same: boolean =
            deps !== undefined &&
            prev.deps !== undefined &&
            deps.length === prev.deps.length &&
            deps.every((item: unknown, i: number): boolean =>
              Object.is(item, prev.deps![i]),
            );
          if (same) return prev.value as T;
          const value: T = factory();
          slot.memo = { value, deps };
          return value;
        },
      };
      return {
        render(
          playhead: AutoMovieViewerInspectorPlayhead,
          fps: number | null,
        ): React.JSX.Element {
          const previous: unknown = internals.H;
          internals.H = dispatcher;
          cursor = 0;
          try {
            return InspectorTimeReadout({
              playhead,
              fps,
              ticks: null,
              dispatch: (): void => {},
              prepareSecond: countingPrepareSecond,
            });
          } finally {
            internals.H = previous;
          }
        },
      };
    }

    const durationCalls: number[] = [];
    const secondCalls: number[] = [];
    const formattedValues: number[] = [];
    const countingPrepareSecond = (
      fps: number | null,
      fixed?: boolean,
    ): ((seconds: number) => string) => {
      const format = prepareInspectorSecond(fps, fixed);
      return (value: number): string => {
        formattedValues.push(value);
        return format(value);
      };
    };

    for (const renders of [8, 16]) {
      const playhead = new AutoMovieViewerInspectorPlayhead();
      playhead.setDuration(12.5);
      const harness = createHarness();
      formattedValues.length = 0;
      let lastDurationCount: number = 0;
      let lastSecondCount: number = 0;
      for (let i: number = 0; i < renders; ++i) {
        const at: number = (i * 0.5) % 10;
        playhead.seek(at);
        const element = harness.render(playhead, 24);
        assert.ok(element !== null);
      }
      for (const value of formattedValues) {
        if (value === 12.5) ++lastDurationCount;
        else ++lastSecondCount;
      }
      durationCalls.push(lastDurationCount);
      // Each render formats live seconds twice (slider `say` + clock `show`).
      secondCalls.push(lastSecondCount);
      assert.equal(lastSecondCount, renders * 2);

      // Edit duration, edit fps, then undo back to original values.
      formattedValues.length = 0;
      playhead.setDuration(20);
      harness.render(playhead, 24);
      const afterDurationEdit: number = formattedValues.filter(
        (value) => value === 20,
      ).length;
      assert.equal(afterDurationEdit, 1);

      formattedValues.length = 0;
      harness.render(playhead, 30);
      const afterFpsEdit: number = formattedValues.filter(
        (value) => value === 20,
      ).length;
      assert.equal(afterFpsEdit, 1);

      formattedValues.length = 0;
      playhead.setDuration(12.5);
      harness.render(playhead, 24);
      const afterUndo: number = formattedValues.filter(
        (value) => value === 12.5,
      ).length;
      assert.equal(afterUndo, 1);
    }
    assert.deepEqual(durationCalls, [1, 1]);
    assert.deepEqual(secondCalls, [16, 32]);

    // Verify rendered clock output matches independent formatInspectorSecond.
    const playhead = new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(12.5);
    playhead.seek(3.25);
    const markup: string = renderToStaticMarkup(
      createElement(InspectorTimeReadout, {
        playhead,
        fps: 24,
        ticks: null,
        dispatch: (): void => {},
      }),
    ).replaceAll("<!-- -->", "");
    assert.match(
      markup,
      new RegExp(
        `${formatInspectorSecond(3.25, 24, true)} / ${formatInspectorSecond(12.5, 24, true)} s`,
        "u",
      ),
    );
  });
});
