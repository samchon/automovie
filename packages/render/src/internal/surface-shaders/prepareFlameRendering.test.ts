import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFilmView } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFlamesObject } from "../../scene/lighting/IAutoMovieRenderFlamesObject";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPrepareFlamesProps } from "../../scene/lighting/IAutoMovieRenderPrepareFlamesProps";
import { AutoMovieRenderFlame } from "../../index";
import { vertexColourMesh } from "../test/render/vertexColourMesh";
import { prepareFlameRendering } from "./prepareFlameRendering";

const candle: IAutoMovieFilmView.IFlame = {
  id: "glow", node: "lamp", visible: true,
  frame: { position: { x: 0, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  mesh: vertexColourMesh(),
  emission: { luminance: 1000, color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null } },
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
  test("mounts each cue on its prop at the emitter, unshadowed and drawn under the prop's parts", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> = flame(prop);
    assert.deepEqual(
      [mesh.name, mesh.position.toArray(), mesh.castShadow, mesh.receiveShadow, mesh.renderOrder],
      ["flame:lamp/glow", [0, 0.2, 0], false, false, -1],
    );
    // An unbound cue glows at its own emission.
    assert.deepEqual(mesh.material.color.toArray(), [1000, 500, 250]);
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

  test("releases earlier mounts if a later placement is missing", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    assert.throws(() => prepareFlameRendering(props([candle, { ...candle, node: "lost" }], prop)), /no mounted prop/);
    assert.equal(prop.object.children.length, 0);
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
