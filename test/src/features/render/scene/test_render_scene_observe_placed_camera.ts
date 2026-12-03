import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  AutoMovieRenderInspectionCamera,
  AutoMovieRenderSkinnedMesh,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * The Viewer budgets camera checks per painted frame; capture and delivery
 * finish them, and an uncheckable subject is unsupported in every host.
 *
 * Scenarios:
 *
 * 1. A 262,144-triangle sphere reaching 0.25 m in front of the near plane leaves
 *    its required near-clip check deferred in the Viewer, whose
 *    200,000-triangle cap it exceeds, and is confirmed clipped with a checked
 *    row in capture and in delivery. Reaching inside 1 m, it also leaves the
 *    frame's near-surface check deferred past the Viewer's 50,000-triangle
 *    snapshot cap, and checked, as the excluded subject, in capture and
 *    delivery. Moved across the right edge at depth 5 m, its frame-edge surface
 *    check is deferred with a candidate cut in the Viewer, while its framing
 *    row stays checked, and is checked with a confirmed cut in capture and
 *    delivery.
 * 2. A dense opaque sphere of 32,768 triangles hides a box. The optional sparse
 *    occlusion check is deferred in the Viewer, past its 3,000-triangle ray
 *    cap, and finds the blocker as a candidate with a checked row in capture
 *    and delivery.
 * 3. A subject drawing a line has no certified bounds: framing is unsupported in
 *    every host, never deferred.
 * 4. A required pixel ratio stays deferred in a delivery sample whose host
 *    supplies no renderer audit, the case only a portable caller produces.
 * 5. Exact-audit preparation grades a stock skinned cube just as the portable
 *    path does before refusing an invalid ratio. Posing the cube back inside
 *    during a new placed sample clears its prior edge cut.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases identify camera hosts, scene sizes, triangle thresholds, unsupported geometry, and the absent renderer audit control.
 * @evidence contracts/development/testing.md#behavioral-verification Checks that the Viewer defers expensive near-plane, surface-edge and occlusion checks, that capture and delivery complete them, and that unsupported data and missing renderer receipts remain distinguishable.
 * @evidence contracts/development/testing.md#independent-expectations Uses fixture triangle counts 262,144 and 32,768 against the stated caps, plus a line and a missing renderer audit to expect distinct coverage statuses.
 */
export function test_render_scene_observe_placed_camera(): void {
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
  type ITargets = Parameters<
    typeof AutoMovieRenderInspectionCamera.observePlaced
  >[0]["targets"];
  function observe(
    mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"],
    targets: ITargets,
    auditRaster?: IAutoMovieRenderDrawScene.IPlacedSample["auditRaster"],
  ): IPacket {
    scene.updateMatrixWorld(true);
    camera.updateWorldMatrix(true, false);
    return AutoMovieRenderInspectionCamera.observePlaced({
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
    });
  }
  function status(packet: IPacket, check: string): string | undefined {
    const row: IAutoMovieInspectionDiagnostics.ICoverage | undefined =
      packet.coverage.find(
        (candidate: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
          candidate.check === check,
      );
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
  TestValidator.equals(
    "dense sphere triangle count",
    (denseGeometry.index?.count ?? 0) / 3,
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
    > = observe(mode, [{ path: "hero", target: dense }]);
    clipStatuses.push(status(packet, "camera-near-clip"));
    nearStatuses.push(status(packet, "camera-near-surface"));
    clipCodes.push(codes(packet));
  }
  TestValidator.equals(
    "near clip is budgeted only in the Viewer",
    clipStatuses,
    ["deferred", "checked", "checked"],
  );
  TestValidator.equals(
    "the near-surface snapshot is budgeted only in the Viewer",
    nearStatuses,
    ["deferred", "checked", "checked"],
  );
  TestValidator.equals(
    "capture and delivery confirm the cut",
    clipCodes.slice(1),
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
  TestValidator.equals(
    "the frame-edge surface check is budgeted only in the Viewer",
    edgeRows,
    [
      ["checked", "deferred"],
      ["checked", "checked"],
      ["checked", "checked"],
    ],
  );
  TestValidator.equals(
    "the Viewer reports a candidate cut that capture and delivery confirm",
    edgeCodes,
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
  TestValidator.equals(
    "blocker triangle count",
    (blockerGeometry.index?.count ?? 0) / 3,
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
  TestValidator.equals(
    "sparse rays are budgeted only in the Viewer",
    rayStatuses,
    ["deferred", "checked", "checked"],
  );
  TestValidator.equals("capture and delivery find the blocker", rayCodes, [
    [],
    ["camera-subject-occluded:candidate"],
    ["camera-subject-occluded:candidate"],
  ]);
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
  TestValidator.equals(
    "unbounded subject is unsupported in every host",
    modes.map(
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
  TestValidator.equals(
    "required pixels wait for a renderer",
    status(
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
  TestValidator.equals("the stock edge cut is unchanged", codes(exact), [
    "frame-edge-cut:confirmed",
  ]);
  TestValidator.equals(
    "the stock check coverage is unchanged",
    exact.coverage,
    portable.coverage,
  );
  bone.position.x = 0;
  TestValidator.equals(
    "a new placed sample gets a fresh subject extent",
    codes(observe("delivery", invalidRatio, audit)),
    [],
  );

  denseGeometry.dispose();
  blockerGeometry.dispose();
  boxGeometry.dispose();
  skinGeometry.dispose();
  material.dispose();
}
