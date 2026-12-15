import type { IAutoMovieMaterial, IAutoMovieLightShadow, IAutoMovieModel, IAutoMovieTransform } from "@automovie/interface";
import { AutoMovieRenderMaterial } from "../../../../packages/render/src/scene/material/AutoMovieRenderMaterial";
import { AutoMovieRenderSceneShadow } from "../../../../packages/render/src/scene/lighting/AutoMovieRenderSceneShadow";
import { AutoMovieRenderPreparedModel } from "../../../../packages/render/src/scene/mesh/AutoMovieRenderPreparedModel";
import { AutoMovieRenderFormationCycle } from "../../../../packages/render/src/scene/formation/AutoMovieRenderFormationCycle";
import * as THREE from "three";

import { buildLight } from "../../../../packages/render/src/internal/environment-lighting/buildLight";
import { applySceneLightState } from "../../../../packages/render/src/internal/environment-lighting/applySceneLightState";
import { createFilmIndirectStage } from "../../../../packages/render/src/internal/film-compositing/createFilmIndirectStage";
import { disposeFilmIndirectStage } from "../../../../packages/render/src/internal/film-compositing/disposeFilmIndirectStage";
import { occludeFilmIndirectStage } from "../../../../packages/render/src/internal/film-compositing/occludeFilmIndirectStage";
import { exactPaletteMaterial } from "../../../../packages/render/src/internal/formation-instancing/exactPaletteMaterial";
import type { PosedSkinnedMesh } from "../../../../packages/render/src/internal/skeletal-pose/PosedSkinnedMesh";

/** Sample interiors on either side of the UV split, away from filtered edges. */
export function checkRenderCoverage(): string[] {
  const errors: string[] = [];
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.setSize(64, 64, false);
  renderer.setClearColor(0, 0);
  renderer.shadowMap.type = THREE.BasicShadowMap;
  const target = new THREE.WebGLRenderTarget(64, 64);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.set(8, 0, 4);
  const stage = createFilmIndirectStage();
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
  const shadow: IAutoMovieLightShadow = {
    mapSize: 128, bias: 0, normalBias: 0, near: 0.1, far: 10,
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
  function coverage(label: string, root: THREE.Object3D, sources: THREE.Material[], expected: boolean[]): void {
    scene.clear();
    scene.add(root);
    AutoMovieRenderSceneShadow.applyParticipation(root);
    renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    check(label + " beauty", xs.map((x) => pixel(x)[0]! > 0), expected);
    occludeFilmIndirectStage(stage, renderer, scene, camera, { radius: 0.2 },
      { width: 64, height: 64, sample: 0 });
    check(label + " film", xs.map((x) => {
      const rgba = new Uint16Array(4);
      renderer.readRenderTargetPixels(stage.targets!.normal, x, 32, 1, 1, rgba);
      return THREE.DataUtils.fromHalfFloat(rgba[2]!) > 0.5;
    }), expected);
    scene.add(receiver);
    renderer.shadowMap.enabled = true;
    for (const source of sources) {
      source.colorWrite = false;
      source.depthWrite = false;
    }
    for (const light of lights) {
      scene.add(light);
      renderer.render(scene, camera);
      check(label + " " + light.type, xs.map((x) => pixel(x)[0] === 0), expected);
      if (light === directional && label === "mask") {
        const map = directional.shadow.map;
        applySceneLightState(directional, { ...sun, shadow: { ...shadow, directional: {
          ...shadow.directional!, anchor: identity.translation,
        } } });
        renderer.render(scene, camera);
        check("outside bounds", xs.map((x) => pixel(x)[0] === 0), [false, false]);
        applySceneLightState(directional, sun);
        camera.position.y = 0.1;
        renderer.render(scene, camera);
        camera.position.y = 0;
        if (directional.shadow.map !== map || map?.width !== 128)
          errors.push("directional map reallocated");
        check("fixed anchor", xs.map((x) => pixel(x)[0] === 0), expected);
      }
      scene.remove(light);
    }
    for (const source of sources) {
      source.colorWrite = true;
      source.depthWrite = true;
    }
    scene.clear();
    renderer.shadowMap.enabled = false;
  }
  try {
    coverage("mask", card, [mask], [false, true]);
    texture.offset.x = 0.5;
    coverage("transformed", card, [mask], [true, false]);
    texture.offset.x = 0;
    const count = renderer.info.programs!.length;
    coverage("repeated", card, [mask], [false, true]);
    if (renderer.info.programs!.length !== count) errors.push("program growth");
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
    crowd.userData.automovieFormationCycle = cycle;
    AutoMovieRenderFormationCycle.applyFormationCycleMaterial(crowdMaterial, cycle);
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
      if (draw(white).some((channel) => channel < 253)) errors.push("clear medium");
      scene.clear();
      scene.add(pane);
      renderer.render(scene, camera);
      const clearPixel = pixel(16);
      const tintedPixel = pixel(48);
      if (clearPixel.slice(0, 3).some((v) => v < 253) || tintedPixel[0]! > 2 ||
          Math.abs(tintedPixel[1]! - 128) > 2 || tintedPixel[2]! < 253)
        errors.push("instanced volume " + clearPixel.join(",") + "/" + tintedPixel.join(","));
      for (const [length, expected] of [[0.02, 128], [0.04, 64]] as const) {
        glass.thickness = length;
        draw(glass);
        const zero = pixel(16);
        const through = pixel(48);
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
    return errors;
  } finally {
    disposeFilmIndirectStage(stage);
    for (const light of lights) light.dispose();
    plane.dispose();
    mask.dispose();
    texture.dispose();
    equality.dispose();
    receiver.geometry.dispose();
    receiver.material.dispose();
    target.dispose();
    renderer.dispose();
  }
}
