import type { IAutoMovieRenderStyleCartoon } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderStyle } from "../../scene/material/AutoMovieRenderStyle";
import { drawBeautyScene } from "../film-compositing/drawBeautyScene";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { addDrawBinding } from "../skeletal-pose/addDrawBinding";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { disposeCartoonStage } from "./disposeCartoonStage";

/**
 * What a scene is during and after a cartoon draw. The picture itself needs a
 * GPU.
 */
describe("drawCartoonScene", (): void => {
  const STYLE: IAutoMovieRenderStyleCartoon = {
    type: "cartoon",
    steps: 2,
    shadow: { r: 0.8, g: 0.7, b: 0.75, a: null, hex: null },
    line: { width: 0.002, stroke: 0.002, color: { r: 0, g: 0, b: 0, a: null, hex: null } },
  };

  interface IDraw {
    worn: Map<THREE.Mesh, THREE.Material>;
    listed: THREE.Mesh[];
  }

  /** A tree beside a car whose window is clear, each made of two meshes. */
  function harness() {
    const body: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(2, 1, 1),
      new THREE.MeshPhysicalMaterial({ color: 0xaa2222 }),
    );
    const glass: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.5, 1),
      new THREE.MeshPhysicalMaterial({ transmission: 1 }),
    );
    const crown: THREE.Mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1),
      new THREE.MeshStandardMaterial({ color: 0x227722 }),
    );
    const twigs: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial(),
    );
    AutoMovieRenderStyle.describe(crown, { form: "mass" });
    AutoMovieRenderStyle.describe(twigs, { form: "omit" });
    const meshes: THREE.Mesh[] = [body, glass, crown, twigs];
    const scene: THREE.Scene = new THREE.Scene();
    scene.background = new THREE.Color(0x336699);
    scene.add(...meshes);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 10);
    const draws: IDraw[] = [];
    let target: THREE.WebGLRenderTarget | null = null;
    const renderer = {
      autoClear: false,
      shadowMap: { autoUpdate: true },
      getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 500, 500),
      getDrawingBufferSize: (out: THREE.Vector2): THREE.Vector2 => out.set(500, 500),
      getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
      getActiveCubeFace: (): number => 0,
      getActiveMipmapLevel: (): number => 0,
      setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => { target = next; },
      getClearColor: (out: THREE.Color): THREE.Color => out.set(0x336699),
      getClearAlpha: (): number => 1,
      setClearColor: (): void => {},
      render: (drawn: THREE.Object3D): void => {
        if (drawn !== scene) return;
        draws.push({
          worn: new Map(meshes.map((mesh) => [mesh, mesh.material as THREE.Material])),
          listed: meshes.filter((mesh) => mesh.layers.test(camera.layers)),
        });
      },
    };
    const gl: THREE.WebGLRenderer = renderer as unknown as THREE.WebGLRenderer;
    const own: THREE.Material[] = meshes.map((mesh) => mesh.material as THREE.Material);
    /** Require the scene and the renderer as they were built. */
    function untouched(): void {
      meshes.forEach((mesh: THREE.Mesh, index: number): void => {
        assert.equal(mesh.material, own[index]);
        assert.equal(mesh.layers.mask, 1);
      });
      assert.equal((scene.background as THREE.Color).getHex(), 0x336699);
      assert.equal(target, null);
      assert.equal(renderer.autoClear, false);
      assert.equal(renderer.shadowMap.autoUpdate, true);
    }
    return { scene, camera, gl, renderer, draws, body, glass, crown, twigs, own, untouched };
  }

  test("draws a scene without a style, or with the realistic one, once in its own materials", (): void => {
    for (const styles of [[], [{ type: "realistic" }], [STYLE, null]] as const) {
      const set = harness();
      for (const style of styles) AutoMovieRenderStyle.bind(set.scene, style);
      drawBeautyScene(set.gl, set.scene, set.camera);
      assert.equal(set.draws.length, 1);
      assert.deepEqual([...set.draws[0]!.worn.values()], set.own);
      assert.equal(set.draws[0]!.listed.length, 4);
      set.untouched();
    }
  });

  test("wears cartoon copies, leaves clear glass and hides omitted detail, then draws the bodies", (): void => {
    const set = harness();
    AutoMovieRenderStyle.bind(set.scene, STYLE);
    drawBeautyScene(set.gl, set.scene, set.camera);
    const [colour, bodies]: IDraw[] = set.draws;
    assert.equal(set.draws.length, 2);
    assert.notEqual(colour!.worn.get(set.body), set.body.material);
    assert.notEqual(colour!.worn.get(set.crown), set.crown.material);
    assert.equal(colour!.worn.get(set.glass), set.glass.material);
    assert.deepEqual(colour!.listed, [set.body, set.glass, set.crown]);

    // The mass counts below zero, so its rim is outlined by its share alone.
    const numbers: number[] = [set.body, set.crown].map((mesh: THREE.Mesh): number => {
      const material = bodies!.worn.get(mesh) as THREE.ShaderMaterial;
      material.onBeforeRender(set.gl, set.scene, set.camera, mesh.geometry, mesh, null as unknown as THREE.Group);
      return material.uniforms.uBody!.value as number;
    });
    assert.ok(numbers[0]! > 0 && numbers[1]! < 0);
    set.untouched();
    disposeCartoonStage(set.gl);
  });

  test("fills the uniforms of a deformation and of a cutout before the bodies are drawn", (): void => {
    const set = harness();
    const map: THREE.Texture = new THREE.Texture();
    map.offset.set(0.25, 0);
    Object.assign(set.body.material, { alphaTest: 0.5, map });
    const seen: THREE.BufferGeometry[] = [];
    bindVertexDeformations(set.body, [{
      bounded: true,
      // As a skin does, whose corrections follow the pose of the mesh that is drawn.
      install: (material): void => addDrawBinding(material, (_renderer, geometry): void => void seen.push(geometry)),
    }]);
    AutoMovieRenderStyle.bind(set.scene, STYLE);
    // A second picture draws with the same material.
    for (let picture: number = 1; picture <= 2; ++picture) {
      set.draws.length = 0;
      drawBeautyScene(set.gl, set.scene, set.camera);
      const material = set.draws[1]!.worn.get(set.body) as THREE.ShaderMaterial;
      seen.length = 0;
      map.matrix.identity();
      material.onBeforeRender(set.gl, set.scene, set.camera, set.body.geometry, set.body, null as unknown as THREE.Group);
      assert.equal(seen.length, 1);
      assert.equal(seen[0], set.body.geometry);
      assert.equal(map.matrix.elements[6], 0.25);
      assert.ok(material.uniforms.uBody!.value > 0);
    }
    disposeCartoonStage(set.gl);
  });

  test("draws no bodies for a style without lines", (): void => {
    const set = harness();
    AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null });
    drawBeautyScene(set.gl, set.scene, set.camera);
    assert.equal(set.draws.length, 1);
    set.untouched();
  });

  test("keeps the source's compile switches, patches, user data and later edits in one copy", (): void => {
    const set = harness();
    const source = set.body.material as THREE.MeshPhysicalMaterial;
    // A skin placed by eight joints is told so by a switch, which Material.copy drops.
    source.defines = { ...source.defines, EIGHT_JOINTS: 1 };
    source.userData = { texture: { toJSON: (): never => { throw new Error("written out"); } } };
    addRenderShaderPatch(source, {
      key: "own",
      apply: (shader): void => { shader.vertexShader = `// own patch\n${shader.vertexShader}`; },
    });
    AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null });
    drawBeautyScene(set.gl, set.scene, set.camera);
    source.color.set(0x2222aa);
    drawBeautyScene(set.gl, set.scene, set.camera);
    const [first, second] = set.draws.map(({ worn }) => worn.get(set.body) as THREE.MeshPhysicalMaterial);
    assert.equal(first, second);
    const [one, two] = set.draws.map(({ worn }) => worn.get(set.crown)!);
    assert.equal(one, two); // a source without patches keeps its program too
    assert.equal(one!.version, two!.version);
    assert.equal(second!.color.getHex(), 0x2222aa);
    assert.equal(second!.defines!.EIGHT_JOINTS, 1);
    assert.equal(second!.userData, source.userData);
    const program = compileMaterialShaderSource(second!);
    assert.match(program.vertexShader, /^\/\/ own patch/u);
    assert.match(program.fragmentShader, /cartoonShare/u);

    let released: boolean = false;
    second!.addEventListener("dispose", (): void => { released = true; });
    source.dispose();
    assert.equal(released, true);
  });

  test("puts the scene and the renderer back when either draw fails", (): void => {
    for (const failing of [1, 2]) {
      const set = harness();
      AutoMovieRenderStyle.bind(set.scene, STYLE);
      const failure: Error = new Error("lost context");
      let count: number = 0;
      set.renderer.render = (): void => { if (++count === failing) throw failure; };
      assert.throws((): void => drawBeautyScene(set.gl, set.scene, set.camera), failure);
      set.untouched();
      disposeCartoonStage(set.gl);
    }
  });
});
