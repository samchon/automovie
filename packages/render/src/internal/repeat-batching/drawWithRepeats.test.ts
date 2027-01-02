import assert from "node:assert/strict";
import * as THREE from "three";
import { WebGLAttributes } from "three/src/renderers/webgl/WebGLAttributes.js";
import { describe, test } from "vitest";

import { readShadowExtents } from "../environment-lighting/readShadowExtents";
import { drawBeautyScene } from "../film-compositing/drawBeautyScene";
import { buildScene } from "../scene-assembly/buildScene";
import { prepareSceneModel } from "../scene-assembly/prepareSceneModel";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { createModel } from "../test/engine/createModel";
import { renderFixtureNode } from "../test/engine/renderFixtureNode";
import { REPEAT_POOLS } from "./REPEAT_POOLS";
import { disposeRepeatPool } from "./disposeRepeatPool";

/** What three.js would list for a camera on layer 0, seen from inside a beauty draw. */
describe("repeated meshes of a beauty picture", (): void => {
  type Listed = readonly THREE.Mesh[];

  function draw(scene: THREE.Scene, renderer: object = {}): Listed {
    let listed: Listed = [];
    drawBeautyScene(
      Object.assign(renderer, {
        render: (): void => {
          const meshes: THREE.Mesh[] = [];
          scene.traverseVisible((object): void => {
            if (object instanceof THREE.Mesh && object.layers.mask !== 0) meshes.push(object);
          });
          listed = meshes;
        },
      }),
      scene,
      new THREE.PerspectiveCamera(),
    );
    return listed;
  }

  /** A frame that carries a row of posts, one metre apart. */
  function row(count: number): { scene: THREE.Scene; frame: THREE.Group; posts: THREE.Mesh[] } {
    const geometry = new THREE.BoxGeometry(0.1, 1, 0.1);
    const material = new THREE.MeshStandardMaterial();
    const frame = new THREE.Group();
    const posts = Array.from({ length: count }, (_, at): THREE.Mesh => {
      const post = new THREE.Mesh(geometry, material);
      post.position.x = at;
      return post;
    });
    const scene = new THREE.Scene();
    scene.add(frame.add(...posts));
    return { scene, frame, posts };
  }

  /** The places of an instanced mesh in the world, a row of numbers for each. */
  function places(mesh: THREE.Mesh | undefined): number[][] {
    assert.ok(mesh instanceof THREE.InstancedMesh);
    return Array.from({ length: mesh.count }, (_, at): number[] => {
      const place = new THREE.Matrix4();
      mesh.getMatrixAt(at, place);
      return place.premultiply(mesh.matrixWorld).toArray();
    });
  }

  test("are drawn by one call however many they are, where their frames stand now", (): void => {
    for (const count of [6, 12]) {
      const { scene, frame, posts } = row(count);
      const renderer = {};
      draw(scene, renderer);
      // A quarter turn about the vertical takes the x axis of the frame to -z.
      frame.rotation.y = Math.PI / 2;
      frame.position.y = 2;
      posts[1]!.visible = false;
      const listed = draw(scene, renderer);
      assert.equal(listed.length, 1);
      const stood = places(listed[0]).map((place) => place.slice(12, 15));
      const expected = posts.flatMap((_, at) => (at === 1 ? [] : [[0, 2, -at]]));
      assert.equal(stood.length, expected.length);
      for (const [at, place] of expected.entries())
        for (const [axis, value] of place.entries())
          assert.ok(Math.abs(stood[at]![axis]! - value) <= 1e-6, `${at} ${axis}`);
      // Everything stands as before, so masks, picks and guide passes read the parts.
      assert.deepEqual(scene.children, [frame]);
      assert.ok(posts.every(({ layers }) => layers.mask === 1));
      assert.equal(scene.matrixWorldAutoUpdate, true);
      disposeRepeatPool(renderer as THREE.WebGLRenderer);
    }
  });

  test("draw a row of separate static scene nodes together and leave each node available for picking", () => {
    const { scene, posts } = row(6);
    const nodes = posts.map((post) => new THREE.Group().add(post));
    scene.add(...nodes);
    const listed = draw(scene);
    assert.equal(listed.length, 1);
    assert.deepEqual(places(listed[0]).map((place) => place[12]), [0, 1, 2, 3, 4, 5]);
    for (const [i, node] of nodes.entries()) assert.equal(node.children[0], posts[i]);
  });

  test("upload only the placed copies of one prepared part, even after a failed draw", (): void => {
    const model = prepareSceneModel(createModel(null));
    const nodes = Array.from({ length: 8 }, (_, i) => {
      const node = renderFixtureNode(`post-${i}`, model.id);
      node.transform = { ...node.transform, translation: { x: i, y: 0, z: 0 } };
      return node;
    });
    const copies = nodes.map(() => model.instantiate());
    let next: number = 0;
    const { scene, lightPatterns } = buildScene(
      { id: "row", name: null, nodes, cameras: [], lights: [] },
      () => copies[next++]!.model,
    );
    const renderer = {};
    try {
      const full = draw(scene, renderer);
      assert.equal(full.length, 1);
      const batch = full[0];
      assert.ok(batch instanceof THREE.InstancedMesh);
      assert.deepEqual(places(batch).map((place) => place[12]), [0, 1, 2, 3, 4, 5, 6, 7]);
      const matrices = batch.instanceMatrix;
      matrices.onUploadCallback();
      // Skip alternate nodes, including the first. The four survivors
      // occupy the first four slots, each a matrix of sixteen floats.
      for (const [i, copy] of copies.entries()) copy.model.object.visible = i % 2 === 1;
      assert.throws(() => drawBeautyScene(
        Object.assign(renderer, { render: (): void => { throw new Error("lost"); } }),
        scene, new THREE.PerspectiveCamera(),
      ), /lost/);
      assert.deepEqual(matrices.updateRanges, [{ start: 0, count: 64 }]);
      const small = draw(scene, renderer);
      assert.equal(small.length, 1);
      assert.equal(small[0], batch);
      assert.deepEqual(places(batch).map((place) => place[12]), [1, 3, 5, 7]);
      assert.deepEqual(matrices.updateRanges, [{ start: 0, count: 64 }]);
      for (const [i, copy] of copies.entries()) {
        const group = copy.model.object.parent!;
        assert.equal(SCENE_NODE_IDS.get(group), nodes[i]!.id);
        assert.equal(group.parent, scene);
        copy.model.object.visible = true;
        group.position.x += 10;
      }
      const again = draw(scene, renderer);
      assert.equal(again.length, 1);
      assert.equal(again[0], batch);
      assert.deepEqual(places(batch).map((place) => place[12]), [10, 11, 12, 13, 14, 15, 16, 17]);
      // No pending short range may restrict the full upload.
      assert.deepEqual(matrices.updateRanges, []);
    } finally {
      disposeRepeatPool(renderer as THREE.WebGLRenderer);
      lightPatterns?.dispose();
      for (const copy of copies) copy.dispose();
      model.dispose();
    }
  });

  test("keep their own draw where an instance would not give their picture", (): void => {
    const changes: readonly ((mesh: THREE.Mesh) => void)[] = [
      (mesh): void => { (mesh.material as THREE.Material).transparent = true; },
      (mesh): void => { mesh.renderOrder = 1; },
      (mesh): void => { mesh.onBeforeRender = (): void => {}; },
      (mesh): void => { mesh.customDepthMaterial = new THREE.MeshDepthMaterial(); },
      (mesh): void => { mesh.geometry.morphAttributes.position = [mesh.geometry.getAttribute("position")]; },
      (mesh): void => { mesh.receiveShadow = mesh.position.x > 2; },
      // A turned part under an uneven scale is sheared.
      (mesh): void => { mesh.rotation.z = 0.5; mesh.parent!.scale.y = 2; },
    ];
    for (const [at, change] of changes.entries()) {
      const { scene, posts } = row(6);
      posts.forEach(change);
      assert.deepEqual(draw(scene), posts, `${at}`);
    }
    const { scene, posts } = row(3);
    assert.deepEqual(draw(scene), posts);
  });

  test("stand apart where they are mirrored, with the same places", (): void => {
    const { scene, posts } = row(9);
    for (const post of posts.slice(0, 4)) post.scale.x = -1;
    const listed = draw(scene);
    assert.deepEqual(
      listed.map((mesh) => mesh.matrixWorld.determinant()),
      [1, -1],
    );
    // Nine posts at whole metres, whose numbers binary32 holds exactly. A zero may change its sign.
    for (const [mesh, stood] of [[listed[0], posts.slice(4)], [listed[1], posts.slice(0, 4)]] as const)
      for (const [at, place] of places(mesh).entries())
        assert.ok(place.every((value, element) => value === stood[at]!.matrixWorld.elements[element]), `${at}`);
  });

  test("leave the bounds of the sun's shadow as they are", (): void => {
    const { scene, posts } = row(5);
    for (const post of posts) post.castShadow = true;
    scene.updateMatrixWorld();
    const alone = readShadowExtents(scene);
    let during: ReturnType<typeof readShadowExtents> | undefined;
    drawBeautyScene(
      { render: (): void => { during = readShadowExtents(scene); } },
      scene,
      new THREE.PerspectiveCamera(),
    );
    assert.deepEqual(during, alone);
  });

  test("use one mesh again until a larger group or a release, and come back after a failure", (): void => {
    const renderer = {};
    const released: THREE.Mesh[] = [];
    function drawn(count: number): THREE.InstancedMesh {
      const mesh = draw(row(count).scene, renderer)[0] as THREE.InstancedMesh;
      mesh.addEventListener("dispose", (): void => { released.push(mesh); });
      assert.equal(mesh.count, count);
      return mesh;
    }
    const first = drawn(6);
    assert.equal(drawn(4), first);
    assert.equal(released.length, 0);
    const larger = drawn(7);
    assert.notEqual(larger, first);
    assert.ok(released.includes(first));

    const { scene, frame, posts } = row(5);
    assert.throws(
      (): void => drawBeautyScene(
        Object.assign(renderer, { render: (): void => { throw new Error("lost"); } }),
        scene,
        new THREE.PerspectiveCamera(),
      ),
      /lost/,
    );
    assert.deepEqual(scene.children, [frame]);
    assert.ok(posts.every(({ layers }) => layers.mask === 1));
    disposeRepeatPool(renderer as THREE.WebGLRenderer);
    assert.ok(released.includes(larger));
  });

  test("elides matrix writes and GPU uploads on unchanged frames and uploads only a single edited slot", (): void => {
    const { scene, posts } = row(8);
    // Use non-exact binary32 coordinates to prove Math.fround comparison avoids false dirtying.
    for (const [i, post] of posts.entries()) {
      post.position.set(i + 0.1, 0.3, -0.2);
      post.rotation.y = 0.25;
    }
    const renderer = {};
    const first = draw(scene, renderer);
    assert.equal(first.length, 1);
    const batch = first[0];
    assert.ok(batch instanceof THREE.InstancedMesh);
    const matrices: THREE.InstancedBufferAttribute = batch.instanceMatrix;
    const host: THREE.TypedArray = matrices.array;
    assert.ok(host instanceof Float32Array);

    const received: Float32Array = new Float32Array(host.length);
    const uploads: [number, number][] = [];
    const attributes: WebGLAttributes = new WebGLAttributes({
      createBuffer: () => ({}),
      bindBuffer: () => {},
      deleteBuffer: () => {},
      bufferData(_type: number, data: Float32Array): void {
        received.set(data);
        uploads.push([0, data.byteLength]);
      },
      bufferSubData(
        _type: number,
        byteOffset: number,
        data: Float32Array,
        start = 0,
        count = data.length,
      ): void {
        received.set(
          data.subarray(start, start + count),
          byteOffset / data.BYTES_PER_ELEMENT,
        );
        uploads.push([byteOffset, count * data.BYTES_PER_ELEMENT]);
      },
    } as unknown as WebGL2RenderingContext);

    try {
      // Initial upload consumes the full buffer (8 * 64 = 512 bytes).
      attributes.update(matrices, 0);
      assert.deepEqual(uploads, [[0, 512]]);
      assert.deepEqual(received, host);
      assert.deepEqual(matrices.updateRanges, []);

      const drawCounted = (): number[] => {
        const writes: number[] = [];
        matrices.array = new Proxy(host, {
          get: (array, key) => Reflect.get(array, key, array),
          set(array, key, value): boolean {
            if (typeof key === "string" && /^\d+$/u.test(key))
              writes.push(Number(key));
            return Reflect.set(array, key, value);
          },
        });
        try {
          draw(scene, renderer);
        } finally {
          matrices.array = host;
        }
        return writes;
      };

      // Repeat draw with unchanged matrices writes zero floats and triggers zero GPU uploads.
      const versionBefore: number = matrices.version;
      assert.deepEqual(drawCounted(), []);
      attributes.update(matrices, 0);
      assert.equal(matrices.version, versionBefore);
      assert.deepEqual(matrices.updateRanges, []);
      assert.deepEqual(uploads, [[0, 512]]);

      // Positive control: editing slot 3 alone writes exactly 16 floats and uploads 64 bytes at offset 192.
      posts[3]!.position.y = 4.5;
      assert.deepEqual(
        drawCounted(),
        Array.from({ length: 16 }, (_, i): number => 3 * 16 + i),
      );
      assert.equal(matrices.version, versionBefore + 1);
      assert.deepEqual(matrices.updateRanges, [{ start: 48, count: 16 }]);
      attributes.update(matrices, 0);
      assert.deepEqual(uploads, [[0, 512], [192, 64]]);
      assert.deepEqual(received, host);

      // Second unchanged draw after single-slot edit writes zero floats again.
      assert.deepEqual(drawCounted(), []);
      attributes.update(matrices, 0);
      assert.equal(matrices.version, versionBefore + 1);
      assert.deepEqual(uploads, [[0, 512], [192, 64]]);

      // Two non-adjacent edits while an upload is deferred emit two minimal 16-float ranges.
      posts[1]!.position.z = 2.0;
      assert.throws(
        (): void =>
          drawBeautyScene(
            Object.assign(renderer, {
              render: (): void => {
                throw new Error("deferred");
              },
            }),
            scene,
            new THREE.PerspectiveCamera(),
          ),
        /deferred/,
      );
      posts[6]!.position.x = 12.0;
      draw(scene, renderer);
      assert.deepEqual(matrices.updateRanges, [
        { start: 16, count: 16 },
        { start: 96, count: 16 },
      ]);
      attributes.update(matrices, 0);
      assert.deepEqual(uploads, [[0, 512], [192, 64], [64, 64], [384, 64]]);
      assert.deepEqual(received, host);
    } finally {
      attributes.remove(matrices);
      disposeRepeatPool(renderer as THREE.WebGLRenderer);
    }
  });

  test("keeps the pooled batch bounding sphere across unchanged frames and clears it when a mesh moves", (): void => {
    const { scene, posts } = row(6);
    const renderer = {};
    try {
      const first = draw(scene, renderer);
      const batch = first[0] as THREE.InstancedMesh;
      batch.computeBoundingSphere();
      const kept: THREE.Sphere | null = batch.boundingSphere;
      assert.ok(kept !== null);
      let seenSphere: THREE.Sphere | null = null;
      drawBeautyScene(
        Object.assign(renderer, {
          render: (): void => {
            seenSphere = batch.boundingSphere;
          },
        }),
        scene,
        new THREE.PerspectiveCamera(),
      );
      assert.strictEqual(seenSphere, kept);
      // Positive control: moving one mesh invalidates the sphere so culling updates.
      posts[2]!.position.y = 5;
      drawBeautyScene(
        Object.assign(renderer, {
          render: (): void => {
            seenSphere = batch.boundingSphere;
          },
        }),
        scene,
        new THREE.PerspectiveCamera(),
      );
      assert.equal(seenSphere, null);
    } finally {
      disposeRepeatPool(renderer as THREE.WebGLRenderer);
    }
  });

  test.each([16, 32])("limits pending slot visits across a shrinking group of %i", (count) => {
    const { scene, posts } = row(count);
    const renderer = {} as THREE.WebGLRenderer;
    try {
      const [batch] = draw(scene, renderer);
      assert.ok(batch instanceof THREE.InstancedMesh);
      const matrices = batch.instanceMatrix;
      matrices.onUploadCallback();
      const state = REPEAT_POOLS.get(renderer)!.states[0]!;
      const flags = state.dirty;
      let reads = 0;
      let cleared = 0;
      const observed = new Proxy(flags, {
        get(array, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          if (key === "fill")
            return (value: number, start = 0, end = array.length) => {
              cleared += end - start;
              return array.fill(value, start, end);
            };
          return Reflect.get(array, key, array);
        },
      });
      Object.defineProperty(state, "dirty", { value: observed });
      const high = count - 1;
      posts[high]!.position.y = 7;
      draw(scene, renderer);
      assert.ok(reads <= 1);
      assert.deepEqual(matrices.updateRanges, [{ start: high * 16, count: 16 }]);
      posts[high]!.visible = false;
      posts[high - 2]!.position.y = 3;
      reads = 0;
      draw(scene, renderer);
      assert.equal(batch.count, count - 1);
      assert.ok(reads <= 3);
      assert.deepEqual(matrices.updateRanges, [
        { start: (high - 2) * 16, count: 16 },
        { start: high * 16, count: 16 },
      ]);
      posts[high]!.visible = true;
      posts[high - 1]!.position.y = 5;
      draw(scene, renderer);
      assert.deepEqual(matrices.updateRanges, [{ start: (high - 2) * 16, count: 48 }]);
      assert.deepEqual(places(batch).slice(-3).map((matrix) => matrix[13]), [3, 5, 7]);
      matrices.onUploadCallback();
      assert.ok(cleared <= 3);
      posts[0]!.position.y = 1;
      draw(scene, renderer);
      assert.deepEqual(matrices.updateRanges, [{ start: 0, count: 16 }]);
      matrices.onUploadCallback();
      assert.ok(cleared <= 4);
      for (const post of posts) post.position.z = 2;
      reads = 0;
      draw(scene, renderer);
      assert.ok(reads > 3);
      assert.deepEqual(matrices.updateRanges, []);
      assert.ok(places(batch).every((matrix) => matrix[14] === 2));
    } finally {
      disposeRepeatPool(renderer);
    }
  });

  test("bounds pending uploads by changed slots and keeps a pending full rewrite whole", (): void => {
    const { scene, posts } = row(8);
    const renderer = {};
    const first = draw(scene, renderer);
    const batch = first[0];
    assert.ok(batch instanceof THREE.InstancedMesh);
    const matrices: THREE.InstancedBufferAttribute = batch.instanceMatrix;
    try {
      // Simulate the first GPU upload through the attribute's upload callback.
      matrices.onUploadCallback();
      // Withhold the next upload while repeatedly changing two distinct slots.
      posts[1]!.position.y = 2;
      draw(scene, renderer);
      posts[5]!.position.y = 3;
      draw(scene, renderer);
      posts[1]!.position.y = 4;
      draw(scene, renderer);
      assert.deepEqual(matrices.updateRanges, [
        { start: 16, count: 16 },
        { start: 80, count: 16 },
      ]);
      // A pending full rewrite stays the whole buffer after a later partial edit.
      for (const post of posts) post.position.x += 1;
      draw(scene, renderer);
      assert.deepEqual(matrices.updateRanges, []);
      posts[3]!.position.y = 9;
      draw(scene, renderer);
      assert.deepEqual(matrices.updateRanges, []);
    } finally {
      disposeRepeatPool(renderer as THREE.WebGLRenderer);
    }
  });
});
