import { AutoMovieCoreFlame } from "@automovie/core";
import { AutoMovieGeometryTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import type { IAutoMovieFlameCue, IAutoMovieModel, IAutoMovieSceneNode, IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFlamesObject } from "../../scene/lighting/IAutoMovieRenderFlamesObject";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPrepareFlamesProps } from "../../scene/lighting/IAutoMovieRenderPrepareFlamesProps";
import { AutoMovieRenderFlame } from "../../index";
import { vertexColourMesh } from "../test/render/vertexColourMesh";
import { vertexColourModel } from "../test/render/vertexColourModel";
import { prepareFlameRendering } from "./prepareFlameRendering";

const identity: IAutoMovieTransform = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

const lantern: IAutoMovieModel = {
  id: "lantern",
  name: null,
  origin: "generated",
  parts: [],
  skeleton: null,
  body: null,
  materials: [],
  asset: null,
  affordances: [{ id: "wick", kind: "socket", frame: { ...identity, translation: { x: 0, y: 0.2, z: 0 } }, extent: null }],
};

const node: IAutoMovieSceneNode = { id: "lamp", model: "lantern", transform: identity, motion: null, pose: null };

const candle: IAutoMovieFlameCue = {
  id: "glow",
  node: "lamp",
  emitter: "wick",
  seed: 7,
  size: { kind: "small", height: 0.03, radius: 0.005 },
  on: { start: 1, end: 2 },
  emission: { luminance: 1000, color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null } },
};

function mounted(): IAutoMovieRenderModelObject {
  return { object: new THREE.Group(), bones: new Map(), parts: new Map() };
}

function props(cues: IAutoMovieFlameCue[], prop: IAutoMovieRenderModelObject, extra?: Partial<IAutoMovieRenderPrepareFlamesProps>): IAutoMovieRenderPrepareFlamesProps {
  return {
    shot: { flames: cues, duration: 4 },
    scene: { nodes: [node], lights: [] },
    models: [lantern],
    resolveNode: (id: string): IAutoMovieRenderModelObject | undefined => (id === "lamp" ? prop : undefined),
    ...extra,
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

  test("shows a flame only inside its on interval and rewrites its shape in place at the exact time", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    const flames: IAutoMovieRenderFlamesObject = prepareFlameRendering(props([candle], prop));
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> = flame(prop);
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute("position");
    flames.apply(0.5);
    assert.equal(mesh.visible, false);
    flames.apply(2);
    assert.equal(mesh.visible, false);
    flames.apply(1.5);
    assert.equal(mesh.visible, true);
    assert.equal(mesh.geometry.getAttribute("position"), position);
    assert.deepEqual(
      Array.from(position.array),
      Array.from(new Float32Array(AutoMovieCoreFlame.sampleAutoMovieFlame(candle, 1.5).mesh.positions)),
    );
  });

  test("takes a bound flame's colour from its light and its luminance as the on intensity over the mean area", (): void => {
    const bound: IAutoMovieFlameCue = { ...candle, emission: undefined, light: "flicker" };
    const prop: IAutoMovieRenderModelObject = mounted();
    prepareFlameRendering(
      props([bound], prop, {
        shot: {
          flames: [bound],
          duration: 4,
          lightMotions: [
            {
              id: "flicker",
              name: null,
              duration: 4,
              loop: "none",
              tracks: [{ channel: { kind: "pointer", pointer: "/lights/a~1b~0c/intensity", valueType: "scalar" }, times: [0], values: [1], interpolation: "step" }],
            },
          ],
        },
        scene: {
          nodes: [node],
          lights: [{ id: "a/b~c", type: "point", range: 3, intensity: 20, transform: identity, color: { r: 1, g: 0.75, b: 0.5, a: null, hex: null } }],
        },
      }),
    );
    const luminance: number = 20 / AutoMovieCoreFlame.compileAutoMovieFlameFlicker(bound, 4).mean;
    assert.deepEqual(flame(prop).material.color.toArray(), [luminance, 0.75 * luminance, 0.5 * luminance]);
  });

  test("scales an ember's glow by its sampled area over the bare disc's", (): void => {
    const ember: IAutoMovieFlameCue = { ...candle, size: { kind: "ember", radius: 0.01 }, on: undefined };
    const prop: IAutoMovieRenderModelObject = mounted();
    prepareFlameRendering(props([ember], prop)).apply(0.25);
    const scale: number = (1000 * AutoMovieCoreFlame.sampleAutoMovieFlame(ember, 0.25).area) / (Math.PI * 0.01 * 0.01);
    assert.deepEqual(flame(prop).material.color.toArray(), [scale, 0.5 * scale, 0.25 * scale]);
  });

  test("releases what it mounted when a later cue cannot be resolved", (): void => {
    const prop: IAutoMovieRenderModelObject = mounted();
    assert.throws((): unknown => prepareFlameRendering(props([candle, { ...candle, id: "lost", emitter: "none" }], prop)), /"flame:lamp\/lost" has no mounted prop or emitter/u);
    assert.equal(prop.object.children.length, 0);
    assert.throws(
      (): unknown => prepareFlameRendering(props([{ ...candle, emission: undefined, light: "absent" }], prop)),
      /names light binding "absent", which drives no staged light/u,
    );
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

describe("shape preparation", (): void => {
  /**
   * The mounted flame shares its fixed shape preparation across visible samples.
   *
   * Scenarios:
   *
   * 1. Three nonsequential reads use one authored radius read each, including
   *    when the radius is inherited. The excluded end time leaves its buffers
   *    untouched.
   * 2. A changed radius and seed reach the same mounted buffers. Returning to the
   *    mounted shape keeps exact seek results and disposal remains idempotent.
   *
   */
  test("shares a mounted flame's fixed shape preparation across visible samples", (): void => {
    let radius: number = 0.03125;
    let radiusReads: number = 0;
    const height: number = 0.125;
    class AuthoredSize implements IAutoMovieFlameCue.ISizeSmall {
      public readonly kind = "small" as const;
      public readonly height: number = height;

      public get radius(): number {
        ++radiusReads;
        return radius;
      }
    }
    const cue: IAutoMovieFlameCue = {
      id: "lamp",
      seed: 7,
      node: "prop",
      emitter: "wick",
      size: new AuthoredSize(),
      on: { start: 0.5, end: 1.5 },
      emission: {
        luminance: 2,
        color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null },
      },
    };
    const model: IAutoMovieModel = vertexColourModel([vertexColourMesh()]);
    model.affordances = [
      {
        id: "wick",
        kind: "socket",
        frame: AutoMovieGeometryTransform.identity(),
        extent: null,
      },
    ];
    const target: IAutoMovieRenderModelObject = {
      object: new THREE.Group(),
      bones: new Map(),
      parts: new Map(),
    };
    const mounted: ReturnType<typeof AutoMovieRenderFlame.prepare> =
      AutoMovieRenderFlame.prepare({
        shot: { duration: 2, flames: [cue] },
        scene: {
          lights: [],
          nodes: [
            {
              id: "prop",
              model: model.id,
              transform: AutoMovieGeometryTransform.identity(),
              motion: null,
              pose: null,
            },
          ],
        },
        models: [model],
        resolveNode: () => target,
      });

    try {
      const child: THREE.Object3D | undefined = target.object.children[0];
      if (!(child instanceof THREE.Mesh)) throw new Error("Flame mesh is missing");
      const mesh: THREE.Mesh = child;
      const position = mesh.geometry.getAttribute("position");
      const normal = mesh.geometry.getAttribute("normal");
      if (
        !(position instanceof THREE.BufferAttribute) ||
        !(normal instanceof THREE.BufferAttribute)
      )
        throw new Error("Flame attributes are missing");
      const index: THREE.BufferAttribute | null = mesh.geometry.index;
      function matches(values: ArrayLike<number>, expected: number[]): boolean {
        return (
          values.length === expected.length &&
          expected.every((value: number, index: number): boolean =>
            nclose(values[index]!, Math.fround(value), 0),
          )
        );
      }
      function checkPose(time: number): void {
        mounted.apply(time);
        const exact: AutoMovieCoreFlame.ISampleAutoMovieFlameResult =
          AutoMovieCoreFlame.sampleAutoMovieFlame(
            {
              id: cue.id,
              seed: cue.seed,
              size: { kind: "small", height, radius },
            },
            time,
          );
        assert.ok(mesh.visible &&
            matches(position.array, exact.mesh.positions) &&
            matches(normal.array, exact.mesh.normals ?? []),
        );
      }
      radiusReads = 0;
      for (const time of [0.75, 1.25, 0.75]) checkPose(time);
      const positionVersion: number = position.version;
      mounted.apply(1.5);
      assert.ok(radiusReads === 3 &&
          !mesh.visible &&
          position.version === positionVersion,
      );

      radius *= 2;
      checkPose(0.75);
      cue.seed = 19;
      checkPose(1.25);
      radius = 0.03125;
      cue.seed = 7;
      checkPose(0.75);
      assert.ok(mesh.geometry.getAttribute("position") === position &&
          mesh.geometry.getAttribute("normal") === normal &&
          mesh.geometry.index === index,
      );
      let disposals: number = 0;
      mesh.geometry.addEventListener("dispose", () => ++disposals);
      mounted.dispose();
      mounted.dispose();
      assert.ok(mesh.parent === null && disposals === 1,
      );
    } finally {
      mounted.dispose();
    }
  });
});
