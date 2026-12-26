import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import {
  AutoMovieRenderSubjectViewpoint,
  type IAutoMovieRenderViewerSnapshotRenderer,
} from "../../index";

test("resolves the current eye before drawing and reads the resized canvas last", () => {
  const camera = new THREE.PerspectiveCamera();
  for (const [subject, key, yaw, width, height, snapshot] of [
    [{ kind: "mesh", id: "shaft:3@left", revision: null },
      "mesh:shaft:3%40left", 0, 240, 480, undefined],
    [{ kind: "역:공간", id: "%40문", revision: "a@b%" },
      "역%3A공간:%2540문@a%40b%25", 90, 2048, 512, { mimeType: "image/jpeg", quality: 0.75 }],
  ] as const) {
    assert.equal(AutoMovieRenderSubjectViewpoint.autoMovieViewerSubjectKey(subject), key);
    const label = AutoMovieRenderSubjectViewpoint.parseAutoMovieViewerSubjectKey(key);
    assert.deepEqual(label, subject);
    const scene = new THREE.Scene();
    const position = { x: yaw === 0 ? 0 : 1, y: 0, z: yaw === 0 ? 1 : 0 };
    const pose = AutoMovieRenderSubjectViewpoint.poseFromHeading(
      position, { yaw, pitch: 0 }, { fovDeg: 60, aspect: width / height }, { near: 0.1, far: 10 },
    );
    assert(vclose(pose.target, { x: 0, y: 0, z: 0 }, Number.EPSILON));
    const calls: string[] = [];
    // The canvas may fall back to PNG even when another encoding was requested.
    const payload = "data:image/png;base64,AQ==";
    const renderer: IAutoMovieRenderViewerSnapshotRenderer = {
      render: (stage, eye) => {
        assert.equal(stage, scene);
        assert.equal(eye, camera);
        renderer.domElement.width = width;
        calls.push("draw");
      },
      domElement: {
        width: 1,
        height,
        toDataURL: (type, quality) => {
          assert.equal(type, snapshot?.mimeType ?? "image/png");
          assert.equal(quality, snapshot?.quality);
          calls.push("encode");
          return payload;
        },
      },
    };
    const view = AutoMovieRenderSubjectViewpoint.captureAutoMovieViewerSubjectView({
      subject: label, pose, scene, camera, renderer,
      ...(snapshot === undefined ? {} : { snapshot, viewpoint: "right" }),
      resolveForCamera: (eye, rows) => {
        assert.equal(rows, height);
        const centre = new THREE.Vector3().applyMatrix4(eye.matrixWorldInverse);
        assert(vclose(centre, { x: 0, y: 0, z: -1 }, 4 * Number.EPSILON));
        calls.push("resolve");
      },
    });
    assert.deepEqual(calls, ["resolve", "draw", "encode"]);
    assert.equal(view.subject, label);
    assert.equal(view.viewpoint, snapshot === undefined ? null : "right");
    assert.equal(view.deliveryEvidence, false);
    assert.deepEqual(view.image, { width, height, dataUrl: payload, mimeType: snapshot?.mimeType ?? "image/png" });
    renderer.domElement.width = 1;
    assert.deepEqual(
      AutoMovieRenderSubjectViewpoint.captureSnapshot(renderer, scene, camera, snapshot), view.image,
    );
    assert.deepEqual(calls.slice(3), ["draw", "encode"]);
  }
  for (const broken of ["kind:missing%", "kind:%FF", ":model", "slot:x@"])
    assert.throws(() => AutoMovieRenderSubjectViewpoint.parseAutoMovieViewerSubjectKey(broken),
      /two hexadecimal digits|UTF-8|no kind|empty revision/);
});

test("keeps the first failed inspection operation and never encodes a stale draw", () => {
  const camera = new THREE.PerspectiveCamera();
  const scene = new THREE.Scene();
  for (const stop of ["resolve", "draw", "encode"]) {
    const fault = new Error(stop);
    const calls: string[] = [];
    function enter(step: string): void {
      calls.push(step);
      if (step === stop) throw fault;
    }
    assert.throws(() => AutoMovieRenderSubjectViewpoint.captureAutoMovieViewerSubjectView({
      camera, scene, subject: { kind: "mesh", id: "first", revision: null },
      pose: AutoMovieRenderSubjectViewpoint.poseFromHeading(
        { x: 0, y: 1, z: 0 }, { yaw: 0, pitch: -90 },
        { aspect: 1, fovDeg: 45 }, { near: 0.1, far: 20 },
      ),
      resolveForCamera: () => enter("resolve"),
      renderer: {
        render: () => enter("draw"),
        domElement: { width: 32, height: 32, toDataURL: () => { enter("encode"); return ""; } },
      },
    }), (error: unknown) => error === fault);
    assert.deepEqual(calls, ["resolve", "draw", "encode"].slice(0, ["resolve", "draw", "encode"].indexOf(stop) + 1));
  }
});

test("matches the target plane of both a shifted side view and a full overhead view", () => {
  const perspective = new THREE.PerspectiveCamera();
  const comparison = new THREE.OrthographicCamera();
  const target = new THREE.Vector3();
  const offset = new THREE.Vector3();
  for (const overhead of [false, true]) {
    const named = AutoMovieRenderSubjectViewpoint.autoMovieViewerNamedViewpoints(overhead ? 2 : undefined);
    const ring = AutoMovieRenderSubjectViewpoint.autoMovieViewerTurntableViewpoints({
      elevationsDeg: overhead ? [90, 0] : [0],
      azimuthCount: overhead ? 1 : 4,
      ...(overhead ? { distanceFactor: 2 } : {}),
    });
    const view = named.find(({ id }) => id === (overhead ? "top" : "right"))!;
    const sample = ring[overhead ? 0 : 1]!;
    assert.equal(sample.azimuthDeg, view.azimuthDeg);
    assert.equal(sample.elevationDeg, view.elevationDeg);
    assert.equal(sample.distanceFactor, view.distanceFactor);
    const pose = AutoMovieRenderSubjectViewpoint.poseFromHeading(
      overhead ? { x: 0, y: 2, z: 0 } : { x: 5, y: 0, z: 0 },
      { yaw: sample.azimuthDeg, pitch: -sample.elevationDeg },
      { aspect: overhead ? 1 : 2, fovDeg: 70 }, { near: 0.25, far: 100 },
    );
    AutoMovieRenderSubjectViewpoint.applyAutoMovieViewerSubjectPose(perspective, pose);
    if (overhead) perspective.clearViewOffset();
    else perspective.setViewOffset(400, 200, 40, 20, 300, 150);
    AutoMovieRenderSubjectViewpoint.updateComparisonCamera({
      perspective, comparison, target, offset, halfSeparation: 0.5,
    });
    assert(nclose(offset.length(), 0.5, 8 * Number.EPSILON));
    for (const point of [target, offset, overhead ? new THREE.Vector3(1, 0, 1) : new THREE.Vector3(0, 1, -1)]) {
      const before = point.clone().project(perspective);
      const after = point.clone().project(comparison);
      // A matrix inversion and two clip-space projections on a unit chart.
      assert(nclose(before.x, after.x, 32 * Number.EPSILON));
      assert(nclose(before.y, after.y, 32 * Number.EPSILON));
    }
  }
});

test("rejects repeated ring labels and non-integral azimuth counts before a capture", () => {
  assert.throws(() => AutoMovieRenderSubjectViewpoint.autoMovieViewerTurntableViewpoints({
    elevationsDeg: [1.1, 1.2], azimuthCount: 3,
  }), /twice/);
  assert.throws(() => AutoMovieRenderSubjectViewpoint.autoMovieViewerTurntableViewpoints({
    elevationsDeg: [0], azimuthCount: 1.5,
  }), /positive integer/);
});
