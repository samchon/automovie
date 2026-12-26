import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmView } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFlamesObject } from "../../scene/lighting/IAutoMovieRenderFlamesObject";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPrepareFlamesProps } from "../../scene/lighting/IAutoMovieRenderPrepareFlamesProps";
import { AutoMovieRenderFlame } from "../../index";
import { vertexColourMesh } from "../test/render/vertexColourMesh";
import { readDepthOffset } from "../render-order/readDepthOffset";
import { prepareFlameRendering } from "./prepareFlameRendering";

const candle: IAutoMovieFilmView.IFlame = {
  id: "glow", node: "lamp", visible: true,
  frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  mesh: vertexColourMesh(),
  emission: { luminance: 1000, color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null } },
  translucent: true,
};

function mounted(): IAutoMovieRenderModelObject {
  return { object: new THREE.Group(), bones: new Map(), parts: new Map() };
}

function props(flames: IAutoMovieFilmView.IFlame[], prop: IAutoMovieRenderModelObject): IAutoMovieRenderPrepareFlamesProps {
  return {
    view: { shotId: "test", flames },
    resolveNode: (id: string) => id === "lamp" ? prop : undefined,
  };
}

function flame(prop: IAutoMovieRenderModelObject): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
  const [mesh] = prop.object.children;
  assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshBasicMaterial);
  return mesh;
}

describe("prepareFlameRendering", (): void => {
  test("mounts each cue on its prop at the emitter, unshadowed and in no fixed order", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> = flame(prop);
    assert.deepEqual(
      [mesh.name, mesh.position.toArray(), mesh.castShadow, mesh.receiveShadow, mesh.renderOrder],
      ["flame:lamp/glow", [0, 0.2, 0], false, false, 0],
    );
    // An unbound cue glows at its own emission.
    assert.deepEqual(mesh.material.color.toArray(), [1000, 500, 250]);
  });

  test("draws the flame before the glass that holds it, seen from every side", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const glass: THREE.Mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1.5, 3),
      new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.15 }),
    );
    const beside: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.1),
      glass.material,
    );
    beside.position.x = 4;
    prop.object.add(glass, beside);
    prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Object3D | undefined = prop.object.getObjectByName("flame:lamp/glow");
    assert.ok(mesh instanceof THREE.Mesh);
    const centre = (object: THREE.Mesh): THREE.Vector3 =>
      object.geometry.boundingSphere!.center.clone().applyMatrix4(object.matrixWorld);
    for (const direction of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
      const view: THREE.Vector3 = new THREE.Vector3(...direction);
      const far = (object: THREE.Mesh): number => view.dot(centre(object)) + readDepthOffset(object);
      assert.ok(far(mesh) > far(glass));
    }
    // The part beside the flame does not hold it, so it adds nothing.
    assert.ok(readDepthOffset(mesh) < 1);
  });

  test("uses resolved visibility, mesh and emission without replacing buffers", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const flames: IAutoMovieRenderFlamesObject = AutoMovieRenderFlame.prepare(props([candle], prop));
    const mesh = flame(prop);
    const position = mesh.geometry.getAttribute("position");
    flames.apply({ shotId: "test", flames: [{ ...candle, visible: false }] });
    assert.equal(mesh.visible, false);
    const next: IAutoMovieFilmView.IFlame = {
      ...candle, emission: { ...candle.emission, luminance: 20 }, mesh: vertexColourMesh(),
    };
    next.mesh.positions[0] = 0.5;
    flames.apply({ shotId: "test", flames: [next] });
    assert.equal(mesh.visible, true);
    assert.equal(mesh.geometry.getAttribute("position"), position);
    assert.equal(position.getX(0), 0.5);
    assert.deepEqual(mesh.material.color.toArray(), [20, 10, 5]);
    assert.throws(() => flames.apply({ shotId: "other", flames: [next] }), /shot/);
    flames.dispose();
  });

  test("lets burning gas shine over what lies behind it, and a glowing bed hide it", (): void => {
    const drawn = (translucent: boolean): unknown[] => {
      const prop: IAutoMovieRenderModelObject = mounted();
      prepareFlameRendering(props([{ ...candle, translucent }], prop));
      const { transparent, depthWrite, blending } = flame(prop).material;
      return [transparent, depthWrite, blending];
    };
    assert.deepEqual(drawn(true), [true, false, THREE.AdditiveBlending]);
    assert.deepEqual(drawn(false), [false, true, THREE.NormalBlending]);
  });

  test("lists a flame without its prop and burns the others", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const { missing } = prepareFlameRendering(props([{ ...candle, node: "lost" }, candle], prop));
    assert.deepEqual(missing, ["flame:lost/glow"]);
    assert.equal(flame(prop).visible, true);
  });

  test("follows flames that appear, go out or change their mesh within the shot", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const flames: IAutoMovieRenderFlamesObject = prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Mesh = flame(prop);
    const { positions, normals, indices } = candle.mesh;
    const double: IAutoMovieFilmView.IFlame = { ...candle, mesh: { ...candle.mesh,
      positions: [...positions, ...positions], normals: [...normals!, ...normals!], indices: indices && [...indices] } };
    flames.apply({ shotId: "test", flames: [{ ...candle, id: "second" }, double] });
    assert.deepEqual(prop.object.children.map(({ name, visible }) => [name, visible]),
      [["flame:lamp/glow", true], ["flame:lamp/second", true]]);
    assert.equal(mesh.geometry.getAttribute("position").count, 2 * positions.length / 3);
    flames.apply({ shotId: "test", flames: [{ ...candle, id: "second" }] });
    assert.deepEqual(prop.object.children.map(({ visible }): boolean => visible), [false, true]);
    flames.dispose();
  });

  test("reads no triangles of a flame that is out and writes those of a still one once", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    let reads: number = 0;
    const lit = (visible: boolean): IAutoMovieFilmView.IFlame => ({
      ...candle, visible,
      get mesh(): IAutoMovieFilmView.IFlame["mesh"] {
        ++reads;
        return candle.mesh;
      },
    });
    const flames: IAutoMovieRenderFlamesObject = prepareFlameRendering(props([lit(false)], prop));
    assert.deepEqual([reads, prop.object.children.length, flames.missing], [0, 0, []]);
    flames.apply({ shotId: "test", flames: [lit(true)] });
    const position = flame(prop).geometry.getAttribute("position");
    assert.ok(position instanceof THREE.BufferAttribute);
    const written: number = position.version;
    flames.apply({ shotId: "test", flames: [lit(true)] });
    assert.equal(position.version, written);
    reads = 0;
    flames.apply({ shotId: "test", flames: [lit(false)] });
    assert.deepEqual([reads, flame(prop).visible], [0, false]);
    flames.dispose();
  });

  test("unmounts and retires every flame once on dispose", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const flames: IAutoMovieRenderFlamesObject = prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> = flame(prop);
    let retired: number = 0;
    mesh.geometry.addEventListener("dispose", (): void => {
      ++retired;
    });
    flames.dispose();
    flames.dispose();
    assert.deepEqual([prop.object.children.length, retired], [0, 1]);
  });
});
