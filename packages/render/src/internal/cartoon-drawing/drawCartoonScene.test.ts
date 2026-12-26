import type {
  IAutoMovieRenderStyleBands,
  IAutoMovieRenderStyleCartoon,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSceneResource } from "../../scene/assembly/AutoMovieRenderSceneResource";
import { AutoMovieRenderMaterial } from "../../scene/material/AutoMovieRenderMaterial";
import { AutoMovieRenderStyle } from "../../scene/material/AutoMovieRenderStyle";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { drawBeautyScene } from "../film-compositing/drawBeautyScene";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { addDrawBinding } from "../skeletal-pose/addDrawBinding";
import { createModel } from "../test/engine/createModel";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { CARTOON_STAGES } from "./CARTOON_STAGES";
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

  test("keeps two inks on one body and refreshes the cutout on every draw", (): void => {
    const set = harness();
    const source = createModel(null).materials[0]!;
    const red: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build({
      ...source, alphaMode: "mask", alphaCutoff: 0.2,
      ink: { depth: false, color: { r: 1, g: 0, b: 0, a: null, hex: null }, widthScale: 0.5 },
    });
    const blue: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build({
      ...source, ink: { crease: false, color: { r: 0, g: 0, b: 1, a: null, hex: null } },
    });
    const clear: THREE.Material = new THREE.MeshBasicMaterial({ transparent: true });
    set.body.material = [red, blue.clone(), clear];
    AutoMovieRenderStyle.bind(set.scene, STYLE);
    for (const cut of [0.2, 0.8, 0.2]) {
      red.alphaTest = cut;
      drawBeautyScene(set.gl, set.scene, set.camera);
      const copies = set.draws.at(-1)!.worn.get(set.body) as unknown as THREE.ShaderMaterial[];
      assert.equal(copies[2]!.visible, false);
      for (const index of [0, 1]) {
        const material: THREE.ShaderMaterial = copies[index]!;
        const group = { materialIndex: index } as unknown as THREE.Group;
        material.onBeforeRender(set.gl, set.scene, set.camera, set.body.geometry, set.body, group);
        assert.equal(material.uniforms.uBody!.value, index + 1);
      }
      assert.equal(copies[0]!.uniforms.alphaTest!.value, cut);
      const ink: THREE.DataTexture = CARTOON_STAGES.get(set.gl)!.ink!;
      assert.ok(ink.image.data instanceof Float32Array);
      assert.deepEqual(Array.from(ink.image.data.slice(0, 16)), [
        1, 1, 0, 1, 1, 0, 0, 0.5,
        1, 1, 1, 0, 0, 0, 1, 1,
      ]);
    }
    let released: number = 0;
    CARTOON_STAGES.get(set.gl)!.ink!.addEventListener("dispose", (): void => { ++released; });
    set.body.material = red;
    AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null });
    drawBeautyScene(set.gl, set.scene, set.camera);
    assert.equal(released, 1);
    assert.equal(CARTOON_STAGES.has(set.gl), false);
  });

  test("standalone style draw retains the host policy across override, edits and removal", (): void => {
    const set = harness();
    const { gl, scene, camera, body, crown, draws } = set;
    gl.toneMapping = THREE.ReinhardToneMapping;
    gl.toneMappingExposure = 0.5;
    gl.shadowMap.enabled = true;
    const native = gl.render;
    gl.render = (object, lens): void => {
      assert.equal(gl.toneMapping, THREE.ReinhardToneMapping);
      assert.equal(gl.toneMappingExposure, 0.5);
      assert.equal(gl.shadowMap.enabled, true);
      native(object, lens);
    };
    AutoMovieRenderStyle.draw(gl, scene, camera);
    AutoMovieRenderStyle.bind(scene, STYLE);
    scene.overrideMaterial = new THREE.MeshNormalMaterial();
    AutoMovieRenderStyle.draw(gl, scene, camera);
    scene.overrideMaterial.dispose();
    scene.overrideMaterial = null;
    AutoMovieRenderStyle.draw(gl, scene, camera);
    assert.equal(CARTOON_STAGES.has(gl), true);
    AutoMovieRenderStyle.bind(scene, null);
    AutoMovieRenderStyle.draw(gl, scene, camera);
    assert.equal(CARTOON_STAGES.has(gl), false);
    assert.equal(draws.length, 5);
    for (const mesh of [body, crown]) {
      for (const index of [0, 1, 4]) assert.equal(draws[index]!.worn.get(mesh), mesh.material);
      assert.notEqual(draws[2]!.worn.get(mesh), mesh.material);
    }
    set.untouched();
  });

  test("retires the line targets before releasing the drawing device", (): void => {
    for (const ink of [undefined, { widthScale: 2 }]) {
      const set = harness();
      (set.body.material as THREE.Material).userData.automovieCartoonInk = ink;
      AutoMovieRenderStyle.bind(set.scene, STYLE);
      drawBeautyScene(set.gl, set.scene, set.camera);
      const stage = CARTOON_STAGES.get(set.gl)!;
      const log: string[] = [];
      for (const target of [stage.bodies, ...stage.marks])
        target.addEventListener("dispose", (): void => { log.push("target"); });
      stage.ink?.addEventListener("dispose", (): void => { log.push("ink"); });
      set.gl.dispose = (): void => { log.push("device"); };
      AutoMovieRenderSceneResource.releaseRenderer(set.gl);
      assert.deepEqual(log, [
        "target", ...(ink === undefined ? [] : ["ink"]), "target", "target", "device",
      ]);
      assert.equal(CARTOON_STAGES.has(set.gl), false);
      set.untouched();
    }
  });

  test("resets device state once before the canvas can be mounted again", (): void => {
    const set = harness();
    const order: string[] = [];
    AutoMovieRenderStyle.bind(set.scene, STYLE);
    set.gl.resetState = (): void => { order.push("reset"); };
    set.gl.dispose = (): void => { order.push("dispose"); };
    AutoMovieRenderStyle.draw(set.gl, set.scene, set.camera);
    assert.deepEqual(order, []);
    AutoMovieRenderSceneResource.releaseRenderer(set.gl);
    assert.deepEqual(order, ["reset", "dispose"]);
  });

  test("retirement resets the shared context and attempts every resource after a failure", (): void => {
    for (const failedDraw of [false, true]) {
      const set = harness();
      (set.body.material as THREE.Material).userData.automovieCartoonInk = { widthScale: 2 };
      AutoMovieRenderStyle.bind(set.scene, STYLE);
      AutoMovieRenderStyle.draw(set.gl, set.scene, set.camera);
      const stage = CARTOON_STAGES.get(set.gl)!;
      const resources = [
        stage.bodies, stage.ink!, stage.hidden, ...stage.marks, ...stage.materials,
        stage.quad.geometry,
      ];
      const first: Error = new Error("lost context");
      const second: Error = new Error("failed render target disposal");
      const third: Error = new Error("failed palette disposal");
      const calls: string[] = [];
      for (const [index, resource] of resources.entries())
        resource.dispose = (): void => {
          calls.push(String(index));
          if (index === 0) throw second;
          if (index === 1) throw third;
        };
      set.gl.resetState = (): void => { calls.push("reset"); };
      set.gl.dispose = (): void => { calls.push("device"); };
      const release = (): void => AutoMovieRenderSceneResource.releaseRenderer(set.gl);
      set.gl.render = (): never => { throw first; };
      assert.throws(
        failedDraw ? () => AutoMovieRenderStyle.draw(set.gl, set.scene, set.camera) : release,
        (error: unknown): boolean => {
          assert.ok(error instanceof AggregateError);
          assert.deepEqual(error.errors, failedDraw ? [first, second, third] : [second, third]);
          return true;
        },
      );
      if (failedDraw) release();
      assert.deepEqual(calls, [...resources.keys()].map(String).concat("reset", "device"));
      assert.equal(CARTOON_STAGES.has(set.gl), false);
      set.untouched();
    }
  });

  test("bounds repeated crop work by the device and reports a reduced border", (): void => {
    const set = harness();
    const { gl, scene, camera } = set;
    const device = { maxTextureSize: 500 };
    Object.assign(gl, { capabilities: device });
    camera.setViewOffset(2000, 2000, 501, 137, 500, 500);
    AutoMovieRenderStyle.bind(scene, STYLE);
    let calls: number = 0;
    const original = gl.render;
    gl.render = (object, lens): void => {
      ++calls;
      original(object, lens);
    };
    const sizes: number[] = [];
    for (const limit of [500, 2000, 500, 2000]) {
      device.maxTextureSize = limit;
      AutoMovieRenderStyle.draw(gl, scene, camera);
      const stage = CARTOON_STAGES.get(gl)!;
      sizes.push(stage.bodies.width);
      assert.ok(stage.bodies.width <= limit && stage.bodies.height <= limit);
      for (const mark of stage.marks) {
        assert.equal(mark.width, stage.bodies.width);
        assert.equal(mark.height, stage.bodies.height);
      }
      assert.deepEqual(readDrawFaults(camera).map(({ code }) => code),
        limit === 500 ? ["cartoon-tile-limited"] : []);
      set.untouched();
    }
    assert.equal(sizes[0], 500);
    assert.ok(sizes[1]! > 500 && sizes[1]! < 2000);
    assert.deepEqual(sizes.slice(2), sizes.slice(0, 2));
    // Four pictures, each with one colour draw, one depth draw and four
    // full-screen filters. The extra border needs no additional render.
    assert.equal(calls, 24);
    disposeCartoonStage(gl);
  });

  test("draws neighbouring samples for a cropped outline and restores the actual lens", (): void => {
    for (const camera of [
      new THREE.PerspectiveCamera(55, 2, 0.1, 10),
      new THREE.OrthographicCamera(-2, 2, 1, -1, 0.1, 10),
    ]) {
      const set = harness();
      AutoMovieRenderStyle.bind(set.scene, STYLE);
      // An asymmetric crop at twice the sample density of the camera window.
      // The first column is the gate boundary and nothing may appear before it.
      camera.setViewOffset(1000, 500, 0, 61, 250, 250);
      camera.projectionMatrix.elements[8] += 0.125;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      const projection = camera.projectionMatrix.clone();
      const inverse = camera.projectionMatrixInverse.clone();
      const point = new THREE.Vector4(0.25, 0.75, -2, 1);
      const expected = point.clone().applyMatrix4(projection);
      let reads: number = 0;
      set.gl.render = (object, lens): void => {
        if (object !== set.scene) return;
        if (++reads === 1) {
          assert.deepEqual(lens.projectionMatrix, projection);
          return;
        }
        const target = set.gl.getRenderTarget()!;
        assert.ok(target.width > 500 && target.width < 2000);
        assert.ok(target.height > 500 && target.height < 1000);
        const projected = point.clone().applyMatrix4(lens.projectionMatrix);
        // A shifted lens keeps the same sample centres. The x coordinate
        // includes no margin at the gate's left edge. Allow 1e-10 pixels
        // for the binary64 matrix product and conversion out of clip space.
        const x = target.width * (1 + projected.x / projected.w) / 2;
        assert.ok(Math.abs(x - 250 * (1 + expected.x / expected.w)) < 1e-10);
        throw new Error("during body draw");
      };
      assert.throws(() => drawBeautyScene(set.gl, set.scene, camera), /during body draw/u);
      assert.equal(reads, 2);
      assert.deepEqual(camera.projectionMatrix, projection);
      assert.deepEqual(camera.projectionMatrixInverse, inverse);
      assert.equal(CARTOON_STAGES.has(set.gl), false);
      set.untouched();
    }
  });

  test("reports unusable ink independently and falls back to the scene for those fields", (): void => {
    const material: THREE.Material = AutoMovieRenderMaterial.build({
      ...createModel(null).materials[0]!,
      ink: { color: { r: -1, g: 0, b: 0, a: null, hex: null }, widthScale: 0, silhouette: false },
    });
    assert.deepEqual(readDrawFaults(material).map(({ about }) => about), ["ink.color", "ink.widthScale"]);
    assert.deepEqual(material.userData.automovieCartoonInk, { silhouette: false });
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
    // A later picture can also fail at any of the four filtering passes.
    for (const failing of [1, 2, 3, 4, 5, 6]) {
      const set = harness();
      AutoMovieRenderStyle.bind(set.scene, STYLE);
      const failure: Error = new Error("lost context");
      set.gl.sortObjects = true;
      (set.body.material as THREE.Material).userData.automovieCartoonInk = { depth: false };
      drawBeautyScene(set.gl, set.scene, set.camera);
      assert.equal(CARTOON_STAGES.has(set.gl), true);
      let count: number = 0;
      set.renderer.render = (): void => { if (++count === failing) throw failure; };
      assert.throws((): void => drawBeautyScene(set.gl, set.scene, set.camera), failure);
      assert.equal(CARTOON_STAGES.has(set.gl), false);
      assert.equal(set.gl.sortObjects, true);
      set.untouched();
      disposeCartoonStage(set.gl);
    }
  });

  const BANDS: IAutoMovieRenderStyleBands = {
    stops: [
      { at: 0, tint: { r: 0.25, g: 0.5, b: 0, a: null, hex: null } },
      { at: 1, tint: { r: 1, g: 0.75, b: 1, a: null, hex: null } },
    ],
    softness: 0,
    specular: 1,
    rim: { color: { r: 0.25, g: 0, b: 1, a: null, hex: null }, strength: 0.5, exponent: 2 },
  };

  test("keeps material overrides local across sharing, cloning and removal", (): void => {
    const set = harness();
    const first = createModel(null);
    const second = createModel(null);
    second.id = "other";
    const local: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build({
      ...first.materials[0]!,
      bands: { specular: null, rim: null, shadow: BANDS.stops![0]!.tint },
    });
    const inherited: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(second.materials[0]!);
    const unlit: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    set.body.material = [local, inherited, local, local.clone(), unlit];
    AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null, bands: BANDS });
    drawBeautyScene(set.gl, set.scene, set.camera);
    const worn = set.draws[0]!.worn.get(set.body) as unknown as THREE.Material[];
    assert.equal(worn[0], worn[2]);
    assert.equal(worn[4], unlit);
    assert.equal(set.draws[0]!.worn.get(set.glass), set.glass.material);
    assert.equal(worn[0]!.customProgramCacheKey(), worn[3]!.customProgramCacheKey());
    assert.notEqual(worn[0]!.customProgramCacheKey(), worn[1]!.customProgramCacheKey());
    const copy = compileMaterialShaderSource(worn[3]!);
    assert.deepEqual(copy.uniforms.automovieCartoonShadow!.value, new THREE.Color(0.25, 0.5, 0));
    assert.doesNotMatch(copy.fragmentShader, /cartoonHalf|cartoonSide/u);
    const shared = compileMaterialShaderSource(worn[1]!);
    assert.deepEqual(shared.uniforms.automovieCartoonRim!.value, new THREE.Vector4(0.125, 0, 0.5, 2));
    assert.deepEqual(shared.uniforms.automovieCartoonStops!.value, [
      new THREE.Vector4(0.25, 0.5, 0, 0), new THREE.Vector4(1, 0.75, 1, 1),
    ]);
    assert.match(shared.fragmentShader, /cartoonBest > 0\.0 && cartoonFacing > 0\.0/u);
    assert.match(shared.fragmentShader, /cartoonOpen \* cartoonSpot/u);
    assert.match(shared.fragmentShader, /1\.0 - saturate\( dot\( cartoonNormal, cartoonView \) \)/u);
    // Rebuilding the same named material without its override inherits the scene.
    set.body.material = AutoMovieRenderMaterial.build(first.materials[0]!);
    drawBeautyScene(set.gl, set.scene, set.camera);
    assert.equal(set.draws[1]!.worn.get(set.body)!.customProgramCacheKey(), worn[1]!.customProgramCacheKey());
  });

  test("separates band uniforms from shader variants and releases each with its source", (): void => {
    const set = harness();
    const source = set.body.material as THREE.Material;
    function draw(bands: IAutoMovieRenderStyleBands, steps: 2 | 3): THREE.Material {
      AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null, bands, steps });
      drawBeautyScene(set.gl, set.scene, set.camera);
      set.untouched();
      return set.draws.at(-1)!.worn.get(set.body)!;
    }
    const full: THREE.Material = draw(BANDS, 2);
    const before = compileMaterialShaderSource(full);
    assert.equal(before.uniforms.automovieCartoonSpecular!.value, 1);
    const edited: THREE.Material = draw({ ...BANDS, specular: 0, softness: 0.25 }, 3);
    assert.equal(full, edited);
    assert.equal(before.uniforms.automovieCartoonSpecular!.value, 0);
    assert.deepEqual(before.uniforms.automovieCartoonSoftness!.value, new THREE.Vector2(0.25, 0.25));
    const one: THREE.Material = draw({ ...BANDS, stops: BANDS.stops!.slice(1) }, 2);
    const off: THREE.Material = draw({ stops: null, specular: null, rim: null }, 2);
    assert.equal(new Set([full, one, off].map((m) => m.customProgramCacheKey())).size, 3);
    assert.equal(draw(BANDS, 3), full);
    assert.equal(before.uniforms.automovieCartoonSpecular!.value, 1);
    let count: number = 0;
    for (const copy of [full, one, off])
      copy.addEventListener("dispose", (): void => { ++count; });
    source.dispose();
    source.dispose();
    assert.equal(count, 3);
  });

  test("reports invalid and collapsed stops beside inherited shading and clears faults on rebind", (): void => {
    const set = harness();
    const stop = BANDS.stops![1]!;
    for (const stops of [
      [], [stop, stop], [stop, BANDS.stops![0]!],
      [{ ...stop, at: 1 - Number.EPSILON }, stop],
      Array.from({ length: 9 }, (_, i) => ({ ...stop, at: i / 8 })),
    ]) {
      AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null, bands: { stops } });
      drawBeautyScene(set.gl, set.scene, set.camera);
      assert.deepEqual(readDrawFaults(set.scene).map(({ code }) => code), ["cartoon-bands-invalid"]);
      const shader = compileMaterialShaderSource(set.draws.at(-1)!.worn.get(set.body)!);
      assert.doesNotMatch(shader.fragmentShader, /automovieCartoonStops/u);
      set.untouched();
    }
    const invalid: THREE.Material = AutoMovieRenderMaterial.build({
      ...createModel(null).materials[0]!,
      bands: { softness: -1, specular: 2, rim: { ...BANDS.rim!, exponent: Number.MAX_VALUE } },
    });
    assert.deepEqual(readDrawFaults(invalid).map(({ about }) => about), [
      "bands.softness", "bands.specular", "bands.rim.exponent",
    ]);
    AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null, bands: BANDS });
    assert.deepEqual(readDrawFaults(set.scene), []);
    set.renderer.render = (): never => { throw new Error("failed beauty"); };
    assert.throws(() => drawBeautyScene(set.gl, set.scene, set.camera), /failed beauty/u);
    set.untouched();
  });
});
