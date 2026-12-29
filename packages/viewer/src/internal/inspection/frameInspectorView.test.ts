import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieInspectionCamera,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionView,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import * as THREE from "three";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { createInspectorDiagnosticLog } from "./createInspectorDiagnosticLog";
import { frameInspectorView } from "./frameInspectorView";
import { groupInspectorIncidents } from "./groupInspectorIncidents";
import { holdInspectorView } from "./holdInspectorView";
import { observeInspectorDiagnostics } from "./observeInspectorDiagnostics";

describe("inspector fixed views", (): void => {
  const viewed: IAutoMovieInspectionCamera = {
    view: "film",
    projection: "perspective",
    position: { x: 0, y: 0, z: 10 },
    target: { x: 0, y: 0, z: 9 },
    up: { x: 0, y: 1, z: 0 },
    fovDeg: 60,
    metresPerPixel: null,
    near: 0.1,
    far: 100,
  };

  /** A 2 m cube at the origin beside another 6 m away. */
  function scene(): THREE.Scene {
    const root: THREE.Scene = new THREE.Scene();
    for (const [name, x] of [["near", 0], ["far", 6]] as const) {
      const mesh: THREE.Mesh = new THREE.Mesh(
        new THREE.BoxGeometry(2, 2, 2),
        new THREE.MeshBasicMaterial(),
      );
      mesh.name = name;
      mesh.position.x = x;
      root.add(mesh);
    }
    root.updateMatrixWorld(true);
    return root;
  }

  function live(parts: string[]): {
    viewed: ReadonlyMap<string, IAutoMovieInspectionCamera>;
    instance: IAutoMovieRenderDrawScene;
    inspection: IAutoMovieRenderInspectionHandle;
  } {
    const root: THREE.Scene = scene();
    return {
      viewed: new Map([
        [viewed.view, viewed],
        ["left", { ...viewed, view: "left", position: { x: -10, y: 0, z: 0 }, target: { x: 0, y: 0, z: 0 } }],
      ]),
      instance: {
        scene: root,
        camera: new THREE.PerspectiveCamera(60, 1, 0.1, 100),
        ...{ width: 100, height: 100, durationSeconds: 1, fps: 24 },
        seek: async (): Promise<void> => {},
        dispose: (): void => {},
      },
      inspection: AutoMovieRenderInspection.apply({
        scene: root,
        request: {
          ...AutoMovieRenderInspectionRequest.parseRequest((): null => null),
          parts,
        },
      }),
    };
  }

  function targetOf(text: string): IAutoMovieVector3 {
    const view: IAutoMovieInspectionView =
      AutoMovieRenderInspectionRequest.parseView(text);
    if (view.type !== "fixed") assert.fail(text);
    return view.target;
  }

  test("has no camera to keep or move before a picture is drawn", (): void => {
    assert.equal(holdInspectorView(undefined).success, false);
    assert.equal(frameInspectorView(undefined).success, false);
    // One of several views may not have been drawn.
    assert.equal(holdInspectorView(live([]), "top").success, false);
  });

  test("keeps and moves the camera of the view it is asked for", (): void => {
    const held = holdInspectorView(live([]), "left");
    if (!held.success) assert.fail(held.reason);
    assert.equal(held.view, "-10,0,0:0,0,0");
    const framed = frameInspectorView(live(["!near"]), "left");
    if (!framed.success) assert.fail(framed.reason);
    const view: IAutoMovieInspectionView =
      AutoMovieRenderInspectionRequest.parseView(framed.view);
    if (view.type !== "fixed") assert.fail(framed.view);
    assert.deepEqual(view.target, { x: 0, y: 0, z: 0 });
    assert.ok(view.position.x < 0 && Math.abs(view.position.z) < 1e-9);
  });

  test("keeps the film camera with its target at the depth of what is drawn", (): void => {
    const held = holdInspectorView(live([]));
    if (!held.success) assert.fail(held.reason);
    assert.equal(held.view, "0,0,10:0,0,0");
  });

  test("frames the selection, or everything drawn without one", (): void => {
    const selected = frameInspectorView(live(["!far"]));
    if (!selected.success) assert.fail(selected.reason);
    assert.deepEqual(targetOf(selected.view), { x: 6, y: 0, z: 0 });
    const all = frameInspectorView(live([]));
    if (!all.success) assert.fail(all.reason);
    assert.deepEqual(targetOf(all.view), { x: 3, y: 0, z: 0 });
  });

  test("Group contiguous inspection findings without losing their original order", (): void => {
    const counts: number[] = [];
    for (const total of [48, 96]) {
      const incidents: IAutoMovieViewerInspectorScene.IIncident[] = [];
      const log = createInspectorDiagnosticLog({
        diagnosticIncident: (incident): void => {
          incidents.push(incident);
        },
      });
      const makeFinding = (
        id: number,
        severity: number,
        filmTime: number,
        outputFrame: number,
      ): IAutoMovieInspectionDiagnostics.IFinding => ({
        check: "motion-contact",
        key: `body-${id}`,
        code: "drift",
        paths: [`body-${id}`],
        category: "error",
        confidence: "confirmed",
        message: `Slow drift on body-${id}`,
        witness: {
          rank: severity,
          time: { filmTime, outputFrame, shot: { path: "shot-1", time: filmTime } },
        },
      });
      const coverage = Array.from({ length: total }, (_: unknown, i: number) => ({
        check: "motion-contact",
        key: `body-${i}`,
        required: true,
        success: true as const,
      }));
      const packet = (
        filmTime: number,
        outputFrame: number,
        shot: string,
        findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
      ): IAutoMovieInspectionDiagnostics => ({
        scope: "film",
        time: { filmTime, outputFrame, shot: { path: shot, time: filmTime } },
        findings,
        coverage,
      });

      // Contiguous frames 0, 1, 2 with slow drift peaking at frame 1 for all >40 bodies.
      for (const [frame, severity] of [[0, 1.0], [1, 3.5], [2, 2.0]] as const) {
        const t: number = frame / 24;
        observeInspectorDiagnostics(
          log,
          packet(
            t,
            frame,
            "shot-1",
            Array.from({ length: total }, (_: unknown, i: number) =>
              makeFinding(i, severity + i * 1e-4, t, frame),
            ),
          ),
          { playing: false, jump: 0 },
        );
      }
      // Clear frame 3 closes all contiguous episodes.
      observeInspectorDiagnostics(
        log,
        packet(3 / 24, 3, "shot-1", []),
        { playing: false, jump: 0 },
      );

      // Every >40 finding emitted first in exact source order, then closed episode in exact source order.
      const firstKeys: string[] = incidents
        .filter((item) => item.kind === "first")
        .map((item) => item.observation.finding.key);
      const expectedKeys: string[] = Array.from({ length: total }, (_, i) => `body-${i}`);
      assert.deepEqual(firstKeys, expectedKeys);
      const closedEpisodes = incidents.filter((item) => item.kind === "episode");
      assert.equal(closedEpisodes.length, total);
      for (let i: number = 0; i < total; ++i) {
        const ep = closedEpisodes[i]!;
        assert.equal(ep.episode.first.finding.key, `body-${i}`);
        assert.equal(ep.episode.samples, 3);
        assert.equal(ep.episode.first.time.outputFrame, 0);
        assert.equal(ep.episode.worst.time.outputFrame, 1);
        assert.equal(ep.episode.last.outputFrame, 2);
        assert.equal(ep.basis, "frames");
      }

      // Display grouping merges each first+episode pair into one visit without mutating input or losing order.
      const snapshotBefore: number = incidents.length;
      let reads: number = 0;
      const observedIncidents = new Proxy(incidents, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++reads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const groups = groupInspectorIncidents(observedIncidents);
      assert.equal(incidents.length, snapshotBefore);
      assert.equal(groups.length, total);
      counts.push(reads);

      // Recovering all findings by recorded visit.order restores exact original order 0..total-1.
      const recovered = groups
        .flatMap((group) => group.visits)
        .sort((a, b) => a.order - b.order);
      assert.deepEqual(
        recovered.map((visit) => [
          visit.order,
          visit.incident.kind === "episode"
            ? visit.incident.episode.first.finding.key
            : visit.incident.observation.finding.key,
        ]),
        expectedKeys.map((key, index) => [index, key]),
      );

      // Shot cut splits contiguous physical-time findings so separate shots never merge.
      const cutLog = createInspectorDiagnosticLog({
        diagnosticIncident: (incident): void => {
          incidents.push(incident);
        },
      });
      const beforeCut: number = incidents.length;
      observeInspectorDiagnostics(
        cutLog,
        packet(10 / 24, 10, "shot-1", [makeFinding(0, 1.0, 10 / 24, 10)]),
        { playing: false, jump: 0 },
      );
      observeInspectorDiagnostics(
        cutLog,
        packet(11 / 24, 11, "shot-2", [makeFinding(0, 2.0, 11 / 24, 11)]),
        { playing: false, jump: 0 },
      );
      observeInspectorDiagnostics(
        cutLog,
        packet(12 / 24, 12, "shot-2", [makeFinding(0, 2.5, 12 / 24, 12)]),
        { playing: false, jump: 0 },
      );
      observeInspectorDiagnostics(
        cutLog,
        packet(13 / 24, 13, "shot-2", []),
        { playing: false, jump: 0 },
      );
      const cutIncidents = incidents.slice(beforeCut);
      const cutEpisodes = cutIncidents.filter((item) => item.kind === "episode");
      assert.equal(cutEpisodes.length, 1);
      assert.equal(cutEpisodes[0]!.episode.samples, 2);
      assert.equal(cutEpisodes[0]!.episode.first.time.outputFrame, 11);
      assert.equal(cutEpisodes[0]!.episode.last.outputFrame, 12);
    }
    // Linear single-pass reads over 2*N incidents (N first + N episode).
    assert.deepEqual(counts, [96, 192]);
  });
});
