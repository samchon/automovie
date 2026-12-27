import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  type AutoMovieRenderInspectionCamera,
  AutoMovieRenderSkinnedMesh,
  type IAutoMovieRenderDrawScene,
} from "../../index";
import * as THREE from "three";

import type { ICameraInspectionWork } from "./ICameraInspectionWork";
import { observePlacedInspectionCamera } from "./observePlacedInspectionCamera";

/** The camera observer's findings and coverage for one sample. */
type IPacket = Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

/** Source requirements active in the sample. */
type ITargets = AutoMovieRenderInspectionCamera.IObservePlacedProps["targets"];

type IMode = IAutoMovieRenderDrawScene.IPlacedSample["mode"];

const MODES: readonly IMode[] = ["viewer", "capture", "delivery"];

/** A scene of the given objects, seen along -Z by a square view of 90 degrees from 1 m on. */
function look(...objects: readonly THREE.Object3D[]) {
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 1, 20);
  scene.add(camera, ...objects);
  /** What the viewer was asked to do, whose time is used up. */
  const asked: Set<ICameraInspectionWork["kind"]> = new Set();
  function observe(
    mode: IMode,
    targets: ITargets,
    auditRaster?: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
    nearSurface?: AutoMovieRenderInspectionCamera.INearSurfaceLimit,
  ): IPacket {
    scene.updateMatrixWorld(true);
    camera.updateWorldMatrix(true, false);
    return observePlacedInspectionCamera({
      sample: {
        time: { filmTime: 0 },
        scene,
        camera,
        width: 100,
        height: 100,
        mode,
        ...(auditRaster === undefined ? {} : { auditRaster }),
      },
      targets,
      ...(nearSurface === undefined ? {} : { nearSurface }),
    }, mode === "viewer"
      ? ({ kind }: ICameraInspectionWork): boolean => {
          asked.add(kind);
          return true;
        }
      : undefined);
  }
  return { observe, asked, scene };
}

function box(edge: number, x: number, z: number): THREE.Mesh {
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(edge, edge, edge), new THREE.MeshStandardMaterial());
  mesh.position.set(x, 0, z);
  return mesh;
}

function status(packet: IPacket, check: string): string | undefined {
  const row: IAutoMovieInspectionDiagnostics.ICoverage | undefined =
    packet.coverage.find(
      (candidate: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
        candidate.check === check,
    );
  if (row?.success === false && row.type === "deferred" && row.code !== "needs-renderer-audit")
    assert.equal(row.code, "time-limit");
  return row === undefined ? undefined : row.success ? "checked" : row.type;
}

function codes(packet: IPacket): string[] {
  return packet.findings.map(
    (finding: IAutoMovieInspectionDiagnostics.IFinding): string =>
      `${finding.code}:${finding.confidence}`,
  );
}

/**
 * A caller whose time is used up defers the camera checks of surfaces; capture
 * and delivery finish them. The viewer here refuses each check that it is asked for.
 */
describe("observePlacedInspectionCamera", (): void => {
  test("defers the near plane and the near surfaces in the viewer alone", (): void => {
    // The box reaches 0.25 m in front of the near plane.
    const hero: THREE.Mesh = box(1, 0, -1.25);
    const { observe, asked } = look(hero);
    const packets: IPacket[] = MODES.map((mode: IMode): IPacket =>
      observe(mode, [{ path: "hero", target: hero }], undefined, { distance: 1, maxCoverage: 0.5 }));
    assert.deepEqual(packets.map((packet: IPacket): unknown => status(packet, "camera-near-clip")), ["deferred", "checked", "checked"]);
    assert.deepEqual(packets.map((packet: IPacket): unknown => status(packet, "camera-near-surface")), ["deferred", "checked", "checked"]);
    for (const packet of packets.slice(1)) assert.deepEqual(codes(packet), ["camera-subject-clipped-near:confirmed"]);
    assert.deepEqual([...asked], ["camera-rays", "camera-planes", "camera-surfaces"]);
  });

  test("tells a cut by the edge of the frame as a candidate where it may not look at the surface", (): void => {
    const hero: THREE.Mesh = box(1, 5, -5);
    const { observe } = look(hero);
    const rows: unknown[] = MODES.map((mode: IMode): unknown => {
      const packet: IPacket = observe(mode, [{ path: "hero", target: hero }]);
      return [status(packet, "camera-framing"), status(packet, "camera-frame-edge"), ...codes(packet)];
    });
    assert.deepEqual(rows, [
      ["checked", "deferred", "frame-edge-cut:candidate"],
      ["checked", "checked", "frame-edge-cut:confirmed"],
      ["checked", "checked", "frame-edge-cut:confirmed"],
    ]);
  });

  test("defers the sparse rays to a hidden subject in the viewer alone", (): void => {
    const hidden: THREE.Mesh = box(1, 0, -12);
    const { observe } = look(box(4, 0, -6), hidden);
    const rows: unknown[] = MODES.map((mode: IMode): unknown => {
      const packet: IPacket = observe(mode, [{ path: "hidden", target: hidden }]);
      return [status(packet, "camera-occlusion"), ...codes(packet)];
    });
    assert.deepEqual(rows, [
      ["deferred"],
      ["checked", "camera-subject-occluded:candidate"],
      ["checked", "camera-subject-occluded:candidate"],
    ]);
  });

  test("supports no framing of a subject that draws a line, whoever asks", (): void => {
    const subject: THREE.Mesh = box(1, 0, -12);
    subject.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)]),
      new THREE.LineBasicMaterial(),
    ));
    const { observe } = look(subject);
    for (const mode of MODES)
      assert.equal(status(observe(mode, [{ path: "subject", target: subject }]), "camera-framing"), "unsupported");
  });

  test("defers a required ratio whose host has no audit of the picture", (): void => {
    const subject: THREE.Mesh = box(1, 0, -5);
    const packet: IPacket = look(subject).observe("delivery", [{ path: "subject", target: subject, maxOcclusionRatio: 0.25 }]);
    assert.equal(status(packet, "camera-occlusion"), "deferred");
  });

  test("grades the frame of a skinned subject before it admits a pixel ratio, and anew in each sample", (): void => {
    const audit: IAutoMovieRenderDrawScene.IPlacedSampleAuditRaster = {
      get renderer(): THREE.WebGLRenderer {
        throw new Error("An invalid coverage ratio has no pixel consumer");
      },
      factor: 1,
    };
    const { geometry, material }: THREE.Mesh = box(1, 0, 0);
    const vertices: number = geometry.getAttribute("position").count;
    geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Uint16Array(vertices * 4), 4));
    geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(
      Array.from({ length: vertices * 4 }, (_: unknown, i: number): number => (i % 4 === 0 ? 1 : 0)), 4,
    ));
    const bone: THREE.Bone = new THREE.Bone();
    const skin: AutoMovieRenderSkinnedMesh = new AutoMovieRenderSkinnedMesh(geometry, material);
    skin.add(bone);
    skin.position.z = -5;
    const { observe, scene } = look(skin);
    scene.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton([bone]));
    const invalidRatio: ITargets = [{ path: "skin", target: skin, maxOcclusionRatio: -0.25 }];
    bone.position.x = 5;
    const exact: IPacket = observe("delivery", invalidRatio, audit);
    assert.deepEqual(codes(exact), ["frame-edge-cut:confirmed"]);
    assert.deepEqual(exact.coverage, observe("delivery", invalidRatio).coverage);
    bone.position.x = 0;
    assert.deepEqual(codes(observe("delivery", invalidRatio, audit)), []);
  });
});
