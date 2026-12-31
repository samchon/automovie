import { nclose } from "@automovie/config";
import type {
  IAutoMovieInspectionPickHit,
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieTrackedPoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderPopulation } from "../../scene/formation/AutoMovieRenderPopulation";
import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";
import { createFormationShadowInputs } from "../test/render/createFormationShadowInputs";
import { pickInspection } from "./pickInspection";
import { trackSurfacePoints } from "./trackSurfacePoints";

describe("trackSurfacePoints", (): void => {
  const WIDTH: number = 400;
  const HEIGHT: number = 300;

  /** Focal length in pixels of a 60 degree lens over the raster height. */
  const FOCAL: number = HEIGHT / 2 / (1 / Math.sqrt(3));

  function lens(): THREE.PerspectiveCamera {
    return new THREE.PerspectiveCamera(60, WIDTH / HEIGHT, 0.1, 100);
  }

  /** A solid, or the surface each `material` option describes. */
  function mesh(
    name: string,
    geometry: THREE.BufferGeometry,
    z: number,
    material: THREE.Material = new THREE.MeshStandardMaterial(),
  ): THREE.Mesh {
    const object: THREE.Mesh = new THREE.Mesh(geometry, material);
    object.name = name;
    object.position.z = z;
    return object;
  }

  function seed(
    scene: THREE.Scene,
    camera: THREE.Camera,
    u: number,
    v: number,
  ): IAutoMovieInspectionPickHit {
    const { hits } = pickInspection({ scene, camera, point: { u, v } });
    assert.ok(hits[0] !== undefined, "the seed meets a surface");
    return hits[0];
  }

  function track(
    scene: THREE.Scene,
    camera: THREE.Camera,
    point: IAutoMovieDrawnSurfacePoint,
  ): IAutoMovieTrackedPoint {
    return trackSurfacePoints(scene, camera, WIDTH, HEIGHT, [point])[0]!;
  }

  function place(point: IAutoMovieTrackedPoint): IAutoMovieTrackedPoint.IPlaced {
    assert.ok(point.state !== "ended", "the point is placed");
    return point;
  }

  function at(point: IAutoMovieTrackedPoint, x: number, y: number): void {
    const { pixel } = place(point);
    assert.ok(
      pixel !== null && nclose(pixel.x, x, 1e-4) && nclose(pixel.y, y, 1e-4),
      `${JSON.stringify(pixel)} is not ${x}, ${y}`,
    );
  }

  test("digests each drawn topology once per settled frame for all its points", (): void => {
    const counts: number[] = [];
    for (const indexed of [true, false]) {
      const plane: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 2, 2, 2);
      const geometry: THREE.BufferGeometry = indexed ? plane : plane.toNonIndexed();
      const camera: THREE.PerspectiveCamera = lens();
      const scene: THREE.Scene = new THREE.Scene().add(mesh("pane", geometry, -4));
      const { surface } = seed(scene, camera, 0.51, 0.48);
      const attribute: THREE.BufferAttribute = geometry.index ??
        (geometry.getAttribute("position") as THREE.BufferAttribute);
      const raw: THREE.TypedArray = attribute.array;
      let reads: number = 0;
      attribute.array = new Proxy(raw, {
        get(target, key): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      });
      for (const size of [8, 16]) {
        raw[0] = raw[0]! + 1;
        attribute.needsUpdate = true;
        reads = 0;
        const points = Array.from({ length: size }, () => surface);
        const result = trackSurfacePoints(scene, camera, WIDTH, HEIGHT, points);
        assert.deepEqual(result.map(({ state }) => state), Array(size).fill("ended"));
        counts.push(reads / raw.length);
        raw[0] = raw[0]! - 1;
        attribute.needsUpdate = true;
        assert.equal(track(scene, camera, surface).state, "visible");
      }
    }
    assert.deepEqual(counts, [1, 1, 1, 1]);
  });

  test("keeps a marked ball's identity while an upright passes in front of it", (): void => {
    const ball: THREE.Mesh = mesh("ball", new THREE.SphereGeometry(0.5, 24, 16), -5);
    const post: THREE.Mesh = mesh("post", new THREE.BoxGeometry(0.4, 4, 0.1), -2);
    post.position.x = -2;
    const scene: THREE.Scene = new THREE.Scene().add(ball, post);
    const camera: THREE.PerspectiveCamera = lens();
    const { surface } = seed(scene, camera, 0.51, 0.48);
    assert.equal(surface.path, "ball");
    const states: string[] = [-2, -0.5, 0, 0.5, 2].map((x: number): string => {
      post.position.x = x;
      const point: IAutoMovieTrackedPoint = track(scene, camera, surface);
      at(point, 0.51 * WIDTH, 0.48 * HEIGHT);
      return point.state;
    });
    assert.deepEqual(states, ["visible", "visible", "occluded", "visible", "visible"]);
  });

  test("moves a translating point by the pinhole displacement of its own depth", (): void => {
    const wall: THREE.Mesh = mesh("wall", new THREE.PlaneGeometry(2, 2), -4);
    const scene: THREE.Scene = new THREE.Scene().add(wall);
    const camera: THREE.PerspectiveCamera = lens();
    const { surface } = seed(scene, camera, 0.5, 0.5);
    at(track(scene, camera, surface), 200, 150);
    // 0.3 m right and 0.2 m up at 4 m move it 0.075 and 0.05 focal lengths.
    wall.position.set(0.3, 0.2, -4);
    const moved: IAutoMovieTrackedPoint = track(scene, camera, surface);
    at(moved, 200 + 0.075 * FOCAL, 150 - 0.05 * FOCAL);
    assert.ok(nclose(place(moved).depth, 4, 1e-6));
    assert.deepEqual(track(scene, camera, surface), moved);
  });

  test("follows a bending indexed surface and ends on a recut or replaced one", (): void => {
    const sheet: THREE.Mesh = mesh(
      "sheet",
      new THREE.PlaneGeometry(2, 2, 2, 2),
      -4,
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }),
    );
    const scene: THREE.Scene = new THREE.Scene().add(sheet);
    const camera: THREE.PerspectiveCamera = lens();
    const { surface } = seed(scene, camera, 0.5, 0.5);
    const position: THREE.BufferAttribute = sheet.geometry.getAttribute("position") as THREE.BufferAttribute;
    // The sheet's middle vertex, which the centre of the picture shows.
    position.setXYZ(4, 0.5, 0, 0);
    position.needsUpdate = true;
    at(track(scene, camera, surface), 200 + 0.125 * FOCAL, 150);

    sheet.visible = false;
    assert.equal(track(scene, camera, surface).state, "ended");
    sheet.visible = true;
    const copy: THREE.Mesh = sheet.clone();
    scene.add(copy);
    assert.equal(track(scene, camera, surface).state, "ended");
    scene.remove(copy);
    assert.equal(track(scene, camera, surface).state, "visible");
    const index: THREE.BufferAttribute = sheet.geometry.index!;
    index.setX(0, index.getX(1));
    index.needsUpdate = true;
    assert.equal(track(scene, camera, surface).state, "ended");
  });

  test("states an unindexed surface's identity by its stored positions", (): void => {
    const wall: THREE.Mesh = mesh("wall", new THREE.PlaneGeometry(2, 2).toNonIndexed(), -4);
    const scene: THREE.Scene = new THREE.Scene().add(wall);
    const camera: THREE.PerspectiveCamera = lens();
    const { surface } = seed(scene, camera, 0.4, 0.5);
    wall.position.x = 0.1;
    assert.equal(track(scene, camera, surface).state, "visible");
    const position: THREE.BufferAttribute = wall.geometry.getAttribute("position") as THREE.BufferAttribute;
    position.setX(0, 3);
    position.needsUpdate = true;
    assert.equal(track(scene, camera, surface).state, "ended");
  });

  test("tells a turned, an off-picture and a passed point apart", (): void => {
    const wall: THREE.Mesh = mesh("wall", new THREE.PlaneGeometry(2, 2), -4);
    const scene: THREE.Scene = new THREE.Scene().add(wall);
    const camera: THREE.PerspectiveCamera = lens();
    const { surface } = seed(scene, camera, 0.5, 0.5);
    wall.rotation.y = Math.PI;
    assert.equal(track(scene, camera, surface).state, "occluded");
    (wall.material as THREE.Material).side = THREE.DoubleSide;
    assert.equal(track(scene, camera, surface).state, "visible");
    wall.rotation.y = 0;
    // A mirrored placement turns the front side with it.
    (wall.material as THREE.Material).side = THREE.FrontSide;
    wall.scale.x = -1;
    assert.equal(track(scene, camera, surface).state, "visible");
    wall.scale.x = 1;

    wall.position.x = 10;
    const beside: IAutoMovieTrackedPoint = track(scene, camera, surface);
    assert.equal(beside.state, "offscreen");
    at(beside, 200 + 2.5 * FOCAL, 150);
    wall.position.set(0, 0, 4);
    const behind: IAutoMovieTrackedPoint = track(scene, camera, surface);
    assert.equal(behind.state, "offscreen");
    assert.equal(place(behind).pixel, null);
    wall.position.set(0, 0, -200);
    assert.equal(track(scene, camera, surface).state, "offscreen");
  });

  test("leaves a point behind a cutout or a GPU displaced surface unresolved", (): void => {
    const wall: THREE.Mesh = mesh("wall", new THREE.PlaneGeometry(2, 2), -4);
    const scene: THREE.Scene = new THREE.Scene().add(wall);
    const camera: THREE.PerspectiveCamera = lens();
    const { surface } = seed(scene, camera, 0.5, 0.5);
    const { surface: side } = seed(scene, camera, 0.4, 0.5);
    function pair(): string[] {
      return trackSurfacePoints(scene, camera, WIDTH, HEIGHT, [surface, side]).map(
        ({ state }: IAutoMovieTrackedPoint): string => state,
      );
    }
    const card: THREE.Mesh = mesh(
      "card",
      new THREE.PlaneGeometry(0.2, 0.2),
      -2,
      new THREE.MeshStandardMaterial({ alphaTest: 0.5 }),
    );
    scene.add(card);
    assert.deepEqual(pair(), ["unresolved", "visible"]);
    card.material = new THREE.MeshStandardMaterial({ transparent: true });
    assert.deepEqual(pair(), ["visible", "visible"]);
    card.material = new THREE.MeshStandardMaterial({
      displacementMap: new THREE.DataTexture(new Uint8Array(4), 1, 1),
      displacementScale: 0.01,
    });
    assert.deepEqual(pair(), ["unresolved", "visible"]);
    // A solid behind the unknown surface still settles the answer.
    scene.add(mesh("plate", new THREE.PlaneGeometry(0.5, 0.5), -3));
    assert.deepEqual(pair(), ["occluded", "visible"]);
  });

  test("reads the scene once for all points, also behind surfaces that the page cannot read", (): void => {
    const wall: THREE.Mesh = mesh("wall", new THREE.PlaneGeometry(4, 4), -4);
    const scene: THREE.Scene = new THREE.Scene().add(wall);
    const camera: THREE.PerspectiveCamera = lens();
    const points: IAutoMovieDrawnSurfacePoint[] = Array.from({ length: 10 }, (_, i: number) =>
      seed(scene, camera, 0.32 + 0.04 * i, 0.5).surface,
    );
    let walks: number = 0;
    scene.traverseVisible = (callback): void => {
      ++walks;
      THREE.Object3D.prototype.traverseVisible.call(scene, callback);
    };
    function ask(asked: readonly IAutoMovieDrawnSurfacePoint[]): string[] {
      return trackSurfacePoints(scene, camera, WIDTH, HEIGHT, asked).map(({ state }) => state);
    }
    /** The states, and how often the scene was walked more than for one point. */
    function compare(): string[] {
      walks = 0;
      const alone: string[] = points.map((point) => ask([point])[0]!);
      const each: number = walks / points.length;
      walks = 0;
      assert.deepEqual(ask(points), alone);
      assert.equal(walks, each);
      return alone;
    }
    assert.deepEqual(compare(), points.map(() => "visible"));
    // At half the way it covers the picture from 0.45 to 0.65, and nothing beside.
    const card: THREE.Mesh = mesh(
      "card",
      new THREE.PlaneGeometry(0.2 * 2 * (WIDTH / FOCAL), 0.2),
      -2,
      new THREE.MeshStandardMaterial({
        displacementMap: new THREE.DataTexture(new Uint8Array(4), 1, 1),
        displacementScale: 0.001,
      }),
    );
    card.position.x = 0.05 * 2 * (WIDTH / FOCAL);
    scene.add(card);
    assert.deepEqual(
      compare(),
      points.map((_, i: number) => (i >= 4 && i <= 8 ? "unresolved" : "visible")),
    );
    // No box holds what a shader of its own draws, so it may stand before every point.
    card.material = new THREE.ShaderMaterial();
    assert.deepEqual(compare(), points.map(() => "unresolved"));
  });

  test("follows one copy of an instanced batch by its own address", (): void => {
    const runtime: IAutoMovieRenderPopulationObject =
      AutoMovieRenderPopulation.buildPopulation(createFormationShadowInputs(1, false));
    const scene: THREE.Scene = new THREE.Scene().add(runtime.object);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = 10;
    try {
      runtime.update(camera, 720, 0);
      const hit: IAutoMovieInspectionPickHit = seed(scene, camera, 0.5, 0.5);
      const still: IAutoMovieTrackedPoint = track(scene, camera, hit.surface);
      assert.equal(still.state, "visible");
      at(still, WIDTH / 2, HEIGHT / 2);
      camera.position.x = 1;
      const seen: IAutoMovieTrackedPoint.IPlaced = place(track(scene, camera, hit.surface));
      assert.ok(nclose(seen.point.x, hit.point.x, 1e-6));
      assert.ok(seen.pixel !== null && seen.pixel.x < WIDTH / 2);
      const { path } = hit.surface;
      assert.equal(
        track(scene, camera, { ...hit.surface, path: path.replace("slot/0", "slot/7") }).state,
        "ended",
      );
    } finally {
      runtime.dispose();
    }
  });
});
