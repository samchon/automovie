import type {
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderMaterial,
  AutoMovieRenderStyle,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieViewerInspector, AutoMovieViewerInspectorPlayhead } from "../../index";
import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";
import { createPageRecording } from "../test/viewer/createPageRecording";
import { readInspectorAddress } from "./readInspectorAddress";

test("reports the current hatch fault once for two views and clears it on repair", async (): Promise<void> => {
  const packets: IAutoMovieInspectionDiagnostics[] = [];
  const report = Object.assign(new InspectorMountRecording.Report(), {
    diagnostics: (packet: IAutoMovieInspectionDiagnostics): void => { packets.push(packet); },
  });
  const { host, clock, placed: allPictures } = createPageRecording();
  const colour = { r: 1, g: 1, b: 1, a: null, hex: null };
  const material = AutoMovieRenderMaterial.build({
    id: "board", name: "board", baseColor: colour, baseColorTexture: null,
    opacity: 1, roughness: 1, metallic: 0, emissive: null,
    illustration: { hatch: { spacing: 1, angleDeg: 0, coverage: 0.5 } },
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(), material);
  sheet.name = "board";
  const uv = sheet.geometry.getAttribute("uv");
  const scene = new THREE.Scene();
  scene.add(sheet);
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = 3;
  const observations: number[] = [];
  const instance: IAutoMovieRenderDrawScene = {
    scene, camera, durationSeconds: 4, width: 640, height: 360, fps: 30,
    seek: async (second) => {
      if (second === 1) sheet.geometry.setAttribute("uv", uv);
      else sheet.geometry.deleteAttribute("uv");
      AutoMovieRenderStyle.bind(scene, second === 3 ? null : {
        type: "cartoon", shadow: colour, steps: 2, line: null,
      });
    },
    inspectPlaced: (sample) => {
      observations.push(sample.time.filmTime);
      return { scope: "board", time: sample.time, ...AutoMovieRenderInspection.observePlacedScene(sample) };
    },
    dispose: () => { sheet.geometry.dispose(); material.dispose(); },
  };
  const view = (second: number) => readInspectorAddress(`passes=beauty&views=front;left&at=${second}`);
  const mounted = AutoMovieViewerInspector.mountScene({
    name: "sheet", subject: { create: async () => instance }, request: view(0),
    playhead: new AutoMovieViewerInspectorPlayhead(), host, report,
  });
  try {
    const observed: number[] = [];
    const refined: number[] = [];
    const placed: createPageRecording.IPlaced[] = [];
    const extra: createPageRecording.IPlaced[] = [];
    for (const second of [0, 1, 2, 3]) {
      if (second !== 0) mounted.apply(view(second));
      for (let i = 0; i < 4; ++i) {
        const before = packets.length;
        const reads = observations.length;
        const pictures = allPictures.length;
        await clock.run(64 * second + 16 * i);
        // A preview reports the two views together. A refinement redraws one silently.
        const preview = packets.length !== before;
        (preview ? observed : refined).push(...observations.slice(reads));
        (preview ? placed : extra).push(...allPictures.slice(pictures));
      }
    }
    assert.deepEqual(report.errors, []);
    assert.deepEqual(observed, [0, 1, 2, 3]);
    assert.equal(placed.length, 8);
    assert.deepEqual(refined, [0, 0, 1, 1, 2, 2, 3, 3]);
    assert.equal(extra.length, 8);
    assert.deepEqual(packets.map(({ time, findings }) =>
      [time.filmTime, ...findings.map(({ code }) => code)]), [
      [0, "cartoon-hatch-uv"], [1], [2, "cartoon-hatch-uv"], [3],
    ]);
  } finally {
    mounted.dispose();
  }
});

test("shares selected marks across passes and recovers without all marks after trail refusal", async (): Promise<void> => {
  const packets: IAutoMovieInspectionDiagnostics[] = [];
  const report = Object.assign(new InspectorMountRecording.Report(), {
    diagnostics: (packet: IAutoMovieInspectionDiagnostics): void => { packets.push(packet); },
  });
  const { host, clock, placed } = createPageRecording();
  const original = new InspectorMountRecording.Instance(4, new InspectorMountRecording.Subject(4));
  const reads: string[] = [];
  const observed: number[] = [];
  const fault = (reason: string): IAutoMovieConstraintError => ({
    domain: "constraint", path: "$.marks", value: 0, severity: "warning", kind: "missing",
    expected: "A measured contact.", reason, fix: "Record both surfaces.",
  });
  const instance: IAutoMovieRenderDrawScene = {
    ...original,
    seek: (seconds) => original.seek(seconds),
    dispose: () => original.dispose(),
    markKinds: ["contact", "force"],
    marks: (seconds) => {
      reads.push("all");
      return original.marks(seconds);
    },
    prepareMarks: (asks, tell) => {
      const kind = asks("force") ? "force" : asks("contact") ? "contact" : "discovery";
      if (asks("contact")) tell?.([fault("binding")]);
      return (seconds) => {
        reads.push(kind);
        if (asks("contact") && seconds === 1) {
          tell?.([fault("first")]);
          tell?.([fault("second")]);
        }
        return original.marks(seconds).filter((mark) => mark.kind !== "contact" || asks("contact"));
      };
    },
    motionTrails: { continuity: () => { throw new Error("Trail unavailable"); } },
    inspectPlaced: ({ time }) => {
      observed.push(time.filmTime);
      return { scope: "viewer", time, findings: [], coverage: [] };
    },
  };
  const mounted = AutoMovieViewerInspector.mountScene({
    name: "recorded", subject: { create: async () => instance },
    request: readInspectorAddress("marks=contact,trail&trail=hero&at=1&passes=clay,depth&views=front;left"),
    playhead: new AutoMovieViewerInspectorPlayhead(), host, report,
  });
  try {
    for (const now of [0, 16, 32, 48, 64]) await clock.run(now);
    const first = [...reads];
    mounted.apply(readInspectorAddress("at=2&passes=clay,depth&views=front;left"));
    await clock.run(80);
    await clock.run(96);
    assert.deepEqual(report.errors, []);
    assert.equal(placed.length, 12);
    assert.deepEqual(report.refusals.map(([request]) => request.inspection.marks), [["contact"]]);
    assert.deepEqual(observed, [1, 1, 2]);
    assert.deepEqual(packets.map(({ findings }) => findings.map(({ message }) => message)), [
      ["binding", "first", "second"], ["binding", "first", "second"], [],
    ]);
    assert.deepEqual(first, ["discovery", "contact", "contact"]);
    assert.deepEqual(reads, first);
    assert.ok(report.facts[0]?.paths.includes("hero/axis"));
  } finally {
    mounted.dispose();
  }
});
