import { createTestProduction } from "../test/engine/createTestProduction";
import { nclose } from "@automovie/config";
import type { IAutoMovieCameraError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "vitest";
import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, OrthographicCamera, PerspectiveCamera, Scene, SphereGeometry, Sprite } from "three";

import { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { AutoMovieRenderInspectionOverlay } from "../../scene/inspection/AutoMovieRenderInspectionOverlay";
import { AutoMovieRenderPreparedModel } from "../../scene/mesh/AutoMovieRenderPreparedModel";
import { RIG_PLACES } from "../skeletal-pose/RIG_PLACES";
import { createModel } from "../test/engine/createModel";

/** The last requirement for a path owns the target and its scale in both hosts. */
test("grades a repeated focus path once using the placed camera's effective requirement", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const geometry: BoxGeometry = new BoxGeometry();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const actor: Mesh = new Mesh(geometry, material);
  actor.position.z = -5;
  scene.add(actor);
  const targets: AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] = [
    { path: "hero", target: undefined },
    { path: "hero", target: actor, minScreenHeight: 0.25 },
  ];
  try {
    scene.updateMatrixWorld();
    const placed: AutoMovieRenderInspectionCamera.IObservePlacedResult =
      AutoMovieRenderInspectionCamera.observePlaced({
        sample: { scene, camera, time: { filmTime: 0 }, width: 320, height: 320, mode: "delivery" },
        targets,
      });
    assert.deepEqual(placed.coverage.filter(({ check }) => check === "camera-framing").map(({ key, success }) => [key, success]), [["hero", true]]);
    const checked: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> =
      await AutoMovieRenderInspectionCamera.precheck({
        rate: 2,
        shots: [{ id: "medium", from: 0, to: 0.5, sample: () => ({ scene, camera, targets }) }],
      });
    assert.ok(checked.success);
    assert.deepEqual(checked.value.observations.map(({ subject }) => subject), ["hero"]);
    assert.deepEqual(checked.warnings?.map(({ kind }) => kind), ["scale"]);
    // The metre-wide near face fills one ninth of the 90° frame at 4.5 m.
    assert.ok(nclose(Number(checked.warnings[0]?.value), 1 / 9, 16 * Number.EPSILON));
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test("visits potential blockers once per ray sample and skips off-screen frames", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const geometry: BoxGeometry = new BoxGeometry();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const left: Mesh = new Mesh(geometry, material);
  const right: Mesh = new Mesh(geometry, material);
  const scenery: Group = new Group();
  const visits: number[] = [];
  let time: number = 0;
  // Three r187 Object3D.traverseVisible reads each child's visibility
  // before descending into it. Neither subject contains this branch.
  Object.defineProperty(scenery, "visible", {
    get(): boolean {
      visits.push(time);
      return true;
    },
  });
  scene.add(left, right, scenery);
  const targets: AutoMovieRenderInspectionCamera.IObservePlacedRequirement[] = [
    { path: "left", target: left },
    { path: "right", target: right },
  ];
  function sample(seconds: number): AutoMovieRenderInspectionCamera.IPrecheckSample {
    time = seconds;
    const x: number = seconds === 0.5 ? 20 : 0;
    left.position.set(x - 1, 0, -5);
    right.position.set(x + 1, 0, -5);
    return { scene, camera, targets };
  }
  try {
    const result: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> =
      await AutoMovieRenderInspectionCamera.precheck({
        rate: 2,
        shots: [{ id: "cross", from: 0, to: 1.5, sample }],
      });
    assert.deepEqual(visits, [0, 1]);
    assert.deepEqual(
      result.value.observations.map(
        (entry: AutoMovieRenderInspectionCamera.IPrecheckObservation): string => entry.result.framing,
      ),
      ["possible", "possible", "outside", "outside", "possible", "possible"],
    );
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test("measures stock actors and blockers across independently loaded copies of Three", async (): Promise<void> => {
  const requirePeer: NodeJS.Require = createRequire(__filename);
  const nativeModule: URL = pathToFileURL(join(dirname(requirePeer.resolve("three")), "three.core.js"));
  nativeModule.search = "automovie-camera-test";
  const peer: AutoMovieRenderInspectionCamera.IThreeRuntime = await import(/* @vite-ignore */ nativeModule.href);
  assert.notEqual(peer.Mesh, Mesh);
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const box: BoxGeometry = new BoxGeometry();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const peerMaterial: MeshPhysicalMaterial = new peer.MeshPhysicalMaterial();
  const actor: Mesh = new Mesh(box, material);
  const head: Mesh = new peer.Mesh(box, peerMaterial);
  const post: Mesh = new peer.Mesh(box, peerMaterial);
  actor.name = "actor";
  post.name = "post";
  actor.position.z = -5;
  head.position.y = 0.5;
  post.scale.y = 3;
  post.position.z = -3;
  actor.add(head);
  scene.add(actor, post);
  try {
    function check(): Promise<IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError>> {
      return AutoMovieRenderInspectionCamera.precheck({
        three: peer,
        shots: [{ id: "wide", from: 0, to: 0.5,
          sample: () => ({ scene, camera, targets: [{ path: "actor", target: actor }] }),
        }],
      });
    }
    const blocked: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> = await check();
    assert.equal(blocked.success, false);
    assert.deepEqual(blocked.errors.map(({ blocker, occludedShare }) => [blocker, occludedShare]), [["post", 1]]);
    peerMaterial.onBeforeCompile = (): void => {};
    const unsupported: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> = await check();
    assert.equal(unsupported.success, false);
    assert.equal(unsupported.value.observations[0]?.result.framing, "unavailable");
    assert.ok(unsupported.errors[0]?.reason.includes("No camera sample"));
  } finally {
    material.dispose();
    peerMaterial.dispose();
    box.dispose();
  }
});

test("measures a prepared opaque sphere and leaves transmissive coverage uncertain", async (): Promise<void> => {
  const model = createModel(null);
  const part = model.parts[0];
  assert.ok(part !== undefined);
  const prepared = AutoMovieRenderPreparedModel.prepare({
    ...model,
    parts: [{
      ...part,
      geometry: { type: "primitive", shape: { type: "sphere", radius: 0.12 } },
    }],
  });
  const instance = prepared.instantiate();
  const ball = instance.model.object;
  ball.name = "prop.ball";
  ball.position.z = -5;
  const geometry = new BoxGeometry();
  const material = new MeshPhysicalMaterial();
  const post = new Mesh(geometry, material);
  post.name = "post";
  post.position.z = -3;
  post.visible = false;
  const scene = new Scene();
  const camera = new PerspectiveCamera(90, 1, 0.1, 100);
  scene.add(ball, post);
  try {
    const check = () => AutoMovieRenderInspectionCamera.precheck({
      shots: [{ id: "flight", from: 0, to: 0.5,
        sample: () => ({ scene, camera, targets: [{ path: "prop.ball", target: ball }] }),
      }],
    });
    const clear = await check();
    assert.equal(clear.success, true);
    const coverage = clear.value.observations[0]?.result.occlusion;
    assert.ok(coverage?.status === "witnesses");
    assert.ok(coverage.samples.clear > 0);
    assert.equal(coverage.samples.blocked, 0);
    post.visible = true;
    const blocked = await check();
    assert.equal(blocked.success, false);
    assert.deepEqual(blocked.errors.map(({ blocker, occludedShare }) => [blocker, occludedShare]), [["post", 1]]);
    material.transmission = 0.4;
    const uncertain = await check();
    assert.equal(uncertain.success, false);
    assert.equal(uncertain.value.observations[0]?.result.occlusion.status, "unmeasured");
    assert.ok(uncertain.errors[0]?.reason.includes("No camera sample"));
  } finally {
    instance.dispose();
    prepared.dispose();
    geometry.dispose();
    material.dispose();
  }
});

test("preserves certain rays beside unseen, dense or transparent geometry", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const box: BoxGeometry = new BoxGeometry();
  const dense: SphereGeometry = new SphereGeometry(1, 20, 20);
  const opaque: MeshBasicMaterial = new MeshBasicMaterial();
  const glass: MeshBasicMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0.4 });
  const actor: Mesh = new Mesh(box, opaque);
  const blocker: Mesh = new Mesh(box, glass);
  const offCamera: Mesh = new Mesh(dense, opaque);
  const sprite: Sprite = new Sprite();
  actor.position.z = -5;
  blocker.position.z = -8;
  offCamera.position.set(100, 0, -5);
  sprite.position.set(100, 0, -5);
  scene.add(offCamera, sprite, blocker, actor);
  try {
    function check(): Promise<IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError>> {
      return AutoMovieRenderInspectionCamera.precheck({
        triangleBudget: 12,
        shots: [{ id: "wide", from: 0, to: 0.5,
          sample: () => ({ scene, camera, targets: [{ path: "actor", target: actor }] }),
        }],
      });
    }
    const clear: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> = await check();
    assert.equal(clear.success, true);
    assert.deepEqual(clear.warnings, []);
    const visible: (typeof clear.value.observations)[number]["result"]["occlusion"] | undefined =
      clear.value.observations[0]?.result.occlusion;
    assert.ok(visible?.status === "witnesses");
    assert.deepEqual(visible.samples, { blocked: 0, clear: 9 });
    blocker.position.z = -3;
    const uncertain: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> = await check();
    assert.equal(uncertain.success, false);
    assert.equal(uncertain.value.observations[0]?.result.occlusion.status, "unmeasured");
    assert.equal(uncertain.errors[0]?.location?.subject, "actor");
  } finally {
    sprite.material.dispose();
    opaque.dispose();
    glass.dispose();
    dense.dispose();
    box.dispose();
  }
});

test("reads opaque blockers and side clipping through the mounted film without a renderer", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const box: BoxGeometry = new BoxGeometry(1, 1, 1);
  const hero: Mesh = new Mesh(box, material);
  const pillar: Mesh = new Mesh(box, material);
  hero.name = "actor.hero";
  hero.position.z = -5;
  pillar.name = "pillar";
  pillar.position.z = -3;
  scene.add(hero, pillar);
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  let disposed: boolean = false;
  try {
    const result: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> =
      await AutoMovieRenderInspectionCamera.precheckFilm("wide", {
        fps: 24, durationSeconds: 2.5, width: 400, height: 400,
        create: async () => ({
          scene, camera,
          seek: (filmTime: number): void => {
            pillar.visible = filmTime <= 0.5 || filmTime === 2;
            hero.position.y = filmTime === 1 ? 4.8 : 0;
          },
          inspectionCamera: () => ({ targets: [{ path: "actor.hero", target: hero }] }),
          dispose: (): void => { disposed = true; },
        }),
      }, { rate: 2 });
    assert.equal(disposed, true);
    assert.equal(result.success, false);
    assert.deepEqual(result.errors.map((error) => [error.kind, error.blocker, error.occludedShare, error.span]), [
      ["occlusion", "pillar", 1, { start: 0, end: 0.5 }],
      ["occlusion", "pillar", 1, { start: 2, end: 2 }],
    ]);
    assert.deepEqual(result.warnings?.map((warning) => [warning.kind, warning.location?.filmTime]), [["clipped", 1]]);
    assert.match(result.warnings?.[0]?.reason ?? "", /^In wide, /u);
    assert.ok(result.warnings?.[0]?.screenBox !== undefined && result.warnings[0].screenBox.maxY > 1);
    assert.equal(result.value.observations[3]?.result.framing, "possible");
    assert.equal(result.value.observations[3]?.result.occlusion.status, "witnesses");
    const overlay = AutoMovieRenderInspectionOverlay.createDiagnosticOverlay();
    const review: Scene = new Scene();
    const bounds: Box3 = new Box3();
    try {
      const draw = (filmTime: number): ReturnType<typeof overlay.render> => overlay.render({
        scene: review, validation: result, filmTime, width: 400, height: 400, stroke: 2,
        render: (): void => { bounds.setFromObject(review); },
      });
      assert.deepEqual(draw(0), [{ label: "production error", color: 0xff0000, count: 1 }]);
      // The cube lies on the pillar's front until the shader opens it in pixels.
      assert.deepEqual([bounds.min.z, bounds.max.z], [-2.5, -2.5]);
      assert.deepEqual(draw(0.5), []);
      assert.ok(bounds.isEmpty());
      assert.deepEqual(draw(1), []);
      assert.deepEqual(draw(2), [{ label: "production error", color: 0xff0000, count: 1 }]);
    } finally {
      overlay.dispose();
    }
  } finally {
    box.dispose();
    material.dispose();
  }
});

test("reports tangent and authored in-frame edge margins as warnings", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: OrthographicCamera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  const box: BoxGeometry = new BoxGeometry();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const actor: Mesh = new Mesh(box, material);
  actor.position.z = -5;
  scene.add(actor);
  try {
    const result: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> = await AutoMovieRenderInspectionCamera.precheck({
      rate: 2,
      shots: [{ id: "close", from: 0, to: 1.5, sample: (filmTime: number) => {
        actor.position.y = filmTime === 0 ? 0.5 : filmTime === 0.5 ? 0.4 : 0;
        return { scene, camera, targets: [{ path: "actor", target: actor, minScreenMargin: filmTime === 0 ? 0 : 0.1 }] };
      } }],
    });
    assert.equal(result.success, true);
    assert.deepEqual(result.value.observations.map(({ result }) => result.framing), ["possible", "possible", "possible"]);
    assert.deepEqual(result.warnings?.map(({ kind, location }) => [kind, location?.filmTime]), [["clipped", 0], ["clipped", 0.5]]);
    assert.equal(result.warnings[0]?.value, 0);
    assert.ok(Math.abs(Number(result.warnings[1]?.value) - 0.05) < 1e-12);
  } finally {
    material.dispose();
    box.dispose();
  }
});

test("takes the drawn bodies that are bound to a rig as the subjects of a film without a staging", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const geometry: BoxGeometry = new BoxGeometry(1, 1, 1);
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const actor: Group = new Group();
  const hidden: Group = new Group();
  const frame: Group = new Group();
  const hero: Mesh = new Mesh(geometry, material);
  const extra: Mesh = new Mesh(geometry, material);
  const blocker: Mesh = new Mesh(geometry, material);
  frame.name = "court";
  actor.name = hidden.name = "actor.player";
  blocker.name = "hoop.post";
  hero.name = "hero";
  hero.position.z = extra.position.z = -5;
  blocker.position.z = -3;
  actor.add(hero);
  hidden.add(extra);
  hidden.visible = false;
  frame.add(actor, hidden, blocker);
  scene.add(frame);
  const places = { bones: [], sets: [], has: (): boolean => false, stand: (): null => null };
  Object.assign(hero, { [RIG_PLACES]: places });
  Object.assign(extra, { [RIG_PLACES]: places });
  try {
    const film = {
      fps: 24, durationSeconds: 1, width: 400, height: 400,
      create: async () => ({ scene, camera, seek: (): void => {}, dispose: (): void => {} }),
    };
    const cast: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> =
      await AutoMovieRenderInspectionCamera.precheckFilm("court", film, { rate: 2 });
    assert.equal(cast.success, false);
    assert.deepEqual(cast.errors.map((error) => [error.path, error.blocker, error.span]), [
      ["court/actor.player#0/hero", "court/hoop.post", { start: 0, end: 0.5 }],
    ]);
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test("places the active film camera on the output clock and transition handles on their shot clock", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const live: number[] = [];
  const handles: [string, number, number][] = [];
  const coverage: [number, string, number][] = [];
  const result: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> = await AutoMovieRenderInspectionCamera.precheckFilm("cut", {
    fps: 24, durationSeconds: 2, width: 400, height: 400,
    create: async () => ({
      scene, camera,
      playback: {
        production: createTestProduction([
          { shot: "old", start: 2, duration: 2, rate: 2, dissolve: 0.5 },
          { shot: "next", start: 0.25, duration: 1 },
        ], 24, "cut"),
      },
      seek: (second: number): void => { live.push(second); },
      seekShot: (shot: string, local: number, second: number): void => {
        handles.push([shot, local, second]);
      },
      inspectionCamera: ({ time }) => {
        assert.ok(time.shot !== undefined);
        coverage.push([time.filmTime, time.shot.path, time.shot.time]);
        return { targets: [] };
      },
      dispose: (): void => {},
    }),
  }, { rate: 2 });
  assert.deepEqual(live, [0, 0.5, 1, 1.5]);
  assert.deepEqual(handles, [["old", 4, 1]]);
  assert.deepEqual(coverage, [
    [0, "old", 2], [0.5, "old", 3], [1, "old", 4],
    [1, "next", 0.25], [1.5, "next", 0.75],
  ]);
  assert.deepEqual(result.warnings?.map(({ shot, reason, span }) => [shot, reason.includes(` in ${shot} over`), span]), [
    ["old", true, { start: 0, end: 1 }], ["next", true, { start: 1, end: 1.5 }],
  ]);
});

test("reports an occlusion the film means as intended, by target, interval and blocker", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const box: BoxGeometry = new BoxGeometry();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const face: Mesh = new Mesh(box, material);
  const lamp: Mesh = new Mesh(box, material);
  face.name = "face";
  lamp.name = "lamp";
  face.position.z = -5;
  lamp.scale.y = 3;
  lamp.position.z = -3;
  scene.add(face, lamp);
  function check(
    occlusions: AutoMovieRenderInspectionCamera.IPrecheckOcclusion[],
  ): Promise<IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError>> {
    return AutoMovieRenderInspectionCamera.precheck({
      occlusions,
      rate: 2,
      shots: [{ id: "two-shot", from: 0, to: 1,
        sample: () => ({ scene, camera, targets: [{ path: "face", target: face }] }),
      }],
    });
  }
  try {
    // Unmeant, the lamp fails the face over both samples.
    const unmeant = await check([]);
    assert.equal(unmeant.success, false);
    assert.deepEqual(unmeant.errors.map(({ path, blocker, span }) => [path, blocker, span]), [
      ["face", "lamp", { start: 0, end: 0.5 }],
    ]);
    assert.deepEqual(unmeant.value.intended, []);

    // Meant at the first sample only: the second still fails.
    const meant = await check([{ subject: "face", from: 0, to: 0.25, blocker: "lamp", reason: "the reveal" }]);
    assert.equal(meant.success, false);
    assert.deepEqual(meant.errors.map(({ span }) => span), [{ start: 0.5, end: 0.5 }]);
    assert.deepEqual(meant.value.intended, [
      { shot: "two-shot", subject: "face", filmTime: 0, occludedShare: 1, blocker: "lamp", reason: "the reveal" },
    ]);

    // Another blocker or another target covers nothing.
    for (const occlusion of [
      { subject: "face", from: 0, to: 1, blocker: "door", reason: "the door" },
      { subject: "hands", from: 0, to: 1, reason: "the table" },
    ]) {
      const other = await check([occlusion]);
      assert.equal(other.success, false);
      assert.equal(other.errors.length, 1);
      assert.deepEqual(other.value.intended, []);
    }

    // Any blocker, over the whole shot, passes.
    const whole = await check([{ subject: "face", from: 0, to: 1, reason: "the reveal" }]);
    assert.equal(whole.success, true);
    assert.equal(whole.value.intended.length, 2);

    for (const occlusion of [
      { subject: "face", from: 0.5, to: 0.25, reason: "backwards" },
      { subject: "face", from: 0, to: 1, reason: " " },
      { subject: "", from: 0, to: 1, reason: "nobody" },
    ])
      await assert.rejects(check([occlusion]), /Intended occlusion/u);
  } finally {
    box.dispose();
    material.dispose();
  }
});

/**
 * Without a stated rate every frame of the film is read, so a wall that hides
 * the subject for three frames of a pan is found. Without a stated limit a
 * target half hidden is observed and not judged.
 */
test("finds a wall that hides the subject for three frames and leaves a partial cover to the author", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const box: BoxGeometry = new BoxGeometry();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const hero: Mesh = new Mesh(box, material);
  const wall: Mesh = new Mesh(box, material);
  wall.name = "wall";
  hero.position.z = -5;
  wall.position.z = -3;
  scene.add(hero, wall);
  let reads: number = 0;
  function check(
    hides: (frame: number) => boolean,
    x: number,
    maxOcclusionRatio?: number,
  ): Promise<IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError>> {
    reads = 0;
    return AutoMovieRenderInspectionCamera.precheckFilm("pan", {
      fps: 24, durationSeconds: 1, width: 400, height: 400,
      create: async () => ({
        scene, camera,
        seek: (seconds: number): void => {
          ++reads;
          wall.visible = hides(Math.round(seconds * 24));
          wall.position.x = x;
        },
        inspectionCamera: () => ({
          targets: [{
            path: "hero", target: hero,
            ...(maxOcclusionRatio === undefined ? {} : { maxOcclusionRatio }),
          }],
        }),
        dispose: (): void => {},
      }),
    });
  }
  try {
    const pan = await check((frame: number): boolean => frame >= 7 && frame <= 9, 0);
    assert.equal(reads, 24);
    assert.equal(pan.success, false);
    assert.deepEqual(pan.errors.map(({ blocker, occludedShare, span }) => [blocker, occludedShare, span]), [
      ["wall", 1, { start: 7 / 24, end: 9 / 24 }],
    ]);

    // The wall's edge stands near the subject's middle.
    const partial = await check((): boolean => true, 0.55);
    assert.equal(partial.success, true);
    const seen = partial.value.observations[0]?.result.occlusion;
    assert.ok(seen?.status === "witnesses");
    assert.ok(seen.samples.blocked > 0 && seen.samples.clear > 0);
    const limited = await check((): boolean => true, 0.55, 0.1);
    assert.equal(limited.success, false);
    assert.deepEqual(limited.errors.map(({ span }) => span), [{ start: 0, end: 23 / 24 }]);
  } finally {
    box.dispose();
    material.dispose();
  }
});

test("Build only retained camera reasons and reuse unchanged mesh bounds", async (): Promise<void> => {
  const { groupCameraFindings } = await import("./groupCameraFindings");
  const { prepareCameraRayScene } = await import("./prepareCameraRayScene");
  const { STOCK_CAMERA_THREE } = await import("./STOCK_CAMERA_THREE");

  for (const count of [8, 16]) {
    // 1. Retained camera reasons: 1 reason built per contiguous run (not N),
    //    preserving split runs, stronger later witnesses and named blockers.
    let builtCount: number = 0;
    const samples = Array.from({ length: count }, (_, i: number) => ({
      domain: "camera" as const,
      kind: "occlusion" as const,
      severity: "error" as const,
      shot: "wide",
      path: "hero",
      blocker: "pillar",
      value: (i + 1) / count,
      occludedShare: (i + 1) / count,
      expected: "Some of the subject visible",
      reason: "",
      buildReason: (): string => {
        ++builtCount;
        return `witness-${i}`;
      },
      fix: "move",
      location: { subject: "hero", filmTime: i * 0.5 },
    }));
    const grouped = groupCameraFindings(samples, 0, 2);
    assert.equal(grouped.length, 1);
    assert.equal(builtCount, 1);
    assert.match(grouped[0]!.reason, /^witness-/u);
    assert.ok(grouped[0]!.reason.startsWith(`witness-${count - 1} over`));
    assert.deepEqual(grouped[0]!.span, { start: 0, end: (count - 1) * 0.5 });
    // Control: building eagerly for every sample performs N builds.
    assert.ok(count > builtCount);

    // Split run (gap at index 2) builds exactly 2 reasons.
    builtCount = 0;
    const split = groupCameraFindings(
      [samples[0]!, samples[1]!, samples[3]!, samples[4]!],
      0,
      2,
    );
    assert.equal(split.length, 2);
    assert.equal(builtCount, 2);

    // 2. Subject-indexed intended occlusions + per-shot world-box reuse across N samples and N static meshes.
    const scene: Scene = new Scene();
    const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
    const mat: MeshBasicMaterial = new MeshBasicMaterial();
    const actorGeo: BoxGeometry = new BoxGeometry(1, 1, 1);
    const actor: Mesh = new Mesh(actorGeo, mat);
    actor.name = "hero";
    actor.position.z = -5;
    const wallGeo: BoxGeometry = new BoxGeometry(1, 1, 1);
    const wall: Mesh = new Mesh(wallGeo, mat);
    wall.name = "wall";
    wall.position.z = -3;
    scene.add(actor, wall);
    const propGeos: BoxGeometry[] = [];
    const props: Mesh[] = [];
    let boxClones: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const pg: BoxGeometry = new BoxGeometry(0.4, 0.4, 0.4);
      pg.computeBoundingBox();
      const origBox: Box3 = pg.boundingBox!;
      const origClone = origBox.clone.bind(origBox);
      origBox.clone = (): Box3 => {
        ++boxClones;
        return origClone();
      };
      propGeos.push(pg);
      const mesh: Mesh = new Mesh(pg, mat);
      mesh.name = `prop-${i}`;
      mesh.position.set(-2 + i * 0.2, 1.5, -5);
      scene.add(mesh);
      props.push(mesh);
    }

    let occlusionSubjectReads: number = 0;
    const occlusions: AutoMovieRenderInspectionCamera.IPrecheckOcclusion[] =
      Array.from({ length: count }, (_, i: number) => {
        const subj: string = i === count - 1 ? "hero" : `other-${i}`;
        return {
          get subject(): string {
            ++occlusionSubjectReads;
            return subj;
          },
          from: 0,
          to: count,
          blocker: "wall",
          reason: `meant-${i}`,
        };
      });

    try {
      const warm = await AutoMovieRenderInspectionCamera.precheck({
        rate: 2,
        occlusions,
        shots: [
          {
            id: "steady",
            from: 0,
            to: count / 2,
            sample: () => ({ scene, camera, targets: [{ path: "hero", target: actor }] }),
          },
        ],
      });
      assert.equal(warm.success, true);
      assert.equal(warm.value.intended.length, count);
      // Subject read once per occlusion during indexing (N), not N*N during N breaches.
      assert.equal(occlusionSubjectReads, count);
      // Static props compute world box once per shot (N), not N*N across N samples.
      assert.equal(boxClones, count);

      // Control: uncached prepareCameraRayScene across N samples recomputes N*N world boxes.
      let coldClones: number = 0;
      scene.updateMatrixWorld();
      for (let s: number = 0; s < count; ++s) {
        const before: number = boxClones;
        const rayScene = prepareCameraRayScene(scene, camera, []);
        void rayScene.candidates;
        coldClones += boxClones - before;
      }
      assert.equal(coldClones, 0); // empty runtimes skips stock bounds
      const fullBefore: number = boxClones;
      for (let s: number = 0; s < count; ++s) {
        const rayScene = prepareCameraRayScene(scene, camera, STOCK_CAMERA_THREE);
        void rayScene.candidates;
      }
      assert.equal(boxClones - fullBefore, count * count);

      // Moving mesh and edited geometry boundingBox invalidate cached world box immediately and match cold run.
      const mover: Mesh = props[0]!;
      const moverOrigX: number = mover.position.x;
      const moverOrigMax: number = mover.geometry.boundingBox!.max.x;
      let sampleStep: number = 0;
      boxClones = 0;
      const dynamicResult = await AutoMovieRenderInspectionCamera.precheck({
        rate: 2,
        shots: [
          {
            id: "move",
            from: 0,
            to: 1.5,
            sample: () => {
              if (sampleStep === 1) mover.position.x = moverOrigX + 0.5;
              if (sampleStep === 2) mover.geometry.boundingBox!.max.x = moverOrigMax + 0.25;
              ++sampleStep;
              return { scene, camera, targets: [{ path: "hero", target: actor }] };
            },
          },
        ],
      });
      // Props 1..count-1 compute once (count - 1); mover computes on all 3 samples (+3) = count + 2.
      assert.equal(boxClones, count + 2);
      // Undo edits and compare with fresh cold run.
      mover.position.x = moverOrigX;
      mover.geometry.boundingBox!.max.x = moverOrigMax;
      const freshAfterUndo = await AutoMovieRenderInspectionCamera.precheck({
        rate: 2,
        occlusions,
        shots: [
          {
            id: "steady",
            from: 0,
            to: count / 2,
            sample: () => ({ scene, camera, targets: [{ path: "hero", target: actor }] }),
          },
        ],
      });
      assert.deepEqual(freshAfterUndo.value.intended, warm.value.intended);
      assert.equal(dynamicResult.success, false);
    } finally {
      actorGeo.dispose();
      wallGeo.dispose();
      for (const pg of propGeos) pg.dispose();
      mat.dispose();
    }
  }
});
