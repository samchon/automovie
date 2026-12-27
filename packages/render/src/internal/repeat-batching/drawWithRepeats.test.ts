import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readShadowExtents } from "../environment-lighting/readShadowExtents";
import { drawBeautyScene } from "../film-compositing/drawBeautyScene";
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
});
