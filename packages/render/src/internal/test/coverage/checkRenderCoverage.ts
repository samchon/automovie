import type { IAutoMovieMaterial, IAutoMovieLightShadow, IAutoMovieModel, IAutoMovieTransform } from "@automovie/interface";
import { bindFormationCycle } from "../../formation-instancing/bindFormationCycle";
import { readFormationCycleDeformation } from "../../formation-instancing/readFormationCycleDeformation";
import { AutoMovieRenderMaterial } from "../../../scene/material/AutoMovieRenderMaterial";
import { AutoMovieRenderSceneShadow } from "../../../scene/lighting/AutoMovieRenderSceneShadow";
import { AutoMovieRenderPreparedModel } from "../../../scene/mesh/AutoMovieRenderPreparedModel";
import { AutoMovieRenderFormationCycle } from "../../../scene/formation/AutoMovieRenderFormationCycle";
import * as THREE from "three";

import { buildLight } from "../../environment-lighting/buildLight";
import { applySceneLightState } from "../../environment-lighting/applySceneLightState";
import { createFilmIndirectStage } from "../../film-compositing/createFilmIndirectStage";
import { disposeFilmIndirectStage } from "../../film-compositing/disposeFilmIndirectStage";
import { drawFilmIndirectPass } from "../../film-compositing/drawFilmIndirectPass";
import { FILM_RESPONSE_SHADERS } from "../../film-compositing/FILM_RESPONSE_SHADERS";
import type { IFilmIndirectStage } from "../../film-compositing/IFilmIndirectStage";
import { occludeFilmIndirectStage } from "../../film-compositing/occludeFilmIndirectStage";
import type { IPrimaryFailure } from "../../render-modes/IPrimaryFailure";
import { exactPaletteMaterial } from "../../formation-instancing/exactPaletteMaterial";
import type { PosedSkinnedMesh } from "../../skeletal-pose/PosedSkinnedMesh";
import { checkFilmRestoration } from "./checkFilmRestoration";
import { finishRenderCoverage } from "./finishRenderCoverage";
import { observeFilmQuad } from "./observeFilmQuad";

/** Sample interiors on either side of the UV split, away from filtered edges. */
export function checkRenderCoverage(report?: (line: string) => void): string[] {
  const errors: string[] = [];
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setSize(64, 64, false);
  renderer.setClearColor(0, 0);
  renderer.shadowMap.type = THREE.BasicShadowMap;
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(64, 64, { depthTexture: new THREE.DepthTexture(64, 64) });
  const copiedDepth: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(64, 64, {
    type: THREE.HalfFloatType, depthBuffer: false,
  });
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.set(8, 0, 4);
  const stage: IFilmIndirectStage = createFilmIndirectStage();
  // WebGL readRenderTargetPixels reads colour attachments. Copy the actual
  // depth texture into red, reusing the film quad at the same raster size.
  const depthCopy: THREE.RawShaderMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: FILM_RESPONSE_SHADERS.vertex,
    // Raw shaders default to lowp samplers. Preserve depth until FP16 storage.
    fragmentShader: "precision highp sampler2D;\n" + FILM_RESPONSE_SHADERS.downsample,
    uniforms: { tSource: { value: null } },
    depthTest: false,
    depthWrite: false,
  });
  const variants: WeakSet<THREE.MeshNormalMaterial> = new WeakSet();
  let created: number = 0;
  let released: number = 0;
  const scene = new THREE.Scene();
  const plane = new THREE.PlaneGeometry(2, 2);
  const texture = new THREE.DataTexture(new Uint8Array([255,255,255,153,255,255,255,255]), 2, 1);
  texture.needsUpdate = true;
  texture.wrapS = THREE.RepeatWrapping;
  const identity: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const definition: IAutoMovieMaterial = {
    id: "mask", name: null, baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
    opacity: 0.75, metallic: 0, roughness: 0, alphaMode: "mask", alphaCutoff: 0.5,
    doubleSided: true, emissive: { r: 1, g: 1, b: 1, a: null, hex: null },
    baseColorTexture: "card",
  };
  const mask = AutoMovieRenderMaterial.build(definition, () => texture);
  const equality = AutoMovieRenderMaterial.build({ ...definition, baseColorTexture: null, opacity: 0.5 });
  const card = new THREE.Mesh(plane, mask);
  card.position.x = 8;
  const receiver = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshLambertMaterial());
  receiver.position.set(8, 0, -0.15);
  receiver.receiveShadow = true;
  const defaults: IAutoMovieLightShadow = {
    mapSize: 128, bias: 0, normalBias: 0, near: 0.1, far: 10,
  };
  const shadow: IAutoMovieLightShadow = {
    ...defaults,
    directional: { anchor: { x: 8, y: 0, z: 3 }, left: -2, right: 2, bottom: -2, top: 2 },
  };
  const sun = { id: "sun", type: "directional" as const, intensity: 3, color: definition.baseColor,
    transform: identity, castShadow: true, shadow };
  const directional = buildLight(sun) as THREE.DirectionalLight;
  const spot = new THREE.SpotLight(0xffffff, 30, 9, Math.PI / 4);
  const point = new THREE.PointLight(0xffffff, 30, 9);
  for (const light of [spot, point]) {
    light.position.set(8, 0, 3);
    light.castShadow = true;
    light.shadow.mapSize.set(128, 128);
    light.shadow.camera.near = 0.1;
  }
  spot.target.position.set(8, 0, 0);
  spot.target.updateMatrixWorld();
  const lights = [directional, spot, point];
  const carrier: THREE.Group = new THREE.Group();
  carrier.add(directional);
  const maps: Set<THREE.RenderTarget> = new Set();
  let retired: number = 0;
  function pixel(x: number): number[] {
    const rgba = new Uint8Array(4);
    renderer.readRenderTargetPixels(target, x, 32, 1, 1, rgba);
    return Array.from(rgba);
  }
  function check(label: string, actual: boolean[], expected: boolean[]): void {
    if (actual.some((value: boolean, index: number): boolean => value !== expected[index]))
      errors.push(label + " got " + actual.join(",") + " expected " + expected.join(","));
  }
  const xs: number[] = [16, 48];
  function component(source: THREE.WebGLRenderTarget, channel: number): number[] {
    const rgba: Uint16Array = new Uint16Array(4);
    return xs.map((x: number): number => {
      renderer.readRenderTargetPixels(source, x, 32, 1, 1, rgba);
      return THREE.DataUtils.fromHalfFloat(rgba[channel]!);
    });
  }
  function depthOf(source: THREE.WebGLRenderTarget): number[] {
    if (source.depthTexture === null) throw new Error("Missing depth attachment");
    depthCopy.uniforms.tSource!.value = source.depthTexture;
    const prior: THREE.RawShaderMaterial = stage.quad.material;
    const destination: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
    const clear: boolean = renderer.autoClear;
    try {
      renderer.autoClear = true;
      drawFilmIndirectPass(stage, renderer, depthCopy, copiedDepth);
      return component(copiedDepth, 0);
    } finally {
      stage.quad.material = prior;
      renderer.setRenderTarget(destination);
      renderer.autoClear = clear;
    }
  }
  function observeVariants(): void {
    for (const variant of stage.normalVariants.values()) {
        if (variants.has(variant)) continue;
        variants.add(variant);
        ++created;
        let disposed: boolean = false;
        variant.addEventListener("dispose", (): void => {
          if (disposed) errors.push("film variant disposed twice");
          disposed = true;
          ++released;
        });
      }
  }
  function resources(label: string): number[] {
    const live: number = created - released;
    const { geometries, textures }: THREE.WebGLInfo["memory"] = renderer.info.memory;
    const programs: number = renderer.info.programs!.length;
    report?.(label + " " + JSON.stringify({ programs, geometries, textures, live, released, maps: maps.size, retired }));
    return [programs, geometries, textures, live, released, maps.size, retired];
  }
  function verifyStageLifetime(): void {
    // The beauty draw already owns the scene, mask map and destination. Only
    // this temporary film stage allocates between these two measurements.
    const baseline: number[] = resources("before isolated stage");
    const isolated: IFilmIndirectStage = createFilmIndirectStage();
    const gl: WebGLRenderingContext | WebGL2RenderingContext = renderer.getContext();
    if (!("isVertexArray" in gl)) throw new Error("The film lifetime check requires WebGL2");
    const quad = observeFilmQuad(gl, isolated.quad.geometry, errors, report);
    isolated.quad.onAfterRender = quad.draw;
    const buffers: Set<WebGLFramebuffer> = new Set();
    const attachments: Set<WebGLTexture> = new Set();
    const before: THREE.Scene["onBeforeRender"] = scene.onBeforeRender;
    let observed: number = 0;
    let disposedMasks: number = 0;
    // Observe the actual normal, horizon and blur destinations at submission.
    // Binding an unused target just for inspection could allocate it here.
    function recordDestination(): void {
      const buffer: WebGLFramebuffer | null = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      if (buffer === null || !gl.isFramebuffer(buffer) ||
          gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        errors.push("missing or incomplete isolated film framebuffer");
        return;
      }
      buffers.add(buffer);
      // All three passes own a colour texture. Only the normal target owns depth.
      recordTexture(gl.COLOR_ATTACHMENT0);
      if (renderer.getRenderTarget() === isolated.targets?.normal) recordTexture(gl.DEPTH_ATTACHMENT);
    }
    function recordTexture(attachment: number): void {
      const kind: number = gl.getFramebufferAttachmentParameter(
        gl.FRAMEBUFFER, attachment, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE,
      );
      const handle: WebGLTexture | null = kind === gl.TEXTURE
        ? gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER, attachment, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME)
        : null;
      if (handle === null || !gl.isTexture(handle))
        errors.push("missing isolated film texture at attachment " + attachment);
      else attachments.add(handle);
    }
    scene.onBeforeRender = recordDestination;
    isolated.frame.onBeforeRender = recordDestination;
    try {
      occludeFilmIndirectStage(isolated, renderer, scene, camera, { radius: 0.2 },
        { width: 64, height: 64, sample: 0 });
      resources("isolated stage");
    } finally {
      scene.onBeforeRender = before;
      for (const variant of isolated.normalVariants.values()) {
          ++observed;
          variant.addEventListener("dispose", (): void => { ++disposedMasks; });
        }
      disposeFilmIndirectStage(isolated);
    }
    quad.retired();
    const retained: number = [...buffers].filter((buffer: WebGLFramebuffer): boolean =>
      gl.isFramebuffer(buffer)).length;
    const liveTextures: number = [...attachments].filter((texture) => gl.isTexture(texture)).length;
    report?.("isolated lifetime " + JSON.stringify({
      observed, disposedMasks, framebuffers: buffers.size, retained, textures: attachments.size, liveTextures,
    }));
    if (observed !== 1 || disposedMasks !== observed)
      errors.push("isolated mask variant allocation or retirement mismatch");
    if (buffers.size !== 3 || retained !== 0 || gl.isContextLost())
      errors.push("isolated film framebuffer allocation or retirement mismatch");
    if (attachments.size !== 4 || liveTextures !== 0)
      errors.push("isolated film texture allocation or retirement mismatch");
    const disposed: number[] = resources("isolated stage disposed");
    if (disposed.some((count: number, index: number): boolean => count !== baseline[index]))
      errors.push("film stage retained WebGL resources after disposal");
  }
  function shadowPixels(label: string, expected: boolean[]): void {
    const red: number[] = xs.map((x: number): number => pixel(x)[0]!);
    report?.(label + " receiver red " + red.join(","));
    check(label, red.map((value: number): boolean => value === 0), expected);
  }
  function coverage(
    label: string,
    root: THREE.Object3D,
    sources: THREE.Material[],
    expected: boolean[],
    samples: number = 1,
  ): void {
    scene.clear();
    scene.add(root);
    AutoMovieRenderSceneShadow.applyParticipation(root);
    renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const beauty: number[] = xs.map((x: number): number => pixel(x)[0]!);
    if (label === "mask") verifyStageLifetime();
    const beautyDepth: number[] = depthOf(target);
    check(label + " beauty", beauty.map((value: number): boolean => value > 0), expected);
    for (let sample: number = 0; sample < samples; ++sample) {
      occludeFilmIndirectStage(stage, renderer, scene, camera, { radius: 0.2 },
        { width: 64, height: 64, sample });
      observeVariants();
    }
    const normal: number[] = component(stage.targets!.normal, 2);
    check(label + " film", normal.map((value: number): boolean => value > 0.5), expected);
    const depth: number[] = depthOf(stage.targets!.normal);
    report?.(label + " " + JSON.stringify({ beauty, normal, beautyDepth, depth, expected }));
    // Cleared depth is 1. Every card is strictly between the clip planes.
    check(label + " depth", depth.map((value: number): boolean => value < 1), expected);
    if (depth.some((value: number, index: number): boolean => value !== beautyDepth[index] || value <= 0 || value > 1))
      errors.push(label + " film and beauty depth disagree or are invalid");
    if (root === card) {
      // The plane is 4 m from the orthographic camera. Binary16 spacing is
      // 2^-13 across this depth's [1/8, 1/4) binade.
      const reference: number = (4 - camera.near) / (camera.far - camera.near);
      if (depth.some((value: number, index: number): boolean =>
        expected[index] && Math.abs(value - reference) > 2 ** -13))
        errors.push(label + " incorrect projected depth");
    }
    scene.add(receiver);
    renderer.shadowMap.enabled = true;
    for (const source of sources) {
      source.colorWrite = false;
      source.depthWrite = false;
    }
    for (const light of lights) {
      const parent: THREE.Object3D = light === directional ? carrier : light;
      scene.add(parent);
      renderer.render(scene, camera);
      const map: THREE.RenderTarget | null = light.shadow.map;
      if (map === null || map.width !== 128 || map.height !== 128)
        errors.push(label + " incorrect " + light.type + " shadow target");
      else if (!maps.has(map)) {
        maps.add(map);
        let disposed: boolean = false;
        map.addEventListener("dispose", (): void => {
          if (disposed) errors.push(light.type + " shadow target disposed twice");
          disposed = true;
          ++retired;
        });
      }
      shadowPixels(label + " " + light.type, expected);
      if (light === directional && label === "mask") {
        const anchor: THREE.Vector3 = new THREE.Vector3(8, 0, 3);
        function checkAim(): void {
          const world: THREE.Vector3 = directional.getWorldPosition(new THREE.Vector3());
          const aim: THREE.Vector3 = directional.target.getWorldPosition(new THREE.Vector3()).sub(world);
          if (!world.equals(anchor) || !aim.equals(new THREE.Vector3(0, 0, -1)))
            errors.push("directional position or aim changed");
        }
        checkAim();
        carrier.position.x = 3;
        renderer.render(scene, camera);
        checkAim();
        shadowPixels("moving parent", expected);
        carrier.position.x = 0;
        applySceneLightState(directional, { ...sun, shadow: defaults });
        renderer.render(scene, camera);
        shadowPixels("omitted bounds", [false, false]);
        const projection: THREE.OrthographicCamera = directional.shadow.camera;
        if (projection.left !== -5 || projection.right !== 5 || projection.bottom !== -5 || projection.top !== 5)
          errors.push("default directional projection not restored");
        carrier.position.copy(anchor);
        renderer.render(scene, camera);
        shadowPixels("omitted bounds inside", expected);
        checkAim();
        carrier.position.set(0, 0, 0);
        applySceneLightState(directional, { ...sun, shadow: { ...shadow, directional: {
          ...shadow.directional!, anchor: identity.translation,
        } } });
        renderer.render(scene, camera);
        shadowPixels("outside bounds", [false, false]);
        applySceneLightState(directional, sun);
        camera.position.y = 0.1;
        renderer.render(scene, camera);
        camera.position.y = 0;
        if (directional.shadow.map !== map || map?.width !== 128 || map.height !== 128)
          errors.push("directional map reallocated");
        shadowPixels("fixed anchor", expected);
      }
      scene.remove(parent);
    }
    for (const source of sources) {
      source.colorWrite = true;
      source.depthWrite = true;
    }
    scene.clear();
    renderer.shadowMap.enabled = false;
  }
  let primary: IPrimaryFailure | undefined;
  try {
    report?.("Three r" + THREE.REVISION + " 64x64 samples (16,32) and (48,32), beauty red UNORM8, depth red and normal blue FP16");
    coverage("mask", card, [mask], [false, true]);
    texture.offset.x = 0.5;
    coverage("transformed", card, [mask], [true, false]);
    texture.offset.x = 0;
    const before: number[] = resources("before repeat");
    coverage("repeated", card, [mask], [false, true]);
    const after: number[] = resources("after repeat");
    if (after.some((value: number, index: number): boolean => before[index] !== value))
      errors.push("changed program, geometry, texture or film material count on repeat");
    const alternate: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
      { ...definition, opacity: 0.25 }, (): THREE.DataTexture => texture,
    );
    const alternateCard: THREE.Mesh = new THREE.Mesh(plane, alternate);
    alternateCard.position.x = 8;
    try {
      for (let frame: number = 0; frame < 3; ++frame) {
        coverage("layer A " + frame, card, [mask], [false, true]);
        coverage("layer B " + frame, alternateCard, [alternate], [false, false]);
        const current: number[] = resources("transition frame " + frame);
        if (current.some((value: number, index: number): boolean => after[index] !== value))
          errors.push("changed resources across matching transition layers");
      }
      // A native Three mesh can supply UV1 even though authored geometry
      // exposes UV0 only. Reverse U there to make a stale channel observable.
      const geometry: THREE.PlaneGeometry = plane.clone();
      geometry.addGroup(0, 3, 0);
      geometry.addGroup(3, 3, 1);
      const uv: THREE.BufferAttribute = geometry.getAttribute("uv").clone() as THREE.BufferAttribute;
      for (let i: number = 0; i < uv.count; ++i) uv.setX(i, 1 - uv.getX(i));
      geometry.setAttribute("uv1", uv);
      const mirrored: THREE.MeshPhysicalMaterial = mask.clone();
      const map: THREE.DataTexture = texture.clone();
      map.channel = 1;
      mirrored.map = map;
      const pair: THREE.Mesh = new THREE.Mesh(geometry, [alternate, mask]);
      const single: THREE.Mesh = new THREE.Mesh(geometry, mirrored);
      pair.position.x = 8;
      single.position.x = 8;
      try {
        let warm: number[] | undefined;
        for (let frame: number = 0; frame < 3; ++frame) {
          coverage("two masks " + frame, pair, [alternate, mask], [false, true], 3);
          coverage("UV1 " + frame, single, [mirrored], [true, false], 3);
          const current: number[] = resources("sampled transition " + frame);
          if (warm === undefined) warm = current;
          else if (current.some((value: number, index: number): boolean => warm![index] !== value))
            errors.push("changed resources across sampled layers of unequal width");
        }
      } finally {
        geometry.dispose();
        mirrored.dispose();
        map.dispose();
      }
    } finally {
      alternate.dispose();
    }
    const constant = new THREE.Mesh(plane, equality);
    constant.position.x = 8;
    coverage("equality", constant, [equality], [true, true]);
    equality.opacity = 0.25;
    coverage("opacity", constant, [equality], [false, false]);
    equality.alphaTest = 0;
    coverage("cutoff zero", constant, [equality], [true, true]);
    equality.alphaTest = 0.5;
    const grouped = new THREE.Mesh(plane, [equality, mask]);
    grouped.position.x = 8;
    plane.addGroup(0, 3, 0);
    plane.addGroup(3, 3, 1);
    coverage("groups", grouped, [mask, equality], [false, true]);
    checkFilmRestoration(stage, renderer, camera, grouped, errors, (): number[] => {
      return [
        ...component(stage.targets!.normal, 2),
        ...depthOf(stage.targets!.normal),
        ...component(stage.targets!.visibility, 0),
      ];
    }, observeVariants);
    plane.clearGroups();

    // Reverse the alpha gradient while keeping the surface and lighting fixed.
    // Three sizes each morph layer from its position attribute.
    const gradient = plane.clone();
    gradient.setAttribute("color", new THREE.Float32BufferAttribute([
      1,1,1,0, 1,1,1,1, 1,1,1,0, 1,1,1,1,
    ], 4));
    gradient.morphAttributes.position = [gradient.getAttribute("position").clone()];
    gradient.morphAttributes.color = [new THREE.Float32BufferAttribute([
      1,1,1,1, 1,1,1,0, 1,1,1,1, 1,1,1,0,
    ], 4)];
    const painted = AutoMovieRenderMaterial.build({ ...definition, baseColorTexture: null, opacity: 1 });
    painted.vertexColors = true;
    const swatch = new THREE.Mesh(gradient, painted);
    swatch.position.x = 8;
    try {
      coverage("vertex alpha", swatch, [painted], [false, true]);
      swatch.morphTargetInfluences![0] = 1;
      coverage("morphed vertex alpha", swatch, [painted], [true, false]);
    } finally {
      gradient.dispose();
      painted.dispose();
    }

    const model: IAutoMovieModel = {
      id: "posed", name: null, origin: "generated", asset: null, body: null, materials: [definition],
      parts: [{
        id: "leaf", name: null, transform: null, material: "mask", attachedBone: null,
        geometry: { type: "mesh", mesh: {
          positions: [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
          normals: [0,0,1, 0,0,1, 0,0,1, 0,0,1],
          uvs: [0,0, 1,0, 1,1, 0,1], indices: [0,1,2, 0,2,3],
          targets: [{
            name: "slide", indices: [0, 1, 2, 3],
            positions: [0.75,0,0, 0.75,0,0, 0.75,0,0, 0.75,0,0], normals: null,
          }, { name: "corner", indices: [2], positions: [-0.05, 0, 0], normals: [0,0,0] }],
          skin: { method: "dual-quaternion", influences: 8, joints: ["hips","spine"],
            boneIndices: Uint16Array.from({ length: 32 }, (_, i) => i % 8 < 4 ? 0 : 1),
            weights: new Float32Array(32).fill(0.125),
          },
        } },
      }],
      skeleton: { id: "rig", bones: [
        { bone: "hips", parent: null, rest: identity, constraint: null },
        { bone: "spine", parent: "hips", rest: identity, constraint: null },
      ] },
    };
    const prepared = AutoMovieRenderPreparedModel.prepare(model, () => texture);
    const instance = prepared.instantiate();
    try {
      const placement = { ...identity, translation: { x: 8, y: 0, z: 0 } };
      instance.model.object.position.copy(placement.translation);
      const body = instance.model.parts.get("leaf") as PosedSkinnedMesh;
      const materials = [body.material].flat();
      // Pixel centres are -0.484375 and 0.515625 relative to the card.
      // Bank two carries half the translation. The opaque half moves from
      // [0, 1] to [-0.75, 0.25], then the morph moves it back.
      coverage("skin rest", instance.model.object, materials, [false, true]);
      const spine = instance.model.bones.get("spine")!;
      spine.position.x = -1.5;
      body.invalidatePose();
      coverage("second weight bank", instance.model.object, materials, [true, false]);
      body.morphTargetInfluences![0] = 1;
      body.invalidatePose();
      coverage("posed sparse", instance.model.object, materials, [false, true]);
      body.morphTargetInfluences![0] = 0;
      spine.position.x = 0;
      instance.applyPose({ skeleton: "rig", root: placement, joints: [
        { bone: "spine", flexion: 3, twist: 0, abduction: 0 },
      ] });
      body.morphTargetInfluences![1] = 1;
      body.invalidatePose();
      coverage("posed rotation", instance.model.object, materials, [false, true]);
    } finally {
      instance.dispose();
      prepared.dispose();
    }

    const rows = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0]);
    const table = new THREE.DataTexture(rows, 1, 3, THREE.RGBAFormat, THREE.FloatType);
    table.needsUpdate = true;
    const take = { gait: "walk" as const, strideMeters: 1, periodSeconds: 1, matrices: rows, texture: table };
    const cycle = {
      samples: 1, names: ["card"], active: take, fallback: take, takes: new Map([["walk", take]]),
      uniforms: {
        automovieCycleTexture: { value: table }, automovieCycleSamples: { value: 1 },
        automovieCycleRows: { value: 3 }, automovieCycleAdvance: { value: 0 }, automovieCycleTurn: { value: 0 },
      },
    };
    const crowdMaterial = mask.clone();
    const crowd = new THREE.InstancedMesh(plane, crowdMaterial, 1);
    crowd.setMatrixAt(0, new THREE.Matrix4().makeTranslation(8, 0, 0));
    plane.setAttribute("automoviePhase", new THREE.InstancedBufferAttribute(new Float32Array([0]), 1));
    plane.setAttribute("automoviePart", new THREE.Float32BufferAttribute([0,0,0,0], 1));
    bindFormationCycle(crowd, cycle);
    readFormationCycleDeformation(cycle).install(crowdMaterial);
    const shadows = AutoMovieRenderFormationCycle.createFormationCycleShadowMaterials(cycle, [crowdMaterial]);
    crowd.customDepthMaterial = shadows.depth;
    crowd.customDistanceMaterial = shadows.distance;
    crowd.onBeforeShadow = (_renderer, _scene, _camera, _shadowCamera, _geometry, depth): void =>
      shadows.beforeDraw(depth, crowdMaterial);
    try {
      coverage("formation", crowd, [crowdMaterial], [false, true]);
      rows[3] = -0.75;
      table.needsUpdate = true;
      coverage("formation translated", crowd, [crowdMaterial], [true, false]);
    } finally {
      shadows.dispose();
      table.dispose();
      crowdMaterial.dispose();
      crowd.dispose();
    }

    // The same WebGL program must never serve two different fragment sources.
    const first = new THREE.MeshBasicMaterial();
    const second = new THREE.MeshBasicMaterial();
    const third = new THREE.MeshBasicMaterial();
    const shared = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()] as const;
    function tint(material: THREE.Material, key: string, rgb: string, revision?: string): void {
      AutoMovieRenderMaterial.addShaderPatch(material, {
        key, ...(revision === undefined ? {} : { revision }),
        apply(shader): void {
          shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
            "outgoingLight = vec3(" + rgb + ");\n#include <opaque_fragment>");
        },
      });
    }
    function draw(material: THREE.Material): number[] {
      scene.clear();
      const sample = new THREE.Mesh(plane, material);
      sample.position.x = 8;
      scene.add(sample);
      renderer.render(scene, camera);
      return pixel(32).slice(0, 3);
    }
    try {
      tint(first, "a+b", "1.,0.,0.");
      tint(second, "a", "0.,1.,0.");
      AutoMovieRenderMaterial.addShaderPatch(second, { key: "b", apply(): void {} });
      for (const material of [first, second, second, first]) {
        const rgb = draw(material);
        report?.((material === first ? "single" : "split") + " patch RGB " + rgb.join(","));
        if (rgb[material === first ? 0 : 1] !== 255 || rgb[material === first ? 1 : 0] !== 0)
          errors.push("aliased material " + rgb.join(","));
      }
      draw(third);
      tint(third, "late", "0.,0.,1.", "blue");
      if (draw(third)[0] !== 0) errors.push("late patch ignored");
      tint(third, "late", "1.,0.,0.", "red");
      if (draw(third)[2] !== 0) errors.push("revision ignored");
      function uniform(material: THREE.Material, amount: number, name: string = "uCover"): void {
        AutoMovieRenderMaterial.addShaderPatch(material, {
          key: "shared",
          revision: name,
          apply(shader): void {
            shader.uniforms[name] = { value: amount };
            shader.fragmentShader = "uniform float " + name + ";\n" + shader.fragmentShader.replace(
              "#include <opaque_fragment>",
              "outgoingLight = vec3(" + name + ");\n#include <opaque_fragment>",
            );
          },
        });
      }
      uniform(shared[0], 0);
      uniform(shared[1], 1);
      if (draw(shared[0])[0] !== 0) errors.push("initial uniform");
      const programs = renderer.info.programs!.length;
      if (draw(shared[1])[0] !== 255 || draw(shared[0])[0] !== 0)
        errors.push("cross-material uniform leak");
      uniform(shared[0], 1);
      if (draw(shared[0])[0] !== 255 || renderer.info.programs!.length !== programs)
        errors.push("cached uniform replacement");
      uniform(shared[0], 1, "uAlternate");
      if (draw(shared[0])[0] !== 255) errors.push("alternate uniform");
      const switched = renderer.info.programs!.length;
      uniform(shared[0], 0);
      if (draw(shared[0])[0] !== 0 || renderer.info.programs!.length !== switched)
        errors.push("cached revision retained the wrong uniform table");
    } finally {
      first.dispose();
      second.dispose();
      third.dispose();
      for (const material of shared) material.dispose();
    }
    scene.background = new THREE.Color(1, 1, 1);
    const green = new THREE.DataTexture(new Uint8Array([0,0,0,255, 0,255,0,255]), 2, 1);
    green.needsUpdate = true;
    const clear: IAutoMovieMaterial = {
      ...definition, emissive: null, baseColorTexture: null, opacity: 1, alphaMode: "opaque",
      transmission: 1, specularIntensity: 0, ior: 1, thickness: 0.02, thicknessTexture: "depth",
    };
    const white = AutoMovieRenderMaterial.build(clear, () => green);
    const glass = AutoMovieRenderMaterial.build({
      ...clear,
      volumeAttenuation: { color: { r: 0, g: 0.5, b: 1, a: null, hex: null }, distance: 0.02 },
    }, () => green);
    const palette = exactPaletteMaterial(glass, true);
    const pane = new THREE.InstancedMesh(plane, palette, 1);
    pane.setMatrixAt(0, new THREE.Matrix4().makeTranslation(8, 0, 0));
    try {
      const clearCenter: number[] = draw(white);
      const clearSides: number[][] = xs.map(pixel);
      report?.("omitted attenuation " + JSON.stringify({ clearCenter, clearSides }));
      if (clearCenter.some((channel: number): boolean => channel < 253) ||
          clearSides.some((side: number[]): boolean => side.slice(0, 3).some((channel: number): boolean => channel < 253)))
        errors.push("clear medium");
      scene.clear();
      scene.add(pane);
      renderer.render(scene, camera);
      const clearPixel = pixel(16);
      const tintedPixel = pixel(48);
      report?.("instanced volume " + clearPixel.join(",") + "/" + tintedPixel.join(","));
      if (clearPixel.slice(0, 3).some((v) => v < 253) || tintedPixel[0]! > 2 ||
          Math.abs(tintedPixel[1]! - 128) > 2 || tintedPixel[2]! < 253)
        errors.push("instanced volume " + clearPixel.join(",") + "/" + tintedPixel.join(","));
      for (const [length, expected] of [[0.02, 128], [0.04, 64]] as const) {
        glass.thickness = length;
        draw(glass);
        const zero = pixel(16);
        const through = pixel(48);
        report?.("volume " + length + " m " + zero.join(",") + "/" + through.join(","));
        // Allow two 8-bit steps for the half-float transmission target and final conversion.
        if (zero.slice(0, 3).some((v) => v < 253) || through[0]! > 2 ||
            Math.abs(through[1]! - expected) > 2 || through[2]! < 253)
          errors.push("volume " + length + " " + zero.join(",") + "/" + through.join(","));
      }
    } finally {
      pane.dispose();
      palette.dispose();
      glass.dispose();
      white.dispose();
      green.dispose();
    }
    const gl = renderer.getContext();
    if (gl.getError() !== gl.NO_ERROR) errors.push("WebGL error");
  } catch (error) {
    primary = { error };
  }
  const cleanup: Array<() => void> = [
    (): void => { resources("before disposal"); },
    (): void => renderer.setRenderTarget(null),
    (): void => copiedDepth.dispose(),
    (): void => depthCopy.dispose(),
    (): void => disposeFilmIndirectStage(stage),
    (): void => {
      if (released !== created) errors.push("unreleased film variants");
      scene.clear();
      scene.add(...lights);
      AutoMovieRenderSceneShadow.resetTargets(scene, renderer);
    },
    ...lights.map((light: typeof lights[number]): (() => void) => (): void => light.dispose()),
    (): void => plane.dispose(),
    (): void => mask.dispose(),
    (): void => texture.dispose(),
    (): void => equality.dispose(),
    (): void => receiver.geometry.dispose(),
    (): void => receiver.material.dispose(),
    (): void => target.depthTexture?.dispose(),
    (): void => target.dispose(),
    (): void => {
      if (maps.size !== lights.length || retired !== maps.size)
        errors.push("shadow target allocation or retirement mismatch");
      resources("after disposal");
      const context: WebGLRenderingContext | WebGL2RenderingContext = renderer.getContext();
      if (context.getError() !== context.NO_ERROR) errors.push("WebGL disposal error");
    },
    (): void => renderer.dispose(),
  ];
  finishRenderCoverage(cleanup, primary, report, errors);
  return errors;
}
