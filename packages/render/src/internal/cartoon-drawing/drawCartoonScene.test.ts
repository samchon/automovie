import type {
  IAutoMovieRenderStyleBands,
  IAutoMovieRenderStyleCartoon,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderDraw } from "../../index";
import { AutoMovieRenderSceneResource } from "../../scene/assembly/AutoMovieRenderSceneResource";
import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { AutoMovieRenderMaterial } from "../../scene/material/AutoMovieRenderMaterial";
import { AutoMovieRenderStyle } from "../../scene/material/AutoMovieRenderStyle";
import { listDrawFaults } from "../draw-faults/listDrawFaults";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { prepareInspectionCameraViewResolver } from "../camera-inspection/prepareInspectionCameraViewResolver";
import type { ILoaded } from "../draw-session/ILoaded";
import { createDrawInspection } from "../draw-session/createDrawInspection";
import { createDrawPlacement } from "../draw-session/createDrawPlacement";
import { drawCallParts } from "../draw-session/drawCallParts";
import { restoreDrawPlacement } from "../draw-session/restoreDrawPlacement";
import { createDrawBeauty } from "../film-compositing/createDrawBeauty";
import { disposeDrawBeauty } from "../film-compositing/disposeDrawBeauty";
import { drawBeautyScene } from "../film-compositing/drawBeautyScene";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { addDrawBinding } from "../skeletal-pose/addDrawBinding";
import { bindStrands } from "../strand-coverage/bindStrands";
import { createModel } from "../test/engine/createModel";
import { createTestProduction } from "../test/engine/createTestProduction";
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

  test("inspects the selected surfaces during outlines and still sees omissions in colour", (): void => {
    const set: ReturnType<typeof harness> = harness();
    const { gl, scene, camera, body, crown, glass, twigs }: ReturnType<typeof harness> = set;
    const paint: THREE.Mesh["material"] = body.material;
    const pane: THREE.Mesh["material"] = glass.material;
    const leaves: THREE.Mesh["material"] = crown.material;
    assert.ok(pane instanceof THREE.Material);
    pane.transparent = true;
    AutoMovieRenderStyle.describe(crown, { form: "ink" });
    AutoMovieRenderStyle.bind(scene, STYLE);
    let pass: number = 0;
    gl.render = (drawn: THREE.Object3D, view: THREE.Camera): void => {
      if (drawn !== scene) return;
      if (++pass === 1) {
        assert.equal(AutoMovieRenderInspection.visibleMaterial(twigs, view), null);
        assert.equal(AutoMovieRenderInspection.visibleMaterial(body, view), body.material);
        return;
      }
      assert.equal(crown.layers.test(view.layers), false);
      assert.notEqual(body.material, paint);
      assert.equal(AutoMovieRenderInspection.visibleMaterial(body, view), paint);
      assert.equal(AutoMovieRenderInspection.visibleMaterial(crown, view), leaves);
      assert.equal(AutoMovieRenderInspection.visibleMaterial(glass, view), pane);
      pane.visible = false;
      assert.equal(AutoMovieRenderInspection.visibleMaterial(glass, view), null);
      pane.visible = true;
      throw new Error("lost outline");
    };
    try {
      assert.throws((): void => drawBeautyScene(gl, scene, camera), /lost outline/u);
      assert.equal(pass, 2);
      set.untouched();
      body.material = [pane];
      assert.equal(AutoMovieRenderInspection.visibleMaterial(body, camera), null);
      crown.layers.disableAll();
      assert.equal(AutoMovieRenderInspection.visibleMaterial(crown, camera), null);
    } finally {
      disposeCartoonStage(gl);
      for (const material of set.own) material.dispose();
    }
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

  test("tracks edited cartoon cutouts in both the colour and the line draw", (): void => {
    const set: ReturnType<typeof harness> = harness();
    const source = set.body.material as THREE.MeshPhysicalMaterial;
    const first: THREE.Texture = new THREE.Texture();
    const second: THREE.Texture = new THREE.Texture();
    first.offset.set(0.25, 0);
    second.offset.set(0.75, 0);
    source.alphaTest = 0.4;
    const version: number = source.version;
    const programs: Set<THREE.Material> = new Set();
    AutoMovieRenderStyle.bind(set.scene, STYLE);
    try {
      for (const [map, alphaMap] of [[first, second], [second, first], [first, second]] as const) {
        source.map = map;
        source.alphaMap = alphaMap;
        map.matrix.identity();
        alphaMap.matrix.identity();
        AutoMovieRenderStyle.draw(set.gl, set.scene, set.camera);
        const colour = set.draws.at(-2)!.worn.get(set.body) as THREE.MeshPhysicalMaterial;
        const lines = set.draws.at(-1)!.worn.get(set.body) as THREE.ShaderMaterial;
        programs.add(lines);
        lines.onBeforeRender(set.gl, set.scene, set.camera, set.body.geometry, set.body, null as unknown as THREE.Group);
        assert.equal(source.version, version);
        assert.equal(colour.map, map);
        assert.equal(colour.alphaMap, alphaMap);
        assert.equal(lines.uniforms.map!.value, map);
        assert.equal(lines.uniforms.alphaMap!.value, alphaMap);
        assert.equal(lines.uniforms.mapTransform!.value.elements[6], map.offset.x);
        assert.equal(lines.uniforms.alphaMapTransform!.value.elements[6], alphaMap.offset.x);
        set.untouched();
      }
      assert.equal(programs.size, 1);
    } finally {
      disposeCartoonStage(set.gl);
      for (const material of set.own) material.dispose();
      first.dispose();
      second.dispose();
    }
  });

  test("uses the same tuft cut for the painted mass and its silhouette", (): void => {
    const set: ReturnType<typeof harness> = harness();
    const source = set.crown.material as THREE.MeshStandardMaterial;
    const map: THREE.Texture = new THREE.Texture();
    source.map = map;
    AutoMovieRenderStyle.bind(set.scene, STYLE);
    try {
      for (const cut of [0.5, 0.3, 0, 0.5]) {
        source.alphaToCoverage = cut === 0.5;
        source.alphaTest = source.alphaToCoverage ? 0 : cut;
        AutoMovieRenderStyle.draw(set.gl, set.scene, set.camera);
        const colour = compileMaterialShaderSource(set.draws.at(-2)!.worn.get(set.crown)!);
        const lines = set.draws.at(-1)!.worn.get(set.crown) as THREE.ShaderMaterial;
        lines.onBeforeRender(set.gl, set.scene, set.camera, set.crown.geometry, set.crown, null as unknown as THREE.Group);
        assert.equal(colour.uniforms.automovieCartoonCut!.value, cut);
        assert.equal(lines.uniforms.automovieCartoonCut!.value, cut);
        if (cut > 0) {
          assert.equal(lines.uniforms.map!.value, map);
          assert.equal(lines.alphaTest, 0, "the tuft determines coverage without a second alpha threshold");
        }
        set.untouched();
      }
    } finally {
      disposeCartoonStage(set.gl);
      for (const material of set.own) material.dispose();
      map.dispose();
    }
  });

  test("shades a mass by the bounds of the shape it has at each draw", (): void => {
    const set: ReturnType<typeof harness> = harness();
    AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null });
    /** Bounds that the shader reads: centre, then half extents, metres. */
    function bounds(): number[] {
      drawBeautyScene(set.gl, set.scene, set.camera);
      const { uniforms } = compileMaterialShaderSource(set.draws.at(-1)!.worn.get(set.crown)!);
      return [uniforms.automovieCartoonCentre!, uniforms.automovieCartoonHalf!]
        .flatMap(({ value }) => (value as THREE.Vector3).toArray());
    }
    function near(actual: number[], expected: number[]): void {
      assert.equal(actual.length, expected.length);
      // The sphere's corners are binary32.
      actual.forEach((value, i): void => assert.ok(Math.abs(value - expected[i]!) < 1e-6, String(actual)));
    }
    near(bounds(), [0, 0, 0, 1, 1, 1]);
    set.crown.geometry.scale(2, 1, 1);
    near(bounds(), [0, 0, 0, 2, 1, 1]);
    set.crown.geometry.translate(0, 3, 0);
    near(bounds(), [0, 3, 0, 2, 1, 1]);
    // A tuft of moss is shaded by its own bounds as a tree is.
    set.crown.geometry.translate(0, -3, 0).scale(1e-4, 1e-4, 1e-4);
    near(bounds(), [0, 0, 0, 2e-4, 1e-4, 1e-4]);
    // A shape without a depth still has one to divide by, thin beside its breadth.
    set.crown.geometry.scale(1, 1, 0);
    const flat: number = bounds()[5]!;
    assert.ok(flat > 0 && flat < 2e-6, String(flat));
    set.untouched();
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

  test("uploads the ink palette again only when an ink or the line has changed", (): void => {
    const set = harness();
    const { userData } = set.body.material as THREE.Material;
    userData.automovieCartoonInk = { widthScale: 0.3 };
    AutoMovieRenderStyle.bind(set.scene, STYLE);
    /** Uploads that the palette has asked for after one more picture. */
    function uploads(): number {
      drawBeautyScene(set.gl, set.scene, set.camera);
      return CARTOON_STAGES.get(set.gl)!.ink!.version;
    }
    assert.deepEqual([uploads(), uploads(), uploads()], [1, 1, 1]);
    userData.automovieCartoonInk = { widthScale: 0.7 };
    assert.deepEqual([uploads(), uploads()], [2, 2]);
    AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: { ...STYLE.line!, width: 0.003 } });
    assert.deepEqual([uploads(), uploads()], [3, 3]);
    set.untouched();
    disposeCartoonStage(set.gl);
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

  function readback(gl: THREE.WebGLRenderer) {
    const device = { maxTextureSize: 500 };
    Object.assign(gl, {
      capabilities: device, xr: { isPresenting: false }, localClippingEnabled: false,
      setClearAlpha: () => {}, setSize: () => {}, getPixelRatio: () => 1,
      getScissorTest: () => false, getSize: (out: THREE.Vector2) => out.set(500, 500),
      getContext: () => ({ readPixels: () => {} }),
    });
    return device;
  }

  test("isolates drawing reports across nested views, concurrent scenes and cancellation", () => {
    const left = harness();
    const right = harness();
    const strands = bindStrands(left.body);
    left.body.name = "warp";
    const paint = AutoMovieRenderMaterial.build({
      ...createModel(null).materials[0]!,
      illustration: { hatch: { spacing: 1, angleDeg: 0, coverage: 0.5 } },
    });
    right.crown.name = "shade";
    right.crown.material = paint;
    right.crown.geometry.deleteAttribute("uv");
    AutoMovieRenderStyle.bind(right.scene, { ...STYLE, line: null });
    const drawLeft = () => AutoMovieRenderStyle.draw(left.gl, left.scene, left.camera);
    drawLeft();
    assert.deepEqual(readDrawFaults(left.body).map(({ code }) => code), ["strand-offsets"]);
    const outer = AutoMovieRenderDraw.beginDrawing(left.scene);
    const other = AutoMovieRenderDraw.beginDrawing(right.scene);
    const inner = AutoMovieRenderDraw.beginDrawing(left.scene);
    try {
      const report = (request: AutoMovieRenderDraw.IDrawing) =>
        request.report(undefined, "pair", { filmTime: 0 })?.findings
          .map(({ code, paths }) => [code, ...paths]);
      assert.deepEqual(readDrawFaults(left.body), []);
      drawLeft();
      AutoMovieRenderStyle.draw(right.gl, right.scene, right.camera);
      assert.equal(report(outer), undefined);
      assert.deepEqual(report(inner), [["strand-offsets", "warp"]]);
      assert.deepEqual(report(other), [["cartoon-hatch-uv", "shade"]]);
      inner.dispose();
      left.body.name = "weft";
      drawLeft();
      drawLeft();
      assert.deepEqual(report(outer), [["strand-offsets", "weft"]]);
      const surviving = AutoMovieRenderDraw.beginDrawing(left.scene);
      try {
        outer.dispose();
        drawLeft();
        assert.deepEqual(report(surviving), [["strand-offsets", "weft"]]);
      } finally {
        surviving.dispose();
      }
      drawLeft();
      assert.deepEqual(readDrawFaults(left.body).map(({ code }) => code), ["strand-offsets"]);
    } finally {
      inner.dispose();
      outer.dispose();
      other.dispose();
      strands.dispose();
      paint.dispose();
    }
  });

  test("keeps standalone mesh faults with the drawing that produced them across transfers and copies", () => {
    const first = harness();
    const second = harness();
    const paint = AutoMovieRenderMaterial.build({
      ...createModel(null).materials[0]!,
      illustration: { hatch: { spacing: 1, angleDeg: 0, coverage: 0.5 } },
    });
    const mesh = first.body;
    mesh.geometry.deleteAttribute("uv");
    mesh.material = paint;
    setDrawFault(mesh, { code: "texture-missing", about: "base", message: "Absent." });
    const read = (object: THREE.Mesh) => readDrawFaults(object).map(({ code }) => code);
    const draw = (set: ReturnType<typeof harness>) =>
      AutoMovieRenderStyle.draw(set.gl, set.scene, set.camera);
    try {
      for (const set of [first, second]) AutoMovieRenderStyle.bind(set.scene, { ...STYLE, line: null });
      draw(first);
      const original = read(mesh);
      const copy = read(mesh.clone());
      second.scene.add(mesh);
      const observation = AutoMovieRenderDraw.beginDrawing(second.scene);
      try {
        const placed = listDrawFaults(second.scene).findings.map(({ code }) => code);
        draw(second);
        const events = observation.report(undefined, "second", { filmTime: 0 })!.findings.map(({ code }) => code);
        const persistent = ["texture-missing"];
        assert.deepEqual([original, copy, placed, events, read(mesh)], [
          [...persistent, "cartoon-hatch-uv"], persistent, persistent, ["cartoon-hatch-uv"], persistent,
        ]);
      } finally {
        observation.dispose();
      }
    } finally {
      paint.dispose();
    }
  });

  test("retires a standalone strand fault on another scene after unbinding", () => {
    const first = harness();
    const second = harness();
    const mesh = first.body;
    const strands = bindStrands(mesh);
    const recorded = () => readDrawFaults(mesh).map(({ code }) => code);
    AutoMovieRenderStyle.draw(first.gl, first.scene, first.camera);
    const before = recorded();
    second.scene.add(mesh);
    strands.dispose();
    AutoMovieRenderStyle.draw(second.gl, second.scene, second.camera);
    assert.deepEqual([before, recorded()], [["strand-offsets"], []]);
  });

  test("retiring an earlier standalone draw leaves a newer owner's fault intact", () => {
    const first = harness();
    const second = harness();
    const mesh = first.body;
    const strands = bindStrands(mesh);
    try {
      mesh.name = "west";
      AutoMovieRenderStyle.draw(first.gl, first.scene, first.camera);
      second.scene.add(mesh);
      mesh.name = "east";
      AutoMovieRenderStyle.draw(second.gl, second.scene, second.camera);
      const before = readDrawFaults(mesh);
      assert.match(before[0]!.message, /east/u);
      AutoMovieRenderDraw.beginDrawing(first.scene).dispose();
      assert.deepEqual(readDrawFaults(mesh), before);
      AutoMovieRenderDraw.beginDrawing(second.scene).dispose();
      assert.deepEqual(readDrawFaults(mesh), []);
    } finally {
      strands.dispose();
    }
  });

  test.each([false, true])("retires a standalone crop warning on camera reuse in another scene, styled %s", (styled) => {
    const first = harness();
    const second = harness();
    const camera = first.camera;
    camera.setViewOffset(2000, 2000, 501, 137, 500, 500);
    AutoMovieRenderStyle.bind(first.scene, STYLE);
    AutoMovieRenderStyle.bind(second.scene, styled ? STYLE : null);
    Object.assign(first.gl, { capabilities: { maxTextureSize: 500 } });
    Object.assign(second.gl, { capabilities: { maxTextureSize: 2000 } });
    const read = (lens: THREE.Camera) => readDrawFaults(lens).map(({ code }) => code);
    try {
      AutoMovieRenderStyle.draw(first.gl, first.scene, camera);
      const limited = read(camera);
      const copied = read(camera.clone());
      AutoMovieRenderStyle.draw(second.gl, second.scene, camera);
      const unrestricted = read(camera);
      drawBeautyScene(first.gl, first.scene, camera);
      const again = read(camera);
      drawBeautyScene(second.gl, second.scene, camera);
      const warning = ["cartoon-tile-limited"];
      assert.deepEqual([limited, copied, unrestricted, again, read(camera)], [warning, [], [], warning, []]);
    } finally {
      disposeCartoonStage(first.gl);
      disposeCartoonStage(second.gl);
    }
  });

  test("keeps prepared clocks private across edits, missing entries and changed layer records", async () => {
    const seeks: (number | string)[][] = [];
    const scene = new THREE.Scene();
    const edited = (start: number) => createTestProduction([
      { shot: "north", start, duration: 1, dissolve: 0.5 },
      { shot: "south", duration: 1 },
    ]);
    const instance = {
      scene, production: edited(1),
      seek: async (seconds: number) => { seeks.push([seconds]); },
      seekShot: async (shot: string, local: number, seconds: number) => {
        seeks.push([shot, local, seconds]);
      },
    };
    const picture = AutoMovieRenderDraw.preparePicture("edit", instance, 1.125);
    const play = picture.plan.placed!;
    Object.assign(play, { live: true, time: 50 });
    await picture.place(play, 1.125);
    await picture.place(play, 1.25);
    instance.production = edited(0);
    await picture.place(play, 1.125);
    await picture.place({ entry: 0, shot: "missing" }, 1.125);
    assert.deepEqual(readDrawFaults(scene).map(({ code, about }) => [code, about]),
      [["shot-unplaced", "missing"]]);
    const plain = AutoMovieRenderDraw.preparePicture("plain", { seek: instance.seek }, -0);
    assert.equal(plain.plan.placed, null);
    await plain.place(null, -0);
    assert.deepEqual(seeks, [
      ["north", 2.125, 1.125], ["north", 2.25, 1.25], ["north", 1.125, 1.125],
      [1.125], [-0],
    ]);
  });

  test("plans each drawn instant once and keeps both cameras and the extra shutter clock", async () => {
    const { gl, scene, camera, draws } = harness();
    readback(gl);
    const calls: (string | number)[][] = [];
    const counts: number[] = [];
    let plans = 0;
    function edit(start: number) {
      return new Proxy(createTestProduction([
        { shot: "courtyard", duration: 1, dissolve: 0.5, start },
        { shot: "crossing", duration: 1 },
      ]), {
        get(target, key) {
          if (key === "plan") ++plans;
          return Reflect.get(target, key);
        },
      });
    }
    const placement = createDrawPlacement("cut", {
      scene, camera, durationSeconds: 2, fps: 24, width: 500, height: 500,
      production: edit(0),
      seek: async (at) => {
        calls.push(["seek", at]);
        camera.position.x = 2;
        camera.updateMatrixWorld();
      },
      seekShot: async (shot, local, at) => {
        calls.push(["seekShot", shot, local, at]);
        camera.position.x = -2;
        camera.updateMatrixWorld();
      },
      beforeDraw: (_renderer, at) => { calls.push(["prepare", at]); },
      dispose: () => {},
    }, gl, true);
    const loaded: ILoaded = {
      name: "cut", scene: placement.scene, placement, renderer: gl,
      rasterSize: new THREE.Vector2(), inspection: createDrawInspection(),
      beauty: createDrawBeauty(gl), queue: Promise.resolve(undefined), packedBuffers: [],
      resolveView: prepareInspectionCameraViewResolver(),
      resolvePreparedView: prepareInspectionCameraViewResolver(),
      port: {
        sample: async ({ seconds, seek }) => {
          await seek(seconds + 0.125);
          await seek(seconds);
          return undefined;
        },
        draw: (props) => {
          calls.push(["draw", props.camera.position.x]);
          AutoMovieRenderStyle.draw(gl, scene, props.camera);
        },
        plate: () => { throw new Error("Unexpected plate"); },
        hold: (slot) => { calls.push(["hold", slot]); },
        composite: (layers) => { calls.push(["mix", ...layers.map(({ weight }) => weight)]); },
      },
    };
    try {
      for (const start of [0, 1]) {
        if (start) placement.scene.production = edit(start);
        for (const seconds of [1.125, 1.25]) {
          calls.length = 0;
          const prior = plans;
          const { metadata } = await drawCallParts(loaded, {
            seconds, view: "film", request: parseInspectionRequest(() => undefined),
            frame: [], width: 500, height: 500, supersample: 1, scale: 1,
            inspectionDiagnostics: "delivery",
          });
          const tied = seconds === 1.25;
          const sample = seconds + 0.125;
          assert.deepEqual(calls, [
            tied ? ["seekShot", "courtyard", start + sample, sample] : ["seek", sample],
            ["prepare", sample],
            tied ? ["seekShot", "courtyard", start + seconds, seconds] : ["seek", seconds],
            ["prepare", seconds], ["draw", tied ? -2 : 2], ["hold", tied ? 0 : 1],
            tied ? ["seek", seconds] : ["seekShot", "courtyard", start + seconds, seconds],
            ["prepare", seconds], ["draw", tied ? 2 : -2], ["hold", tied ? 1 : 0],
            tied ? ["mix", 0.5, 0.5] : ["mix", 0.75, 0.25],
          ]);
          const cameras = metadata.filmCameras!;
          assert.equal(cameras.shown.entry, tied ? 1 : 0);
          assert.deepEqual(cameras.layers.map(({ entry, shot, time }) => [entry, shot, time]),
            [[0, "courtyard", start + seconds], [1, "crossing", seconds - 1]]);
          assert.notDeepEqual(cameras.layers[0]!.projection, cameras.layers[1]!.projection);
          counts.push(plans - prior);
        }
      }
      assert.equal(placement.seeks, 12);
      assert.equal(draws.length, 8);
      // One picture plan at the frame, one at its distinct shutter sample.
      assert.deepEqual(counts, [2, 2, 2, 2]);
    } finally {
      restoreDrawPlacement(placement);
      disposeDrawBeauty(loaded.beauty);
    }
  });

  test("preserves each recorded surface when the edit, drawing and strand binding share one mesh", async () => {
    const { gl, scene, camera, body } = harness();
    readback(gl);
    const paint = AutoMovieRenderMaterial.build({
      ...createModel(null).materials[0]!,
      illustration: { hatch: { spacing: 1, angleDeg: 0, coverage: 0.5 } },
    });
    body.material = [paint, paint];
    const uv = body.geometry.getAttribute("uv");
    const edit = createTestProduction([
      { shot: "first", duration: 1, dissolve: 0.5 },
      { shot: "last", duration: 1 },
    ]);
    // Read the full film independently of the clock projection used by drawing.
    function sample(seconds: number) {
      const reading = edit.read(seconds);
      assert.ok(reading.success);
      const { live, shown, picture } = reading.value;
      assert.ok(picture.type === "blend" || picture.type === "play");
      const layers = picture.type === "blend" ? [picture.outgoing, picture.incoming] : [picture];
      return {
        live: layers.find(({ entryId }) => entryId === live)!.view.shotId,
        shown: layers.find(({ entryId }) => entryId === shown)!.view.shotId,
        layers: layers.map(({ view }) => [view.shotId, view.shotSecond]),
      };
    }
    assert.deepEqual([0.5, 1.125, 1.25].map(sample), [
      { live: "first", shown: "first", layers: [["first", 0.5]] },
      { live: "last", shown: "first", layers: [["first", 1.125], ["last", 0.125]] },
      { live: "last", shown: "last", layers: [["first", 1.25], ["last", 0.25]] },
    ]);
    async function show(shot: string): Promise<void> {
      if (shot === "first") {
        body.name = "frame";
        body.geometry.setAttribute("uv", uv);
      } else {
        assert.equal(shot, "last");
        body.name = "plank";
        body.geometry.deleteAttribute("uv");
      }
    }
    AutoMovieRenderStyle.bind(scene, { ...STYLE, line: null });
    setDrawFault(scene, { code: "texture-missing", about: "sky", message: "No sky." });
    const placement = createDrawPlacement("dissolve", {
      scene, camera, durationSeconds: 2, fps: 24, width: 500, height: 500,
      production: edit, seek: (at) => show(sample(at).live), seekShot: show,
      inspectPlaced: (sample) => ({
        scope: "panel", time: sample.time, ...AutoMovieRenderInspection.observePlacedScene(sample),
      }),
      dispose: () => {},
    }, gl);
    const names: string[] = [];
    let interrupt = false;
    const loaded: ILoaded = {
      name: "dissolve", scene: placement.scene, placement, renderer: gl,
      rasterSize: new THREE.Vector2(), inspection: createDrawInspection(),
      beauty: createDrawBeauty(gl), queue: Promise.resolve(undefined), packedBuffers: [],
      resolveView: prepareInspectionCameraViewResolver(),
      resolvePreparedView: prepareInspectionCameraViewResolver(),
      port: {
        draw: (props) => {
          names.push(body.name);
          AutoMovieRenderStyle.draw(gl, scene, props.camera);
          if (interrupt) throw new Error("interrupted draw");
        },
        plate: () => { throw new Error("Unexpected plate"); },
        sample: async ({ seek, seconds }) => { await seek(seconds); return undefined; },
        hold: () => {}, composite: () => {},
      },
    };
    async function at(seconds: number, silent: boolean = false) {
      const { metadata } = await drawCallParts(loaded, {
        seconds, view: "film", request: parseInspectionRequest(() => undefined),
        frame: [], width: 500, height: 500, supersample: 1, scale: 1,
        ...(silent && { omitInspectionDiagnostics: true as const }),
      });
      return metadata.diagnostics?.findings.map(({ code, paths }) => [code, ...paths]);
    }
    try {
      const held = await at(1.125);
      const shown = await at(1.25);
      const silent = await at(1.125, true);
      interrupt = true;
      await assert.rejects(() => at(1.125), /interrupted draw/u);
      interrupt = false;
      const clean = await at(0.5);
      assert.deepEqual(names, ["plank", "frame", "frame", "plank", "plank", "frame", "plank", "frame"]);
      AutoMovieRenderStyle.bind(scene, null);
      const binding = bindStrands(body);
      const strand = await at(0.5).finally(binding.dispose);
      const released = await at(0.5);
      assert.deepEqual(names.slice(8), ["frame", "frame"]);
      const lasting = ["texture-missing", "scene"];
      const hatch = ["cartoon-hatch-uv", "plank"];
      assert.deepEqual([held, shown, silent, clean, strand, released], [
        [lasting, hatch], [lasting, hatch], undefined, [lasting],
        [lasting, ["strand-offsets", "frame"]], [lasting],
      ]);
    } finally {
      restoreDrawPlacement(placement);
      disposeDrawBeauty(loaded.beauty);
      paint.dispose();
    }
  });

  test.each([false, true])("reports hatch and crop faults on their own draw with attached camera %s", async (attached) => {
    const { gl, scene, camera, body, draws } = harness();
    if (attached) scene.add(camera);
    camera.setViewOffset(2000, 2000, 501, 137, 500, 500);
    body.name = "board";
    const paint = AutoMovieRenderMaterial.build({
      ...createModel(null).materials[0]!,
      illustration: { hatch: { spacing: 1, angleDeg: 0, coverage: 0.5 } },
    });
    body.material = [paint, paint];
    const uv = body.geometry.getAttribute("uv");
    const device = readback(gl);
    let observations = 0;
    const placement = createDrawPlacement("board", {
      scene, camera, durationSeconds: 1, fps: 4, width: 500, height: 500,
      seek: async () => {}, dispose: () => {},
      inspectPlaced: (sample) => {
        ++observations;
        return { scope: "sheet", time: sample.time, ...AutoMovieRenderInspection.observePlacedScene(sample) };
      },
    }, gl, true);
    const unexpected = (): never => { throw new Error("Unexpected extra draw"); };
    const loaded: ILoaded = {
      name: "board", scene: placement.scene, placement, renderer: gl,
      rasterSize: new THREE.Vector2(), inspection: createDrawInspection(),
      beauty: createDrawBeauty(gl), queue: Promise.resolve(undefined), packedBuffers: [],
      resolveView: prepareInspectionCameraViewResolver(),
      resolvePreparedView: prepareInspectionCameraViewResolver(),
      port: {
        draw: (props) => AutoMovieRenderStyle.draw(gl, scene, props.camera),
        plate: unexpected, sample: unexpected, hold: unexpected, composite: unexpected,
      },
    };
    try {
      const packets = [];
      for (const frame of [0, 1, 2, 3]) {
        if (frame === 1) body.geometry.setAttribute("uv", uv);
        else body.geometry.deleteAttribute("uv");
        AutoMovieRenderStyle.bind(scene, frame === 3 ? null : STYLE);
        device.maxTextureSize = frame % 2 ? 2000 : 500;
        const { metadata } = await drawCallParts(loaded, {
          seconds: frame / 4, view: "film", request: parseInspectionRequest(() => undefined),
          frame: [], width: 500, height: 500, supersample: 1, scale: 1,
        });
        packets.push(metadata.diagnostics!);
      }
      assert.equal(observations, 4);
      assert.equal(draws.length, 7);
      assert.deepEqual(packets.map(({ time }) => time.outputFrame), [0, 1, 2, 3]);
      const problems = ["cartoon-hatch-uv", "cartoon-tile-limited"];
      assert.deepEqual(packets.map(({ findings }) => findings.map(({ code }) => code)),
        [problems, [], problems, []]);
      for (const { findings, coverage } of packets) {
        assert.deepEqual(coverage.filter(({ check }) => check === "drawing").map(({ key }) => key),
          findings.map(({ key }) => key));
        for (const finding of findings) {
          assert.equal(finding.blocks, false);
          if (finding.code === "cartoon-hatch-uv") assert.deepEqual(finding.paths, ["board"]);
          else {
            assert.deepEqual(finding.paths, ["camera"]);
            assert.equal(finding.category, "warning");
          }
        }
      }
    } finally {
      restoreDrawPlacement(placement);
      disposeDrawBeauty(loaded.beauty);
      paint.dispose();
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
    for (const part of ["cartoonHalf", "cartoonSide"]) assert.ok(shared.fragmentShader.includes(part), part);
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
