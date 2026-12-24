import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  type AutoMovieRenderInspectionCamera,
  AutoMovieRenderSkinnedMesh,
  type IAutoMovieRenderDrawScene,
} from "../../index";
import * as THREE from "three";

import type { ICameraInspectionWork } from "./ICameraInspectionWork";
import { observePlacedInspectionCamera } from "./observePlacedInspectionCamera";

/**
 * A caller whose time is used up defers the camera checks of surfaces; capture
 * and delivery finish them, and an uncheckable subject is unsupported in every
 * host. The Viewer below refuses each check it is asked for.
 *
 * Scenarios:
 *
 * 1. A 262,144-triangle sphere reaching 0.25 m in front of the near plane leaves
 *    its required near-clip check deferred in the Viewer, and is confirmed
 *    clipped with a checked row in capture and in delivery. Reaching inside 1 m,
 *    it also leaves the frame's near-surface check deferred, and checked, as the
 *    excluded subject, in capture and delivery. Moved across the right edge at depth 5 m, its frame-edge surface
 *    check is deferred with a candidate cut in the Viewer, while its framing
 *    row stays checked, and is checked with a confirmed cut in capture and
 *    delivery.
 * 2. A dense opaque sphere of 32,768 triangles hides a box. The optional sparse
 *    occlusion check is deferred in the Viewer, and finds the blocker as a candidate with a checked row in capture
 *    and delivery.
 * 3. A subject drawing a line has no certified bounds: framing is unsupported in
 *    every host, never deferred.
 * 4. A required pixel ratio stays deferred in a delivery sample whose host
 *    supplies no renderer audit, the case only a portable caller produces.
 * 5. Exact-audit preparation grades a stock skinned cube just as the portable
 *    path does before refusing an invalid ratio. Posing the cube back inside
 *    during a new placed sample clears its prior edge cut.
 *
 */
test("defers costly camera checks in the viewer and finishes them in capture and delivery", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    90,
    1,
    1,
    20,
  );
  scene.add(camera);
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const modes: readonly IAutoMovieRenderDrawScene.IPlacedSample["mode"][] = [
    "viewer",
    "capture",
    "delivery",
  ];
  /** The camera observer's findings and coverage for one sample. */
  type IPacket = Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;

  /** Source requirements active in the sample. */
  type ITargets = AutoMovieRenderInspectionCamera.IObservePlacedProps["targets"];
  function observe(
    mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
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
  const asked: Set<ICameraInspectionWork["kind"]> = new Set();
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

  // 1. A dense subject cut by the near plane.
  const denseGeometry: THREE.SphereGeometry = new THREE.SphereGeometry(
    0.5,
    512,
    257,
  );
  assert.deepEqual((denseGeometry.index?.count ?? 0) / 3,
    262_144,
  );
  const dense: THREE.Mesh = new THREE.Mesh(denseGeometry, material);
  dense.position.set(0, 0, -1.25);
  scene.add(dense);
  const clipStatuses: (string | undefined)[] = [];
  const nearStatuses: (string | undefined)[] = [];
  const clipCodes: string[][] = [];
  for (const mode of modes) {
    const packet: Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    > = observe(mode, [{ path: "hero", target: dense }], undefined, {
      distance: 1,
      maxCoverage: 0.5,
    });
    clipStatuses.push(status(packet, "camera-near-clip"));
    nearStatuses.push(status(packet, "camera-near-surface"));
    clipCodes.push(codes(packet));
  }
  assert.deepEqual(clipStatuses,
    ["deferred", "checked", "checked"],
  );
  assert.deepEqual(nearStatuses,
    ["deferred", "checked", "checked"],
  );
  assert.deepEqual(clipCodes.slice(1),
    [
      ["camera-subject-clipped-near:confirmed"],
      ["camera-subject-clipped-near:confirmed"],
    ],
  );

  // 1b. The same dense subject across the right edge of the frame.
  dense.position.set(5, 0, -5);
  const edgeRows: (string | undefined)[][] = [];
  const edgeCodes: string[][] = [];
  for (const mode of modes) {
    const packet: IPacket = observe(mode, [{ path: "hero", target: dense }]);
    edgeRows.push([
      status(packet, "camera-framing"),
      status(packet, "camera-frame-edge"),
    ]);
    edgeCodes.push(codes(packet));
  }
  assert.deepEqual(edgeRows,
    [
      ["checked", "deferred"],
      ["checked", "checked"],
      ["checked", "checked"],
    ],
  );
  assert.deepEqual(edgeCodes,
    [
      ["frame-edge-cut:candidate"],
      ["frame-edge-cut:confirmed"],
      ["frame-edge-cut:confirmed"],
    ],
  );
  dense.removeFromParent();

  // 2. A dense blocker in front of an optional subject.
  const blockerGeometry: THREE.SphereGeometry = new THREE.SphereGeometry(
    2,
    128,
    129,
  );
  assert.deepEqual((blockerGeometry.index?.count ?? 0) / 3,
    32_768,
  );
  const blocker: THREE.Mesh = new THREE.Mesh(blockerGeometry, material);
  blocker.position.set(0, 0, -6);
  const boxGeometry: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const hidden: THREE.Mesh = new THREE.Mesh(boxGeometry, material);
  hidden.position.set(0, 0, -12);
  scene.add(blocker, hidden);
  const rayStatuses: (string | undefined)[] = [];
  const rayCodes: string[][] = [];
  for (const mode of modes) {
    const packet: Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    > = observe(mode, [{ path: "hidden", target: hidden }]);
    rayStatuses.push(status(packet, "camera-occlusion"));
    rayCodes.push(codes(packet));
  }
  assert.deepEqual(rayStatuses,
    ["deferred", "checked", "checked"],
  );
  assert.deepEqual(rayCodes, [
    [],
    ["camera-subject-occluded:candidate"],
    ["camera-subject-occluded:candidate"],
  ]);
  assert.deepEqual([...asked], ["camera-rays", "camera-planes", "camera-surfaces"]);
  blocker.removeFromParent();

  // 3. An uncheckable subject.
  const lineMaterial: THREE.LineBasicMaterial = new THREE.LineBasicMaterial();
  const line: THREE.Line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 1, 0),
    ]),
    lineMaterial,
  );
  hidden.add(line);
  assert.deepEqual(modes.map(
      (
        mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
      ): string | undefined =>
        status(
          observe(mode, [{ path: "hidden", target: hidden }]),
          "camera-framing",
        ),
    ),
    ["unsupported", "unsupported", "unsupported"],
  );
  line.removeFromParent();
  line.geometry.dispose();
  lineMaterial.dispose();

  // 4. A required ratio without the host's renderer audit.
  hidden.position.set(0, 0, -5);
  assert.deepEqual(status(
      observe("delivery", [
        { path: "hidden", target: hidden, maxOcclusionRatio: 0.25 },
      ]),
      "camera-occlusion",
    ),
    "deferred",
  );

  // 5. Both geometric checks run before the exact pixel ratio is admitted.
  const audit: IAutoMovieRenderDrawScene.IPlacedSampleAuditRaster = {
    get renderer(): THREE.WebGLRenderer {
      throw new Error("An invalid coverage ratio has no pixel consumer");
    },
    factor: 1,
  };
  hidden.removeFromParent();
  const skinGeometry: THREE.BoxGeometry = boxGeometry.clone();
  const vertices: number = skinGeometry.getAttribute("position").count;
  const weights: Float32Array = new Float32Array(vertices * 4);
  for (let vertex: number = 0; vertex < vertices; ++vertex)
    weights[vertex * 4] = 1;
  skinGeometry.setAttribute(
    "skinIndex",
    new THREE.Uint16BufferAttribute(new Uint16Array(vertices * 4), 4),
  );
  skinGeometry.setAttribute(
    "skinWeight",
    new THREE.Float32BufferAttribute(weights, 4),
  );
  const bone: THREE.Bone = new THREE.Bone();
  const skin: AutoMovieRenderSkinnedMesh = new AutoMovieRenderSkinnedMesh(
    skinGeometry,
    material,
  );
  skin.add(bone);
  skin.position.z = -5;
  scene.add(skin);
  scene.updateMatrixWorld(true);
  skin.bind(new THREE.Skeleton([bone]));
  const invalidRatio: ITargets = [
    { path: "skin", target: skin, maxOcclusionRatio: -0.25 },
  ];
  bone.position.x = 5;
  const portable: IPacket = observe("delivery", invalidRatio);
  const exact: IPacket = observe("delivery", invalidRatio, audit);
  assert.deepEqual(codes(exact), [
    "frame-edge-cut:confirmed",
  ]);
  assert.deepEqual(exact.coverage,
    portable.coverage,
  );
  bone.position.x = 0;
  assert.deepEqual(codes(observe("delivery", invalidRatio, audit)),
    [],
  );

  denseGeometry.dispose();
  blockerGeometry.dispose();
  boxGeometry.dispose();
  skinGeometry.dispose();
  material.dispose();
});
