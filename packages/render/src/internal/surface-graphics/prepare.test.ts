import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieCompilerEnvironment, IAutoMovieFilmView, IAutoMovieModel, IAutoMovieModelPublication, IAutoMovieProductionReader, IAutoMovieSurfaceGraphic, IAutoMovieSurfaceGraphicLayerFootage, IAutoMovieSurfaceGraphicLayerShot, IAutoMovieSurfaceGraphicTrack, IAutoMovieTransform } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import { AutoMovieRenderFilm } from "../../film/AutoMovieRenderFilm";
import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { prepareFilmEnvironmentDrawGroups } from "../production-scheduling/prepareFilmEnvironmentDrawGroups";
import { AutoMovieRenderSurfaceGraphic } from "../../scene/material/AutoMovieRenderSurfaceGraphic";
import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPrepareSurfaceGraphicsProps } from "../../scene/material/IAutoMovieRenderPrepareSurfaceGraphicsProps";
import { surfaceGraphicNodeName } from "../semantic-mask/surfaceGraphicNodeName";
import { readSceneMedia } from "../volumetric-lighting/readSceneMedia";
import type { IAutoMovieRenderSurfaceGraphicsObject } from "../../scene/material/IAutoMovieRenderSurfaceGraphicsObject";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { bindFormationClip } from "../formation-instancing/bindFormationClip";
import { readFormationClipDeformation } from "../formation-instancing/readFormationClipDeformation";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { createTestProduction } from "../test/engine/createTestProduction";
import { createFormationClipLiteral } from "../test/render/createFormationClipLiteral";
import { drawShadowMaps } from "../test/render/drawShadowMaps";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { prepare } from "./prepare";
import { prepareScreenMediaLayer } from "./prepareScreenMediaLayer";
import { SURFACE_GRAPHIC_KEY } from "./SURFACE_GRAPHIC_KEY";

const identity: IAutoMovieTransform = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

function kiosk(width?: number): IAutoMovieModel {
  return {
    id: "kiosk",
    name: null,
    origin: "generated",
    parts: [],
    body: null,
    materials: [],
    asset: null,
    affordances: [{ id: "screen", frame: { ...identity, translation: { x: 0, y: 1, z: 0 } }, extent: null, ...(width === undefined ? {} : { width }), depth: 1 }],
  };
}

const plain: IAutoMovieSurfaceGraphic = { emission: { kind: "emissive", luminance: 100 }, background: { r: 0, g: 0, b: 0, a: null, hex: null }, layers: [] };
const fed: IAutoMovieSurfaceGraphic = { ...plain, layers: [{ kind: "feed", camera: "lobby", pixels: 32, x: 0, y: 0, width: 1, height: 1 }] };

function setup(
  keys: IAutoMovieSurfaceGraphicTrack.IKey[],
  model: IAutoMovieModel = kiosk(2),
  parts: ReadonlyMap<string, THREE.Object3D> = new Map(),
): [IAutoMovieRenderPrepareSurfaceGraphicsProps, IAutoMovieRenderModelObject] {
  const prop: IAutoMovieRenderModelObject = { object: new THREE.Group(), bones: new Map(), parts };
  for (const part of parts.values()) prop.object.add(part);
  return [
    {
      shot: { id: "test", surfaceGraphics: [{ node: "booth", surface: "screen", keys }] },
      scene: { nodes: [{ id: "booth", model: "kiosk", transform: identity, motion: null, pose: null }] },
      models: [model],
      resolveNode: (id: string): IAutoMovieRenderModelObject | undefined => (id === "booth" ? prop : undefined),
    },
    prop,
  ];
}

function keyGroups(prop: IAutoMovieRenderModelObject): THREE.Object3D[] {
  const root = prop.object.children.find((child) => child.userData[SURFACE_GRAPHIC_KEY] === true);
  assert.ok(root);
  return root.children;
}

function renderer(onRender: (target: THREE.WebGLRenderTarget | null) => void): IAutoMovieRenderFilmResponseRenderer {
  let target: THREE.WebGLRenderTarget | null = null;
  return {
    render: (): void => onRender(target),
    getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
      target = next;
    },
    toneMapping: THREE.NoToneMapping,
    toneMappingExposure: 1,
    autoClear: true,
    shadowMap: { autoUpdate: true },
  };
}

async function mounted(props: Parameters<typeof prepare>[0]): Promise<IAutoMovieRenderSurfaceGraphicsObject> {
  const prepared: Awaited<ReturnType<typeof prepare>> = await prepare(props);
  assert(prepared.success);
  return prepared.value;
}

describe("prepare", (): void => {
  test("mounts one tagged root per track at the surface frame, its keys hidden", async (): Promise<void> => {
    const [props, prop] = setup([{ time: 0, graphic: plain }, { time: 1, graphic: plain }]);
    await mounted(props);
    const [root] = prop.object.children;
    assert.ok(root !== undefined);
    assert.deepEqual(
      [root.name, root.userData[SURFACE_GRAPHIC_KEY], root.position.toArray()],
      [surfaceGraphicNodeName("booth", "screen"), true, [0, 1, 0]],
    );
    assert.deepEqual(keyGroups(prop).map((group: THREE.Object3D): boolean => group.visible), [false, false]);
  });

  test("draws a feed longer than the renderer's textures with fewer pixels, and names it", async (): Promise<void> => {
    // The face is 2 by 1, so 32 pixels of height are 64 of width.
    const [props] = setup([{ time: 0, graphic: fed }]);
    const reduced: Awaited<ReturnType<typeof prepare>> = await prepare({ ...props, capabilities: { textureEdge: 16 } });
    assert(!reduced.success && reduced.value !== null);
    assert.deepEqual(
      reduced.errors.map((error): unknown => error.path),
      ["$input.shot.surfaceGraphics[0].keys[0].graphic.layers[0].pixels"],
    );
    const sizes: number[][] = [];
    reduced.value.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: fed }] });
    reduced.value.renderFeeds(renderer((target): void => void sizes.push([target!.width, target!.height])),
      new THREE.Scene(), (): THREE.Camera => new THREE.PerspectiveCamera());
    assert.deepEqual(sizes, [[16, 8]]);
    await mounted({ ...props, capabilities: { textureEdge: 64 } });
  });

  test("mounts a surface riding an articulation on its carrier part, so it turns with the part", async (): Promise<void> => {
    // A leaf hinged at x = 1 carries a face 0.5 m further out, just above it.
    const folding: IAutoMovieModel = {
      ...kiosk(2),
      parts: [
        {
          id: "leaf",
          name: null,
          geometry: { type: "primitive", shape: { type: "box", width: 1, height: 0.02, depth: 1 } },
          material: null,
          attachedBone: null,
          transform: { ...identity, translation: { x: 1, y: 0, z: 0 } },
        },
      ],
      affordances: [
        { id: "fold", kind: "hinge", frame: { ...identity, translation: { x: 1, y: 0, z: 0 } }, extent: null, parts: ["leaf"] },
        { id: "screen", rides: "fold", frame: { ...identity, translation: { x: 1.5, y: 0.01, z: 0 } }, extent: null, width: 1, depth: 1 },
      ],
    };
    const leaf: THREE.Group = new THREE.Group();
    leaf.position.set(1, 0, 0);
    const [props, prop] = setup([{ time: 0, graphic: plain }], folding, new Map([["leaf", leaf]]));
    await mounted(props);
    const root: THREE.Object3D | undefined = leaf.children[0];
    assert.ok(root !== undefined && root.userData[SURFACE_GRAPHIC_KEY] === true);
    prop.object.updateMatrixWorld(true);
    assert.deepEqual(root.getWorldPosition(new THREE.Vector3()).toArray(), [1.5, 0.01, 0]);
    // A quarter turn about +Y takes the leaf's +X to -Z.
    leaf.rotateY(Math.PI / 2);
    prop.object.updateMatrixWorld(true);
    const turned: number[] = root.getWorldPosition(new THREE.Vector3()).toArray();
    assert.ok([1, 0.01, -0.5].every((value: number, axis: number): boolean => Math.abs(turned[axis]! - value) < 1e-12), String(turned));
  });

  test("shows the resolved graphic, and nothing with a fault for an unknown key", async (): Promise<void> => {
    const [props, prop] = setup([{ time: 0, graphic: plain }, { time: 1, graphic: plain }]);
    const graphics: IAutoMovieRenderSurfaceGraphicsObject = await mounted(props);
    graphics.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: plain }] });
    assert.deepEqual(keyGroups(prop).map((group: THREE.Object3D): boolean => group.visible), [true, false]);
    graphics.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key: 1, graphic: plain }] });
    assert.deepEqual(keyGroups(prop).map((group: THREE.Object3D): boolean => group.visible), [false, true]);
    const [root] = prop.object.children;
    for (const key of [2, -0.25, 1]) {
      graphics.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key, graphic: plain }] });
      assert.deepEqual(keyGroups(prop).map((group: THREE.Object3D): boolean => group.visible), [false, key === 1]);
      assert.deepEqual(readDrawFaults(root!).map(({ code }): string => code), key === 1 ? [] : ["graphic-key-unknown"]);
    }
  });

  test("leaves out a track without a sized surface, and of another only the image that nothing can load", async (): Promise<void> => {
    const [bare, prop] = setup([{ time: 0, graphic: plain }], kiosk());
    const refused: Awaited<ReturnType<typeof prepare>> = await prepare(bare);
    assert.equal(refused.success, false);
    assert.match(refused.errors[0]!.reason, /names no contact with a width and a depth on model "kiosk"/u);
    assert.equal(refused.value, null);
    assert.equal(prop.object.children.length, 0);
    const [unloadable, shown] = setup([{ time: 0, graphic: { ...plain, layers: [{ kind: "image", asset: "poster.png", fit: "stretch", x: 0, y: 0, width: 1, height: 1 }] } }]);
    const partial: Awaited<ReturnType<typeof prepare>> = await prepare(unloadable);
    assert(!partial.success && partial.value !== null);
    assert.match(partial.errors[0]!.reason, /neither carried by model "kiosk" nor loadable without an image loader/u);
    // The background and its seal are there, and no layer is.
    assert.deepEqual(keyGroups(shown).map(({ children }): number => children.length), [2]);
  });

  test("draws a shown feed through its camera at the target's aspect and puts back the target and aspect", async (): Promise<void> => {
    const [props] = setup([{ time: 0, graphic: fed }]);
    const graphics: IAutoMovieRenderSurfaceGraphicsObject = await mounted(props);
    const lobby: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 0.5);
    const drawn: [number, number][] = [];
    const host: IAutoMovieRenderFilmResponseRenderer = renderer((target: THREE.WebGLRenderTarget | null): void => {
      assert.ok(target !== null);
      drawn.push([lobby.aspect, target.width / target.height]);
    });
    // Hidden keys draw nothing.
    graphics.renderFeeds(host, new THREE.Scene(), (): THREE.Camera => lobby);
    assert.equal(drawn.length, 0);
    graphics.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: fed }] });
    graphics.renderFeeds(host, new THREE.Scene(), (id: string): THREE.Camera | undefined => (id === "lobby" ? lobby : undefined));
    assert.equal(drawn.length, 1);
    assert.equal(drawn[0][0], drawn[0][1]);
    assert.deepEqual([lobby.aspect, host.getRenderTarget()], [0.5, null]);
  });

  test("draws the shadow maps once for the feeds whose cameras see the same layers", async (): Promise<void> => {
    const feed = fed.layers[0]!;
    const graphic: IAutoMovieSurfaceGraphic = { ...fed, layers: ["lobby", "yard", "gate"].map((camera) => ({ ...feed, camera })) };
    const [props] = setup([{ time: 0, graphic }]);
    const graphics: IAutoMovieRenderSurfaceGraphicsObject = await mounted(props);
    graphics.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic }] });
    const lamp: THREE.SpotLight = new THREE.SpotLight();
    lamp.castShadow = true;
    const scene: THREE.Scene = new THREE.Scene().add(lamp);
    const cameras: Map<string, THREE.PerspectiveCamera> = new Map(["lobby", "yard", "gate"].map((id) => [id, new THREE.PerspectiveCamera()]));
    const drawn = (): number[] => {
      const maps: Map<THREE.LightShadow, number> = new Map();
      let feeds: number = 0;
      const host: IAutoMovieRenderFilmResponseRenderer = renderer((): void => void ++feeds);
      const { render }: typeof host = host;
      host.render = (root: THREE.Object3D, camera: THREE.Camera): void => {
        drawShadowMaps(host.shadowMap, root, camera, maps);
        render(root, camera);
      };
      graphics.renderFeeds(host, scene, (id: string): THREE.Camera | undefined => cameras.get(id));
      assert.equal(lamp.shadow.autoUpdate, true);
      return [feeds, maps.get(lamp.shadow)!];
    };
    assert.deepEqual(drawn(), [3, 1]);
    // A caster on another layer may stand in the map of a camera that sees it.
    cameras.get("yard")!.layers.enable(1);
    assert.deepEqual(drawn(), [3, 3]);
  });

  test("draws a feed only while its screen is in the view of the frame's camera", async (): Promise<void> => {
    const [props, prop] = setup([{ time: 0, graphic: fed }]);
    const graphics: IAutoMovieRenderSurfaceGraphicsObject = await mounted(props);
    graphics.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: fed }] });
    let drawn: number = 0;
    const host: IAutoMovieRenderFilmResponseRenderer = renderer((): void => void ++drawn);
    const viewer: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    viewer.position.set(0, 0, 10);
    const feeds = (): number => {
      drawn = 0;
      graphics.renderFeeds(host, new THREE.Scene(), (): THREE.Camera => new THREE.PerspectiveCamera(), undefined, viewer);
      return drawn;
    };
    assert.equal(feeds(), 1);
    // Half a turn puts the prop behind the camera.
    viewer.rotation.y = Math.PI;
    assert.equal(feeds(), 0);
    prop.object.position.z = 20;
    assert.equal(feeds(), 1);
  });

  test("names an unbuilt feed camera, draws nothing through it and restores the render target", async (): Promise<void> => {
    const [props, prop] = setup([{ time: 0, graphic: fed }]);
    const graphics: IAutoMovieRenderSurfaceGraphicsObject = await mounted(props);
    graphics.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: fed }] });
    let drawn: number = 0;
    const host: IAutoMovieRenderFilmResponseRenderer = renderer((): void => void ++drawn);
    const faults = (): readonly string[] => keyGroups(prop)[0]!.children.flatMap((mesh) => readDrawFaults(mesh).map(({ message }): string => message));
    graphics.renderFeeds(host, new THREE.Scene(), (): undefined => undefined);
    assert.deepEqual([drawn, host.getRenderTarget(), faults().length], [0, null, 1]);
    assert.match(faults()[0]!, /camera "lobby"/u);
    graphics.renderFeeds(host, new THREE.Scene(), (): THREE.Camera => new THREE.PerspectiveCamera());
    assert.deepEqual([drawn, faults()], [1, []]);
  });

  test("unmounts every root once on dispose", async (): Promise<void> => {
    const [props, prop] = setup([{ time: 0, graphic: plain }]);
    const graphics: IAutoMovieRenderSurfaceGraphicsObject = await mounted(props);
    graphics.dispose();
    graphics.dispose();
    assert.equal(prop.object.children.length, 0);
  });

  test("binds prints on a GPU skin and on a crowd to the carrier's weights and program, and faults unread shaders", async (): Promise<void> => {
    const skinGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(4, 2, 2, 1);
    skinGeo.rotateX(-Math.PI / 2);
    skinGeo.translate(0, 1, 0);
    const pos = skinGeo.getAttribute("position");
    const skinIdx: Uint16Array = new Uint16Array(pos.count * 4);
    const skinW: Float32Array = new Float32Array(pos.count * 4);
    for (let v: number = 0; v < pos.count; ++v) {
      const t: number = (pos.getX(v) + 2) / 4;
      skinIdx[4 * v] = 0;
      skinIdx[4 * v + 1] = 1;
      skinW[4 * v] = 1 - t;
      skinW[4 * v + 1] = t;
    }
    skinGeo.setAttribute("skinIndex", new THREE.BufferAttribute(skinIdx, 4));
    skinGeo.setAttribute("skinWeight", new THREE.BufferAttribute(skinW, 4));
    const skin: PosedSkinnedMesh = new PosedSkinnedMesh(skinGeo, new THREE.MeshBasicMaterial(), "dual-quaternion");
    const rootBone: THREE.Bone = new THREE.Bone();
    const tipBone: THREE.Bone = new THREE.Bone();
    rootBone.add(tipBone);
    skin.add(rootBone);
    skin.bind(new THREE.Skeleton([rootBone, tipBone]));
    bindVertexDeformations(skin, [DUAL_QUATERNION_DEFORMATION]);

    const [skinProps, skinProp] = setup([{ time: 0, graphic: plain }], kiosk(2), new Map([["shirt", skin]]));
    const skinMounted: IAutoMovieRenderSurfaceGraphicsObject = await mounted(skinProps);
    const skinMeshes: THREE.Object3D[] = keyGroups(skinProp)[0]!.children;
    assert.ok(skinMeshes.length >= 2);
    for (const child of skinMeshes) {
      assert.ok(child instanceof PosedSkinnedMesh);
      assert.equal(child.skeleton, skin.skeleton);
      assert.deepEqual(readVertexDeformations(child), [DUAL_QUATERNION_DEFORMATION]);
      const weights = child.geometry.getAttribute("skinWeight");
      assert.ok(weights !== undefined && weights.count > 0);
      for (let v: number = 0; v < weights.count; ++v) {
        const sum: number = weights.getX(v) + weights.getY(v) + weights.getZ(v) + weights.getW(v);
        assert.ok(Math.abs(sum - 1) < 1e-5, `weight sum ${sum}`);
      }
    }
    skinMounted.dispose();

    const crowdGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(4, 2, 1, 1);
    crowdGeo.rotateX(-Math.PI / 2);
    crowdGeo.translate(0, 1, 0);
    const cCount: number = crowdGeo.getAttribute("position").count;
    crowdGeo.setAttribute("automovieRows", new THREE.BufferAttribute(new Uint16Array(cCount * 4), 4));
    crowdGeo.setAttribute(
      "automovieShares",
      new THREE.BufferAttribute(Float32Array.from({ length: cCount * 4 }, (_, i): number => (i % 4 === 0 ? 1 : 0)), 4),
    );
    crowdGeo.setAttribute("automoviePhase", new THREE.InstancedBufferAttribute(Float32Array.of(0.1, 0.5), 1));
    const crowd: THREE.InstancedMesh = new THREE.InstancedMesh(crowdGeo, new THREE.MeshBasicMaterial(), 2);
    crowd.setMatrixAt(0, new THREE.Matrix4().makeTranslation(1, 0, 0));
    crowd.setMatrixAt(1, new THREE.Matrix4().makeTranslation(5, 0, 0));
    crowd.instanceMatrix.needsUpdate = true;
    crowd.userData.automovieSlots = [0, 1];
    const clip = createFormationClipLiteral();
    bindFormationClip(crowd, clip);
    const [crowdProps, crowdProp] = setup([{ time: 0, graphic: plain }], kiosk(2), new Map([["crowd", crowd]]));
    const crowdMounted: IAutoMovieRenderSurfaceGraphicsObject = await mounted(crowdProps);
    const crowdMeshes: THREE.Object3D[] = keyGroups(crowdProp)[0]!.children;
    assert.ok(crowdMeshes.length >= 2);
    for (const child of crowdMeshes) {
      assert.ok(child instanceof THREE.InstancedMesh);
      assert.equal(child.count, 2);
      assert.deepEqual(readVertexDeformations(child), [readFormationClipDeformation(clip)]);
      assert.ok(child.geometry.hasAttribute("automovieRows"));
      assert.ok(child.geometry.hasAttribute("automovieShares"));
      assert.ok(child.geometry.hasAttribute("automoviePhase"));
    }
    crowdMounted.dispose();

    const foreign: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 2), new THREE.ShaderMaterial());
    foreign.position.y = 0.95;
    const [foreignProps, foreignProp] = setup([{ time: 0, graphic: plain }], kiosk(2), new Map([["custom", foreign]]));
    const foreignMounted: IAutoMovieRenderSurfaceGraphicsObject = await mounted(foreignProps);
    const [foreignRoot] = foreignProp.object.children.filter((c) => c.userData[SURFACE_GRAPHIC_KEY] === true);
    assert.deepEqual(readDrawFaults(foreignRoot!).map(({ code }): string => code), ["graphic-flat"]);
    foreignMounted.dispose();
  });

  test("swaps and decodes every feed mesh across multiple crowd batches during renderFeeds", async (): Promise<void> => {
    function makeBatch(offsetX: number): THREE.InstancedMesh {
      const geo: THREE.PlaneGeometry = new THREE.PlaneGeometry(4, 2, 1, 1);
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, 1, 0);
      const cCount: number = geo.getAttribute("position").count;
      geo.setAttribute("automovieRows", new THREE.BufferAttribute(new Uint16Array(cCount * 4), 4));
      geo.setAttribute(
        "automovieShares",
        new THREE.BufferAttribute(Float32Array.from({ length: cCount * 4 }, (_, i): number => (i % 4 === 0 ? 1 : 0)), 4),
      );
      const batch: THREE.InstancedMesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), 1);
      batch.setMatrixAt(0, new THREE.Matrix4().makeTranslation(offsetX, 0, 0));
      batch.instanceMatrix.needsUpdate = true;
      batch.userData.automovieSlots = [0];
      bindFormationClip(batch, createFormationClipLiteral());
      return batch;
    }
    const batchA: THREE.InstancedMesh = makeBatch(0);
    const batchB: THREE.InstancedMesh = makeBatch(3);
    const [props, prop] = setup(
      [{ time: 0, graphic: fed }],
      kiosk(2),
      new Map<string, THREE.Object3D>([["batchA", batchA], ["batchB", batchB]]),
    );
    const graphics: IAutoMovieRenderSurfaceGraphicsObject = await mounted(props);
    graphics.apply({ shotId: "test", surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: fed }] });
    const feedMeshes: THREE.Mesh[] = keyGroups(prop)[0]!.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh &&
        child.material instanceof THREE.MeshBasicMaterial &&
        child.material.map !== null,
    );
    assert.equal(feedMeshes.length, 2);
    const originalMaterials: THREE.Material[] = feedMeshes.map((mesh): THREE.Material => mesh.material as THREE.Material);
    assert.notEqual(originalMaterials[0], originalMaterials[1]);
    // Both cloned feed materials carry the surface-feed decode patch.
    for (const mat of originalMaterials)
      assert.match(mat.customProgramCacheKey(), /surface-feed/u);

    let seenDuringRender: THREE.Material[] = [];
    const host: IAutoMovieRenderFilmResponseRenderer = renderer((): void => {
      seenDuringRender = feedMeshes.map((mesh): THREE.Material => mesh.material as THREE.Material);
    });
    graphics.renderFeeds(host, new THREE.Scene(), (id: string): THREE.Camera | undefined =>
      id === "lobby" ? new THREE.PerspectiveCamera() : undefined,
    );
    assert.equal(seenDuringRender.length, 2);
    // Neither batch renders with the live feed target while rendering into that target.
    for (const [i, activeMat] of seenDuringRender.entries()) {
      assert.notEqual(activeMat, originalMaterials[i]);
      assert.equal((activeMat as THREE.MeshBasicMaterial).map, null);
    }
    // Both original materials are restored after renderFeeds.
    assert.deepEqual(
      feedMeshes.map((mesh): THREE.Material => mesh.material as THREE.Material),
      originalMaterials,
    );
    graphics.dispose();
  });

  test("takes the frame of the source second", (): void => {
    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    cam.position.set(0, 1, 5);
    cam.lookAt(0, 1, 0);

    const visibleGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 1);
    const visibleScreen: THREE.Mesh = new THREE.Mesh(visibleGeo, new THREE.MeshBasicMaterial());
    visibleScreen.position.set(0, 1, 0);

    const offscreenScreen: THREE.Mesh = new THREE.Mesh(visibleGeo, new THREE.MeshBasicMaterial());
    offscreenScreen.position.set(100, 1, 0);

    // 1. Footage layer starting at source second 1.5 at half speed (rate = 0.5) at 24 fps:
    //    at screen second 2.0 -> sourceSecond = 2.5 -> frame 60 (decoded once, cached on repeat!).
    const footageLayer = {
      kind: "footage" as const,
      x: 0,
      y: 0,
      width: 1,
      height: 1,
      source: { type: "decoded" as const, asset: "corridor-clip" },
      fps: 24,
      trimStart: 1.5,
      trimEnd: 4.5,
      rate: 0.5,
      afterEnd: "hold" as const,
    };
    const seenFrames: number[] = [];
    const visibleMedia = prepareScreenMediaLayer({
      id: "monitor-in-view",
      screenMesh: visibleScreen,
      layer: footageLayer,
      totalFrames: 120,
      decodeFrame: (frameIndex: number): string => {
        seenFrames.push(frameIndex);
        return `frame-${frameIndex}`;
      },
    });
    const offscreenMedia = prepareScreenMediaLayer({
      id: "monitor-offscreen",
      screenMesh: offscreenScreen,
      layer: footageLayer,
      totalFrames: 120,
      decodeFrame: (frameIndex: number): string => `offscreen-${frameIndex}`,
    });

    // 2. Shot screen layer outside the picture prepares ZERO shots!
    const offscreenShot = prepareScreenMediaLayer({
      id: "shot-offscreen",
      screenMesh: offscreenScreen,
      layer: {
        kind: "shot" as const,
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        shot: "corridor",
        trimStart: 1.5,
        rate: 0.5,
        afterEnd: "hold" as const,
        pixels: 64,
      },
      sourceDuration: 10,
      prepareShot: (_shot: string, sec: number): number => sec,
    });

    try {
      const sample = visibleMedia.update(cam, 2.0);
      assert.equal(sample.visible, true);
      assert.equal(sample.dark, false);
      assert.equal(sample.sourceSecond, 2.5);
      assert.equal(sample.frameIndex, 60);
      assert.equal(sample.frame, "frame-60");
      assert.equal(visibleMedia.decodedFrames, 1);

      // Repeat read of same frame reuses decoded cache (still 1 decode!).
      const repeat = visibleMedia.update(cam, 2.0);
      assert.equal(repeat.frame, "frame-60");
      assert.equal(visibleMedia.decodedFrames, 1);

      // Depth 1 (screen inside shown shot) draws graphic background only (0 extra decodes).
      const nested = visibleMedia.update(cam, 2.5, 1);
      assert.equal(nested.backgroundOnly, true);
      assert.equal(visibleMedia.decodedFrames, 1);

      // Work proof: screens outside the picture prepare NO shot and decode NO frame!
      const offFoot = offscreenMedia.update(cam, 2.0);
      assert.equal(offFoot.visible, false);
      assert.equal(offscreenMedia.decodedFrames, 0);
      assert.equal(offscreenMedia.skippedOffscreen, 1);

      const offSh = offscreenShot.update(cam, 2.0);
      assert.equal(offSh.visible, false);
      assert.equal(offscreenShot.preparedShots, 0);
      assert.equal(offscreenShot.skippedOffscreen, 1);
    } finally {
      visibleMedia.dispose();
      offscreenMedia.dispose();
      offscreenShot.dispose();
      visibleGeo.dispose();
      (visibleScreen.material as THREE.Material).dispose();
      (offscreenScreen.material as THREE.Material).dispose();
    }
  });

  test("wires public AutoMovieRenderSurfaceGraphic shot and footage playback with clocks, offscreen zero work, depth-1 background and disposal", async (): Promise<void> => {
    const shotLayer: IAutoMovieSurfaceGraphicLayerShot = {
      kind: "shot",
      x: 0,
      y: 0,
      width: 0.5,
      height: 1,
      shot: "corridor",
      trimStart: 1.5,
      trimEnd: 4.5,
      rate: 0.5,
      afterEnd: "hold",
      pixels: 64,
    };
    const footageLayer: IAutoMovieSurfaceGraphicLayerFootage = {
      kind: "footage",
      x: 0.5,
      y: 0,
      width: 0.5,
      height: 1,
      source: { type: "decoded", asset: "corridor-clip" },
      fps: 24,
      trimStart: 1.5,
      trimEnd: 4.5,
      rate: 0.5,
      afterEnd: "hold",
    };
    const screenGraphic: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 100 },
      background: { r: 0.15, g: 0.2, b: 0.25, a: null, hex: null },
      layers: [shotLayer, footageLayer],
    };

    // Nested shot "corridor" has its own live feed screen; when rendered at depth 1
    // inside guard-room's monitor, corridor's feed draws its background only (0 nested draws).
    const [nestedProps, nestedProp] = setup([{ time: 0, graphic: fed }]);
    const nestedReady = await AutoMovieRenderSurfaceGraphic.prepare({
      ...nestedProps,
      shot: { ...nestedProps.shot, id: "corridor" },
    });
    assert.ok(nestedReady.success);
    const nestedGraphics = nestedReady.value;
    nestedGraphics.apply({
      shotId: "corridor",
      shotSecond: 0,
      surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: fed }],
    });
    const nestedFeedMeshes = keyGroups(nestedProp)[0]!.children.filter(
      (child): child is THREE.Mesh =>
        child instanceof THREE.Mesh &&
        child.material instanceof THREE.MeshBasicMaterial &&
        child.material.map !== null,
    );
    assert.equal(nestedFeedMeshes.length, 1);
    const nestedOriginalMaterial = nestedFeedMeshes[0]!.material;

    const shotCalls: { readonly shot: string; readonly sourceSecond: number; readonly depth: number; readonly width: number; readonly height: number }[] = [];
    const decodedFrames: { readonly frameIndex: number; readonly sourceSecond: number; disposed: number; readonly texture: THREE.DataTexture }[] = [];
    let nestedFeedRenders: number = 0;

    const [baseProps, prop] = setup([{ time: 0, graphic: screenGraphic }]);
    const prepared = await AutoMovieRenderSurfaceGraphic.prepare({
      ...baseProps,
      shot: { ...baseProps.shot, id: "guard-room" },
      shotDurations: new Map([["corridor", 10]]),
      footageFrames: new Map([["corridor-clip", 120]]),
      renderShotLayer: ({ shot, sourceSecond, target, renderer: r, depth }) => {
        shotCalls.push({ shot, sourceSecond, depth, width: target.width, height: target.height });
        // Simulate rendering the nested shot at depth 1: its own screen MUST draw background only!
        nestedGraphics.renderFeeds(
          r,
          new THREE.Scene(),
          (): THREE.Camera => new THREE.PerspectiveCamera(),
          undefined,
          undefined,
          depth,
        );
        return true;
      },
      decodeFootageFrame: ({ frameIndex, sourceSecond }) => {
        const tex = new THREE.DataTexture(new Uint8Array([255, 128, 64, 255]), 1, 1);
        const entry = { frameIndex, sourceSecond, disposed: 0, texture: tex };
        const origDispose = tex.dispose.bind(tex);
        tex.dispose = (): void => {
          ++entry.disposed;
          origDispose();
        };
        decodedFrames.push(entry);
        return tex;
      },
    });
    assert.ok(prepared.success);
    const graphics = prepared.value;

    // 1. Eager zero-work proof: prepare() performs 0 shot renders and 0 footage decodes.
    assert.equal(shotCalls.length, 0);
    assert.equal(decodedFrames.length, 0);

    const host = renderer((): void => {
      ++nestedFeedRenders;
    });
    const viewer = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    viewer.position.set(0, 1, 5);
    viewer.lookAt(0, 1, 0);
    // Point viewer away first so screen is offscreen.
    viewer.rotation.y = Math.PI;
    viewer.updateMatrixWorld(true);

    const viewAt = (
      shotSecond: number,
      screenLayers?: readonly IAutoMovieFilmView.IScreenLayer[],
    ): Pick<IAutoMovieFilmView, "shotId" | "surfaceGraphics"> & { readonly shotSecond: number } => ({
      shotId: "guard-room",
      shotSecond,
      surfaceGraphics: [
        {
          node: "booth",
          surface: "screen",
          key: 0,
          graphic: screenGraphic,
          ...(screenLayers === undefined ? {} : { screenLayers }),
        },
      ],
    });

    try {
      // 2. Offscreen zero-work proof at N = 8 and 2N = 16 frames: 0 shot renders and 0 footage decodes!
      for (const frames of [8, 16]) {
        for (let f: number = 0; f < frames; ++f) {
          graphics.apply(viewAt(f * 0.25));
          graphics.renderFeeds(host, new THREE.Scene(), (): undefined => undefined, undefined, viewer);
        }
        assert.equal(shotCalls.length, 0);
        assert.equal(decodedFrames.length, 0);
      }

      // 3. Turn viewer toward screen: at shotSecond = 2.0 (using Film's resolved screenLayers),
      //    shot renders ONCE at sourceSecond = 2.5 with depth = 1, nested feed draws 0 times and
      //    uses its background stand-in, and footage decodes frame 60 ONCE!
      viewer.lookAt(0, 1, 0);
      viewer.updateMatrixWorld(true);
      const filmResolvedAt2: readonly IAutoMovieFilmView.IScreenLayer[] = [
        { index: 0, kind: "shot", renderBackgroundOnly: false, dark: false, shot: "corridor", sourceSecond: 2.5, frameIndex: null },
        { index: 1, kind: "footage", renderBackgroundOnly: false, dark: false, sourceSecond: 2.5, frameIndex: 60 },
      ];
      graphics.apply(viewAt(2.0, filmResolvedAt2));
      graphics.renderFeeds(host, new THREE.Scene(), (): undefined => undefined, undefined, viewer);
      assert.equal(shotCalls.length, 1);
      assert.deepEqual(shotCalls[0], { shot: "corridor", sourceSecond: 2.5, depth: 1, width: 64, height: 64 });
      assert.equal(host.getRenderTarget(), null);
      assert.equal(nestedFeedRenders, 0);
      assert.notEqual(nestedFeedMeshes[0]!.material, nestedOriginalMaterial);
      // Returning nestedGraphics to depth 0 restores its live feed material and draws normally.
      nestedGraphics.renderFeeds(
        host,
        new THREE.Scene(),
        (): THREE.Camera => new THREE.PerspectiveCamera(),
      );
      assert.equal(nestedFeedMeshes[0]!.material, nestedOriginalMaterial);
      assert.equal(nestedFeedRenders, 1);
      assert.equal(decodedFrames.length, 1);
      assert.equal(decodedFrames[0]!.frameIndex, 60);
      assert.equal(decodedFrames[0]!.sourceSecond, 2.5);
      assert.equal(decodedFrames[0]!.texture.colorSpace, THREE.SRGBColorSpace);
      assert.equal(decodedFrames[0]!.texture.flipY, false);

      // 4. Repeat / hold work-count proof: 8 repeat draws at the same source second perform 0 extra work!
      for (let i: number = 0; i < 8; ++i) {
        graphics.renderFeeds(host, new THREE.Scene(), (): undefined => undefined, undefined, viewer);
      }
      assert.equal(shotCalls.length, 1);
      assert.equal(decodedFrames.length, 1);

      // Positive control: advancing to a distinct source second (3.0 -> frame 72) adds exactly +1 shot & +1 decode.
      graphics.apply(viewAt(3.0));
      graphics.renderFeeds(host, new THREE.Scene(), (): undefined => undefined, undefined, viewer);
      assert.equal(shotCalls.length, 2);
      assert.equal(shotCalls[1]!.sourceSecond, 3.0);
      assert.equal(decodedFrames.length, 2);
      assert.equal(decodedFrames[1]!.frameIndex, 72);

      // Dark resolved state performs 0 shot renders and 0 footage decodes.
      graphics.apply(
        viewAt(9.0, [
          { index: 0, kind: "shot", renderBackgroundOnly: false, dark: true, shot: "corridor", sourceSecond: null, frameIndex: null },
          { index: 1, kind: "footage", renderBackgroundOnly: false, dark: true, sourceSecond: null, frameIndex: null },
        ]),
      );
      graphics.renderFeeds(host, new THREE.Scene(), (): undefined => undefined, undefined, viewer);
      assert.equal(shotCalls.length, 2);
      assert.equal(decodedFrames.length, 2);
    } finally {
      // 5. Idempotent disposal releases every cached decoded texture once and detaches roots.
      graphics.dispose();
      graphics.dispose();
      nestedGraphics.dispose();
    }
    assert.equal(prop.object.children.length, 0);
    assert.deepEqual(decodedFrames.map((d) => d.disposed), [1, 1]);
  });

  test("evicts bounded LRU decoded frames and plays real P6 footage + seekShot end-to-end through AutoMovieRenderFilm.subject without test-only providers", async (): Promise<void> => {
    // 1. Bounded LRU reuse proof on prepareScreenMediaLayer (maxCachedFrames = 2).
    const lruGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 1);
    const lruMesh: THREE.Mesh = new THREE.Mesh(lruGeo, new THREE.MeshBasicMaterial());
    const lruCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    lruCam.position.set(0, 0, 5);
    lruCam.lookAt(0, 0, 0);
    const evictedFrames: number[] = [];
    const lruMedia = prepareScreenMediaLayer<number>({
      id: "lru-screen",
      screenMesh: lruMesh,
      layer: {
        kind: "footage",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        source: { type: "decoded", asset: "lru-clip.ppm" },
        fps: 1,
        trimStart: 0,
        afterEnd: "hold",
      },
      totalFrames: 10,
      maxCachedFrames: 2,
      decodeFrame: (frameIndex: number): number => frameIndex,
      disposeFrame: (frame: number): void => void evictedFrames.push(frame),
    });
    try {
      for (let t: number = 0; t < 6; ++t) {
        const res = lruMedia.update(lruCam, t);
        assert.equal(res.frame, t);
      }
      assert.equal(lruMedia.decodedFrames, 6);
      assert.deepEqual(evictedFrames, [0, 1, 2, 3]);
      // Recent frames 4 & 5 stay cached (0 extra decodes).
      assert.equal(lruMedia.update(lruCam, 4).cached, true);
      assert.equal(lruMedia.update(lruCam, 5).cached, true);
      assert.equal(lruMedia.decodedFrames, 6);
    } finally {
      lruMedia.dispose();
      lruGeo.dispose();
      (lruMesh.material as THREE.Material).dispose();
    }
    assert.deepEqual(evictedFrames, [0, 1, 2, 3, 4, 5]);

    // 2. Real end-to-end production playback via AutoMovieRenderFilm.subject ->
    //    seek() -> AutoMovieRenderDraw.preparePlacedScene() -> dispose()
    //    using real Host /__automovie/footage?asset=... P6 bytes decoded by
    //    real @automovie/exchange AutoMovieIngestFootage + real seekShot provider!
    function makeP6Frame(r: number, g: number, b: number): Uint8Array {
      const header: Uint8Array = new TextEncoder().encode("P6\n2 2\n255\n");
      const pixels: Uint8Array = new Uint8Array([
        r, g, b, r, g, b,
        r, g, b, r, g, b,
      ]);
      const out: Uint8Array = new Uint8Array(header.length + pixels.length);
      out.set(header, 0);
      out.set(pixels, header.length);
      return out;
    }
    function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
      const total: number = parts.reduce((sum, p) => sum + p.length, 0);
      const out: Uint8Array = new Uint8Array(total);
      let offset: number = 0;
      for (const p of parts) {
        out.set(p, offset);
        offset += p.length;
      }
      return out;
    }

    const p6Assets: ReadonlyMap<string, Uint8Array> = new Map([
      [
        "clips/corridor.ppm",
        concatBytes([
          makeP6Frame(250, 10, 20),
          makeP6Frame(20, 240, 30),
          makeP6Frame(30, 40, 230),
        ]),
      ],
      ["seq/f0.ppm", makeP6Frame(180, 90, 45)],
      ["seq/f1.ppm", makeP6Frame(45, 90, 180)],
    ]);

    const readAssets: string[] = [];
    const readFootageAsset = async (asset: string): Promise<Uint8Array | null> => {
      readAssets.push(asset);
      const bytes: Uint8Array | undefined = p6Assets.get(asset);
      return bytes === undefined ? null : new Uint8Array(bytes);
    };

    const footageOnlyGraphic: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 100 },
      background: { r: 0.1, g: 0.1, b: 0.1, a: null, hex: null },
      layers: [
        {
          kind: "footage",
          x: 0,
          y: 0,
          width: 0.5,
          height: 1,
          source: { type: "decoded", asset: "clips/corridor.ppm" },
          fps: 1,
          trimStart: 0,
          afterEnd: "hold",
        },
        {
          kind: "footage",
          x: 0.5,
          y: 0,
          width: 0.5,
          height: 1,
          source: {
            type: "sequence",
            frames: ["seq/f0.ppm", "seq/f1.ppm", "seq/missing.ppm"],
          },
          fps: 1,
          trimStart: 0,
          afterEnd: "dark",
        },
      ],
    };
    const [footageProps, footageProp] = setup([{ time: 0, graphic: footageOnlyGraphic }]);
    const footageReady = await AutoMovieRenderSurfaceGraphic.prepare({
      ...footageProps,
      readFootageAsset,
    });
    assert.ok(footageReady.success);
    const footageGraphics = footageReady.value;
    const fViewer = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    fViewer.position.set(0, 1, 5);
    fViewer.lookAt(0, 1, 10);
    fViewer.updateMatrixWorld(true);
    const fHost = renderer((): void => undefined);
    const footageMeshes = (): THREE.Mesh[] => {
      const found: THREE.Mesh[] = [];
      footageProp.object.traverse((obj: THREE.Object3D): void => {
        if (obj instanceof THREE.Mesh) found.push(obj);
      });
      return found;
    };
    try {
      // Offscreen zero-work proof at N = 6 and 2N = 12 frames (0 asset reads, 0 Exchange decodes).
      for (const frames of [6, 12]) {
        for (let i: number = 0; i < frames; ++i) {
          footageGraphics.apply({
            shotId: "test",
            shotSecond: (i % 3) * 0.5,
            surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: footageOnlyGraphic }],
          });
          await footageGraphics.ready?.(fViewer, 0);
          footageGraphics.renderFeeds(fHost, new THREE.Scene(), (): undefined => undefined, undefined, fViewer);
        }
        assert.equal(readAssets.length, 0);
      }

      // Visible at t = 1.0: decoded P6 stream + sequence f1 decoded via Exchange to exact RGBA8.
      fViewer.lookAt(0, 1, 0);
      fViewer.updateMatrixWorld(true);
      footageGraphics.apply({
        shotId: "test",
        shotSecond: 1.0,
        surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: footageOnlyGraphic }],
      });
      await footageGraphics.ready?.(fViewer, 0);
      footageGraphics.renderFeeds(fHost, new THREE.Scene(), (): undefined => undefined, undefined, fViewer);
      assert.deepEqual(readAssets, ["clips/corridor.ppm", "seq/f1.ppm"]);
      const texAt1: THREE.DataTexture[] = footageMeshes()
        .map((m) => (m.material as THREE.MeshBasicMaterial).map)
        .filter((map): map is THREE.DataTexture => map instanceof THREE.DataTexture);
      assert.equal(texAt1.length, 2);
      assert.deepEqual(Array.from((texAt1[0]!.image.data as Uint8Array).slice(0, 4)), [20, 240, 30, 255]);
      assert.equal(texAt1[0]!.colorSpace, THREE.SRGBColorSpace);
      assert.equal(texAt1[0]!.flipY, false);
      assert.deepEqual(Array.from((texAt1[1]!.image.data as Uint8Array).slice(0, 4)), [45, 90, 180, 255]);

      // Advance to t = 2.0: decoded P6 reuses indexed stream (0 extra read), missing sequence records fault & negative caches.
      footageGraphics.apply({
        shotId: "test",
        shotSecond: 2.0,
        surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: footageOnlyGraphic }],
      });
      await footageGraphics.ready?.(fViewer, 0);
      footageGraphics.renderFeeds(fHost, new THREE.Scene(), (): undefined => undefined, undefined, fViewer);
      assert.deepEqual(readAssets, ["clips/corridor.ppm", "seq/f1.ppm", "seq/missing.ppm"]);
      const texAt2: THREE.DataTexture[] = footageMeshes()
        .map((m) => (m.material as THREE.MeshBasicMaterial).map)
        .filter((map): map is THREE.DataTexture => map instanceof THREE.DataTexture);
      assert.equal(texAt2.length, 1);
      assert.deepEqual(Array.from((texAt2[0]!.image.data as Uint8Array).slice(0, 4)), [30, 40, 230, 255]);
      assert.ok(footageMeshes().flatMap((m) => readDrawFaults(m)).some((f) => f.code === "screen-footage-missing"));

      await footageGraphics.ready?.(fViewer, 0);
      footageGraphics.renderFeeds(fHost, new THREE.Scene(), (): undefined => undefined, undefined, fViewer);
      assert.equal(readAssets.length, 3);
    } finally {
      footageGraphics.dispose();
      footageGraphics.dispose();
    }

    const screenGraphic: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 100 },
      background: { r: 0.1, g: 0.1, b: 0.1, a: null, hex: null },
      layers: [
        {
          kind: "shot",
          x: 0,
          y: 0,
          width: 0.3,
          height: 1,
          shot: "corridor",
          trimStart: 1.5,
          trimEnd: 5.0,
          rate: 0.5,
          afterEnd: "hold",
          pixels: 64,
        },
      ],
    };
    const boothModel: IAutoMovieModel = {
      ...kiosk(2),
      id: "booth-monitor",
      materials: [
        {
          id: "frame",
          name: "frame",
          baseColor: { r: 0.2, g: 0.2, b: 0.2, a: 1, hex: null },
          metallic: 0,
          roughness: 0.8,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
        },
      ],
      parts: [
        {
          id: "housing",
          name: "housing",
          material: "frame",
          attachedBone: null,
          transform: null,
          geometry: {
            type: "primitive",
            shape: { type: "box", width: 2, height: 1, depth: 0.1 },
          },
        },
      ],
    };

    const baseProd = createTestProduction([{ shot: "guard-room", duration: 5 }]);
    const prod = Object.assign(Object.create(baseProd), {
      layer: (_entryId: string, seconds: number) => ({
        success: true as const,
        value: {
          view: {
            shotId: "guard-room",
            shotSecond: seconds,
            draws: [{ placement: "booth", model: boothModel }],
            surfaceGraphics: [
              {
                node: "booth",
                surface: "screen",
                key: 0,
                graphic: screenGraphic,
              },
            ],
            fonts: [],
          },
        },
      }),
    });

    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    camera.position.set(0, 1, 5);
    let lookingAtScreen: boolean = false;
    const seekLog: number[] = [];
    const seekShotLog: { readonly shot: string; readonly time: number; readonly filmSeconds: number }[] = [];

    const subject = await AutoMovieRenderFilm.subject("production-screens-film", {
      durationSeconds: 5,
      fps: 24,
      create: async () => ({
        scene,
        camera,
        playback: { production: prod },
        seek: (seconds: number): void => {
          seekLog.push(seconds);
          camera.position.set(0, 1, 5);
          if (lookingAtScreen) {
            camera.lookAt(0, 1, 0);
          } else {
            camera.lookAt(0, 1, 10);
          }
          camera.updateMatrixWorld(true);
        },
        seekShot: (shot: string, time: number, filmSeconds: number): void => {
          seekShotLog.push({ shot, time, filmSeconds });
        },
        dispose: (): void => undefined,
      }),
    }).create();

    const shotRenderSizes: [number, number][] = [];
    const hostRenderer = Object.assign(
      renderer((target): void => {
        if (target !== null) shotRenderSizes.push([target.width, target.height]);
      }),
      {
        getViewport: (v: THREE.Vector4) => v,
        setViewport: (): void => undefined,
        getScissor: (v: THREE.Vector4) => v,
        setScissor: (): void => undefined,
        getScissorTest: (): boolean => false,
        setScissorTest: (): void => undefined,
      },
    ) as unknown as THREE.WebGLRenderer;

    try {
      // A. Offscreen zero-work proof at N = 6 and 2N = 12 frames:
      //    0 seekShot placements, 0 nested shot renders!
      lookingAtScreen = false;
      for (const frames of [6, 12]) {
        for (let i: number = 0; i < frames; ++i) {
          const t: number = (i % 3) * 0.5;
          await subject.seek(t);
          AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, t);
        }
        assert.equal(seekShotLog.length, 0);
        assert.equal(shotRenderSizes.length, 0);
      }

      // B. Turn camera toward screen at t = 1.0:
      //    shot layer renders "corridor" at 1.5 + 0.5*1.0 = 2.0 via seekShot & restores parent seek(1.0)
      lookingAtScreen = true;
      seekLog.length = 0;
      await subject.seek(1.0);
      AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, 1.0);

      assert.deepEqual(seekShotLog, [{ shot: "corridor", time: 2.0, filmSeconds: 1.0 }]);
      assert.equal(shotRenderSizes.length, 1);
      // Box is 0.3 * 2m wide by 1.0 * 1m tall at 64 pixels high -> 38 x 64 target.
      assert.deepEqual(shotRenderSizes[0], [38, 64]);
      assert.equal(camera.aspect, 16 / 9);
      assert.equal(seekLog[seekLog.length - 1], 1.0);

      // C. Repeat draws at t = 1.0 perform 0 extra seekShots, 0 extra renders!
      for (let i: number = 0; i < 6; ++i) {
        await subject.seek(1.0);
        AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, 1.0);
      }
      assert.equal(seekShotLog.length, 1);
      assert.equal(shotRenderSizes.length, 1);

      // D. Advance to t = 2.0: shot layer renders corridor at 2.5 (+1 seekShot, +1 render).
      await subject.seek(2.0);
      AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, 2.0);
      assert.equal(seekShotLog.length, 2);
      assert.equal(seekShotLog[1]!.time, 2.5);
      assert.equal(shotRenderSizes.length, 2);
    } finally {
      subject.dispose();
      subject.dispose();
    }
    assert.equal(scene.getObjectByName(surfaceGraphicNodeName("booth", "screen")), undefined);
  });

  test("routes Render screen clock through Film handling finite overflow and updates riding placement deltas without rebuilding rest display (#8801, #8811)", async (): Promise<void> => {
    const geo: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 1);
    const mesh: THREE.Mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    cam.position.set(0, 0, 5);
    cam.lookAt(0, 0, 0);

    // 1. Finite overflow (2 * Number.MAX_VALUE) with loop end 1 and absent end -> dark/null, 0 decodes!
    const loopOverflow = prepareScreenMediaLayer<string>({
      id: "overflow-loop",
      screenMesh: mesh,
      layer: {
        kind: "footage",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        source: { type: "decoded", asset: "clip.ppm" },
        fps: 24,
        trimStart: 0,
        trimEnd: 1,
        rate: 2,
        afterEnd: "loop",
      },
      decodeFrame: (f: number): string => `f-${f}`,
    });
    const openEndOverflow = prepareScreenMediaLayer<string>({
      id: "overflow-open",
      screenMesh: mesh,
      layer: {
        kind: "shot",
        x: 0,
        y: 0,
        width: 1,
        height: 1,
        shot: "corridor",
        trimStart: 0,
        rate: 2,
        afterEnd: "loop",
        pixels: 32,
      },
      prepareShot: (_s: string, t: number): string => `s-${t}`,
    });
    try {
      const rLoop = loopOverflow.update(cam, Number.MAX_VALUE);
      assert.equal(rLoop.dark, true);
      assert.equal(rLoop.sourceSecond, null);
      assert.equal(loopOverflow.decodedFrames, 0);

      const rOpen = openEndOverflow.update(cam, Number.MAX_VALUE);
      assert.equal(rOpen.dark, true);
      assert.equal(rOpen.sourceSecond, null);
      assert.equal(openEndOverflow.preparedShots, 0);

      // Positive control: missing duration at finite second 2.0 -> active 4.0!
      const rFinite = openEndOverflow.update(cam, 2.0);
      assert.equal(rFinite.dark, false);
      assert.equal(rFinite.sourceSecond, 4.0);
      assert.equal(openEndOverflow.preparedShots, 1);
    } finally {
      loopOverflow.dispose();
      openEndOverflow.dispose();
      geo.dispose();
      (mesh.material as THREE.Material).dispose();
    }

    // 2. Render #8811 consumer (Audit 120):
    //    (a) Fresh FIRST seek mid-shot at t = 2 immediately applies owner ridingPlacementDeltas (+4 Y),
    //        return to t = 0 resets cleanly to 0, 90° Y rotation applies cleanly, 0 group rebuilds across N=8 and 2N=16;
    //    (b) Second entry first visited mid-shot mounts with exact owner delta immediately;
    //    (c) Static shot (no ridingPlacementDeltas) calls production.layer ONCE on mount and 0 times on 8 seeks;
    //    (d) Refresh refusal updates diagnostics() and hides stale geometry, recovering on next valid instant!
    const propModel: IAutoMovieModel = {
      ...kiosk(1),
      id: "riding-lamp",
      materials: [{
        id: "m",
        name: "m",
        baseColor: { r: 0.7, g: 0.7, b: 0.7, a: 1, hex: null },
        metallic: 0,
        roughness: 0.5,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
      }],
      parts: [{
        id: "body",
        name: "body",
        material: "m",
        attachedBone: null,
        transform: null,
        geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
      }],
    };
    const restDraws = [
      { placement: "cabin/lamp", model: propModel },
      { placement: "outside/bench", model: propModel },
    ];
    const halfPiY = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    let refuseRidingLayer: boolean = false;
    const baseProd = createTestProduction([
      { shot: "lift-1", duration: 5 },
      { shot: "lift-2", duration: 5 },
      { shot: "static-room", duration: 5 },
    ]);
    let staticLayerReads: number = 0;
    const ridingProd = Object.assign(Object.create(baseProd), {
      layer: (entryId: string, seconds: number) => {
        if (entryId === "play-2") {
          ++staticLayerReads;
          return {
            success: true as const,
            value: {
              view: {
                shotId: "static-room",
                shotSecond: seconds - 10,
                draws: [{ placement: "outside/bench", model: propModel }],
                surfaceGraphics: [],
                fonts: [],
              },
            },
          };
        }
        if (refuseRidingLayer) {
          return {
            success: false as const,
            value: null,
            errors: [
              {
                domain: "compiler" as const,
                kind: "presentation" as const,
                producer: "film.layer",
                severity: "error" as const,
                path: "",
                value: seconds,
                segments: ["second"],
                sources: [],
                iterations: [],
                expected: "A valid pose",
                reason: "Transient layer refusal during riding refresh.",
                fix: "Check shot interval.",
              },
            ],
          };
        }
        const localSec: number = entryId === "play-1" ? seconds - 5 : seconds;
        const deltas: Record<string, { position: { x: number; y: number; z: number }; rotation: { x: number; y: number; z: number; w: number } }> =
          localSec === 0
            ? {}
            : localSec === 3.5
              ? {
                  "cabin/lamp": {
                    position: { x: 1, y: 7, z: -2 },
                    rotation: halfPiY,
                  },
                }
              : {
                  "cabin/lamp": {
                    position: { x: 0, y: localSec * 2, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                };
        return {
          success: true as const,
          value: {
            view: {
              shotId: entryId === "play-1" ? "lift-2" : "lift-1",
              shotSecond: localSec,
              draws: restDraws,
              ridingPlacementDeltas: deltas,
              surfaceGraphics: [],
              fonts: [],
            },
          },
        };
      },
    });
    const rScene = new THREE.Scene();
    const rCam = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    const subject = await AutoMovieRenderFilm.subject("riding-render-film", {
      durationSeconds: 15,
      fps: 24,
      create: async () => ({
        scene: rScene,
        camera: rCam,
        playback: { production: ridingProd },
        seek: (): void => undefined,
        dispose: (): void => undefined,
      }),
    }).create();
    try {
      // (a) Fresh FIRST seek directly to t = 2 (mid-shot): mounts with +4 Y immediately!
      await subject.seek(2);
      const entry0Root = rScene.getObjectByName("environment:draw-groups:play-0");
      assert.ok(entry0Root !== undefined);
      const lampObj = entry0Root.getObjectByName("cabin/lamp");
      const benchObj = entry0Root.getObjectByName("outside/bench");
      assert.ok(lampObj !== undefined && benchObj !== undefined);
      assert.ok(Math.abs(lampObj.position.y - 4) < 1e-9);
      assert.deepEqual(benchObj.position.toArray(), [0, 0, 0]);

      // Return to rest at t = 0: resets cleanly to 0 (NOT -4)!
      await subject.seek(0);
      assert.deepEqual(lampObj.position.toArray(), [0, 0, 0]);

      // Rotation delta at t = 3.5 applies quaternion & translation cleanly.
      await subject.seek(3.5);
      assert.deepEqual(lampObj.position.toArray(), [1, 7, -2]);
      assert.ok(Math.abs(lampObj.quaternion.y - Math.SQRT1_2) < 1e-9);
      assert.ok(Math.abs(lampObj.quaternion.w - Math.SQRT1_2) < 1e-9);

      // Reuse same mounted Object3D across N = 8 and 2N = 16 seeks (0 rebuilds).
      for (const steps of [8, 16]) {
        for (let i: number = 1; i <= steps; ++i) {
          const t: number = (i / steps) * 3;
          await subject.seek(t);
          assert.equal(entry0Root.getObjectByName("cabin/lamp"), lampObj);
          assert.ok(Math.abs(lampObj.position.y - t * 2) < 1e-9);
          assert.deepEqual(benchObj.position.toArray(), [0, 0, 0]);
        }
      }

      // (d) Refresh refusal on a riding shot hides stale root and reports diagnostics, then recovers.
      refuseRidingLayer = true;
      await subject.seek(2.25);
      assert.equal(entry0Root.visible, false);
      const refusedDiag = subject.inspectPlaced?.({
        time: { filmTime: 2.25 },
        scene: rScene,
        camera: rCam,
        width: 64,
        height: 64,
        mode: "capture",
      });
      assert.ok(
        refusedDiag !== undefined &&
          refusedDiag.findings.some((f) => f.message.includes("Transient layer refusal")),
      );
      refuseRidingLayer = false;
      await subject.seek(2.5);
      assert.equal(entry0Root.visible, true);
      assert.ok(Math.abs(lampObj.position.y - 5) < 1e-9);

      // (b) Second entry (play-1, [5, 10)) first visited mid-shot at t = 7 (localSec = 2): mounts at +4 Y immediately!
      await subject.seek(7);
      const entry1Root = rScene.getObjectByName("environment:draw-groups:play-1");
      assert.ok(entry1Root !== undefined && entry1Root.visible === true);
      assert.equal(entry0Root.visible, false);
      const lamp1 = entry1Root.getObjectByName("cabin/lamp");
      assert.ok(lamp1 !== undefined && Math.abs(lamp1.position.y - 4) < 1e-9);

      // (c) Static shot (play-2, [10, 15)) with NO ridingPlacementDeltas:
      //     prepareFilmEnvironmentDrawGroups calls production.layer ONCE on mount and 0 times across 8 subsequent seeks!
      const staticScene = new THREE.Scene();
      const staticGroups = prepareFilmEnvironmentDrawGroups(ridingProd, staticScene);
      try {
        staticLayerReads = 0;
        staticGroups.place(10.5);
        assert.equal(staticLayerReads, 1);
        for (let i: number = 1; i <= 8; ++i) {
          staticGroups.place(10.5 + i * 0.4);
        }
        assert.equal(staticLayerReads, 1);
      } finally {
        staticGroups.dispose();
      }
    } finally {
      subject.dispose();
    }
  });

  test("exercises non-substitute seekShot posing actual target shot camera and scene visibility into screen render target and restoring parent pose (#8801)", async (): Promise<void> => {
    const screenGraphic: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 100 },
      background: { r: 0.1, g: 0.1, b: 0.1, a: null, hex: null },
      layers: [
        {
          kind: "shot",
          x: 0,
          y: 0,
          width: 0.5,
          height: 1,
          shot: "corridor",
          trimStart: 1.5,
          trimEnd: 5.0,
          rate: 0.5,
          afterEnd: "hold",
          pixels: 64,
        },
      ],
    };
    const boothModel: IAutoMovieModel = {
      ...kiosk(2),
      id: "real-seek-booth",
      materials: [{
        id: "frame",
        name: "frame",
        baseColor: { r: 0.2, g: 0.2, b: 0.2, a: 1, hex: null },
        metallic: 0,
        roughness: 0.8,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
      }],
      parts: [{
        id: "housing",
        name: "housing",
        material: "frame",
        attachedBone: null,
        transform: null,
        geometry: { type: "primitive", shape: { type: "box", width: 2, height: 1, depth: 0.1 } },
      }],
    };
    // Two-shot production: e0 = guard-room [0, 5), e1 = corridor [5, 10) with distinct camera poses.
    const baseProd = createTestProduction([
      { shot: "guard-room", duration: 5 },
      { shot: "corridor", duration: 5 },
    ]);
    let lookAtScreen: boolean = false;
    let corridorLayerReads: number = 0;
    const prod = Object.assign(Object.create(baseProd), {
      layer: (entryId: string, seconds: number) => {
        if (entryId === "e1") {
          ++corridorLayerReads;
          const local: number = seconds - 5;
          return {
            success: true as const,
            value: {
              view: {
                shotId: "corridor",
                shotSecond: local,
                camera: {
                  position: { x: 12, y: 2.5, z: -4 + 0.5 * local },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
                draws: [],
                surfaceGraphics: [],
                fonts: [],
              },
            },
          };
        }
        return {
          success: true as const,
          value: {
            view: {
              shotId: "guard-room",
              shotSecond: seconds,
              camera: {
                position: { x: 0, y: 1, z: 5 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              draws: [{ placement: "booth", model: boothModel }],
              surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: screenGraphic }],
              fonts: [],
            },
          },
        };
      },
    });

    const scene: THREE.Scene = new THREE.Scene();
    const guardRoomGroup: THREE.Group = new THREE.Group();
    guardRoomGroup.name = "guard-room-set";
    const corridorGroup: THREE.Group = new THREE.Group();
    corridorGroup.name = "corridor-set";
    corridorGroup.visible = false;
    scene.add(guardRoomGroup, corridorGroup);

    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    const applyShotPose = (entryId: string, productionSec: number): void => {
      const read = prod.layer(entryId, productionSec);
      if (!read.success || !read.value) return;
      const pos = read.value.view.camera.position;
      camera.position.set(pos.x, pos.y, pos.z);
      if (entryId === "e0") {
        guardRoomGroup.visible = true;
        corridorGroup.visible = false;
        if (lookAtScreen) camera.lookAt(0, 1, 0);
        else camera.lookAt(0, 1, 10);
      } else {
        guardRoomGroup.visible = false;
        corridorGroup.visible = true;
        camera.lookAt(pos.x, pos.y, pos.z - 6);
      }
      camera.updateMatrixWorld(true);
    };

    const subject = await AutoMovieRenderFilm.subject("real-seekshot-film", {
      durationSeconds: 10,
      fps: 24,
      create: async () => ({
        scene,
        camera,
        playback: { production: prod },
        seek: (seconds: number): void => applyShotPose(seconds < 5 ? "e0" : "e1", seconds),
        seekShot: (shot: string, time: number): void => {
          // Real non-substitute seekShot: resolves target shot entry via production.layer and poses camera + scene!
          const entryId: string = shot === "corridor" ? "e1" : "e0";
          const start: number = shot === "corridor" ? 5 : 0;
          applyShotPose(entryId, start + time);
        },
        dispose: (): void => undefined,
      }),
    }).create();

    const capturedRenderCameras: {
      readonly pos: readonly [number, number, number];
      readonly corridorVisible: boolean;
      readonly guardVisible: boolean;
      readonly depth1StandIn: boolean;
      readonly materialsDuringRender: readonly THREE.Material[];
    }[] = [];
    const hostRenderer = Object.assign(
      renderer((target): void => {
        if (target === null) return;
        const screenRoot = scene.getObjectByName(surfaceGraphicNodeName("booth", "screen"));
        const meshes: THREE.Mesh[] = [];
        screenRoot?.traverse((obj) => {
          if (obj instanceof THREE.Mesh) meshes.push(obj);
        });
        // Depth-1 suppression swaps every dynamic screen layer mesh to its mapless background stand-in material.
        const mats: THREE.Material[] = meshes
          .map((m) => m.material)
          .filter((m): m is THREE.Material => m instanceof THREE.Material);
        capturedRenderCameras.push({
          pos: [camera.position.x, camera.position.y, camera.position.z],
          corridorVisible: corridorGroup.visible,
          guardVisible: guardRoomGroup.visible,
          depth1StandIn:
            mats.length > 0 &&
            mats.every((m) => m instanceof THREE.MeshBasicMaterial && m.map === null),
          materialsDuringRender: mats,
        });
      }),
      {
        getViewport: (v: THREE.Vector4) => v,
        setViewport: (): void => undefined,
        getScissor: (v: THREE.Vector4) => v,
        setScissor: (): void => undefined,
        getScissorTest: (): boolean => false,
        setScissorTest: (): void => undefined,
      },
    ) as unknown as THREE.WebGLRenderer;

    try {
      // Offscreen across N = 6 and 2N = 12 frames: 0 corridor layer reads, 0 target renders!
      lookAtScreen = false;
      for (const count of [6, 12]) {
        for (let i: number = 0; i < count; ++i) {
          const t: number = (i % 3) * 0.5;
          await subject.seek(t);
          AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, t);
        }
        assert.equal(corridorLayerReads, 0);
        assert.equal(capturedRenderCameras.length, 0);
      }

      // Look at screen at t = 1.0 -> corridor posed at 1.5 + 0.5*1.0 = 2.0 (z = -4 + 1.0 = -3)!
      lookAtScreen = true;
      await subject.seek(1.0);
      AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, 1.0);

      assert.equal(corridorLayerReads, 1);
      assert.equal(capturedRenderCameras.length, 1);
      assert.deepEqual({ pos: capturedRenderCameras[0]!.pos, corridorVisible: capturedRenderCameras[0]!.corridorVisible, guardVisible: capturedRenderCameras[0]!.guardVisible, depth1StandIn: capturedRenderCameras[0]!.depth1StandIn }, {
        pos: [12, 2.5, -3],
        corridorVisible: true,
        guardVisible: false,
        depth1StandIn: true,
      });
      // Immediately after preparePlacedScene, parent guard-room camera, scene visibility & shot layer mesh are restored!
      assert.deepEqual(camera.position.toArray(), [0, 1, 5]);
      assert.equal(guardRoomGroup.visible, true);
      assert.equal(corridorGroup.visible, false);
      const restoredScreen = scene.getObjectByName(surfaceGraphicNodeName("booth", "screen"));
      const restoredMeshes: THREE.Mesh[] = [];
      restoredScreen?.traverse((obj) => {
        if (obj instanceof THREE.Mesh) restoredMeshes.push(obj);
      });
      assert.ok(restoredMeshes.some((m, idx) => m.material !== capturedRenderCameras[0]!.materialsDuringRender[idx]), "shot layer live material restored after depth-1 render");
    } finally {
      subject.dispose();
    }
  });

  test("pins 9 simultaneous cold visible sequence screens through draw and hides/releases roots across A->B->none->A key changes", async (): Promise<void> => {
    function makeP6(r: number, g: number, b: number): Uint8Array {
      const header: Uint8Array = new TextEncoder().encode("P6\n1 1\n255\n");
      const out: Uint8Array = new Uint8Array(header.length + 3);
      out.set(header, 0);
      out[header.length] = r;
      out[header.length + 1] = g;
      out[header.length + 2] = b;
      return out;
    }

    // 1. Nine distinct cold visible sequence layers in one frame (> cache cap 8):
    //    every layer must remain pinned through renderFeeds without evicting frame 1!
    const nineColors: readonly [number, number, number][] = Array.from(
      { length: 9 },
      (_, i): [number, number, number] => [20 + i * 25, 220 - i * 20, 40 + i * 18],
    );
    const nineAssets: ReadonlyMap<string, Uint8Array> = new Map(
      nineColors.map(([r, g, b], i): [string, Uint8Array] => [
        `wall/s${i}.ppm`,
        makeP6(r, g, b),
      ]),
    );
    const nineGraphic: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 100 },
      background: { r: 0.05, g: 0.05, b: 0.05, a: null, hex: null },
      layers: nineColors.map((_, i): IAutoMovieSurfaceGraphicLayerFootage => ({
        kind: "footage",
        x: i * 0.1,
        y: 0,
        width: 0.1,
        height: 1,
        source: { type: "sequence", frames: [`wall/s${i}.ppm`] },
        fps: 1,
        trimStart: 0,
        afterEnd: "hold",
      })),
    };
    const [nineProps, nineProp] = setup([{ time: 0, graphic: nineGraphic }]);
    const nineFetches: string[] = [];
    const ninePrepared = await AutoMovieRenderSurfaceGraphic.prepare({
      ...nineProps,
      readFootageAsset: async (asset: string): Promise<Uint8Array | null> => {
        nineFetches.push(asset);
        return nineAssets.get(asset) ?? null;
      },
    });
    assert.ok(ninePrepared.success);
    const nineGraphics = ninePrepared.value;
    const nineViewer = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    nineViewer.position.set(0, 1, 5);
    nineViewer.lookAt(0, 1, 0);
    nineViewer.updateMatrixWorld(true);
    try {
      nineGraphics.apply({
        shotId: "test",
        shotSecond: 0,
        surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: nineGraphic }],
      });
      await nineGraphics.ready?.(nineViewer, 0);
      nineGraphics.renderFeeds(
        renderer((): void => undefined),
        new THREE.Scene(),
        (): undefined => undefined,
        undefined,
        nineViewer,
      );
      assert.equal(nineFetches.length, 9);
      const meshes: THREE.Mesh[] = [];
      nineProp.object.traverse((obj: THREE.Object3D): void => {
        if (obj instanceof THREE.Mesh) meshes.push(obj);
      });
      const faults = meshes.flatMap((m) => readDrawFaults(m)).filter((f) => f.code === "screen-footage-missing");
      assert.equal(faults.length, 0);
      const rgbSamples: [number, number, number][] = meshes
        .map((m) => (m.material as THREE.MeshBasicMaterial).map)
        .filter((map): map is THREE.DataTexture => map instanceof THREE.DataTexture)
        .map((tex): [number, number, number] => {
          const d = tex.image.data as Uint8Array;
          return [d[0]!, d[1]!, d[2]!];
        });
      assert.deepEqual(rgbSamples, nineColors);

      // Second identical ready() + renderFeeds(): still exactly 9 total fetches (zero cascade eviction!)
      // and all 9 colors stay intact.
      await nineGraphics.ready?.(nineViewer, 0);
      nineGraphics.renderFeeds(
        renderer((): void => undefined),
        new THREE.Scene(),
        (): undefined => undefined,
        undefined,
        nineViewer,
      );
      assert.equal(nineFetches.length, 9);
      const rgbSamplesPass2: [number, number, number][] = meshes
        .map((m) => (m.material as THREE.MeshBasicMaterial).map)
        .filter((map): map is THREE.DataTexture => map instanceof THREE.DataTexture)
        .map((tex): [number, number, number] => {
          const d = tex.image.data as Uint8Array;
          return [d[0]!, d[1]!, d[2]!];
        });
      assert.deepEqual(rgbSamplesPass2, nineColors);

      // Demand drops to 0 (viewer looks away): endReadyPass trims prior overflow (9 -> 8, evicting oldest s0),
      // so turning back refetches only the 1 trimmed entry (total 10 fetches) rather than all 9!
      nineViewer.lookAt(0, 1, 10);
      nineViewer.updateMatrixWorld(true);
      await nineGraphics.ready?.(nineViewer, 0);
      assert.equal(nineFetches.length, 9);

      nineViewer.lookAt(0, 1, 0);
      nineViewer.updateMatrixWorld(true);
      await nineGraphics.ready?.(nineViewer, 0);
      assert.equal(nineFetches.length, 10);
      assert.equal(nineFetches[9], "wall/s0.ppm");
    } finally {
      nineGraphics.dispose();
    }

    // 2. Single prop transitioning A -> B -> no graphic -> A through AutoMovieRenderFilm.subject:
    //    only the active key's root stays visible, 0 roots visible at no graphic, A re-activates
    //    cleanly without selecting a stale root, and dispose detaches every root!
    const graphicA: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 100 },
      background: { r: 0.9, g: 0.1, b: 0.1, a: null, hex: null },
      layers: [],
    };
    const graphicB: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 100 },
      background: { r: 0.1, g: 0.1, b: 0.9, a: null, hex: null },
      layers: [],
    };
    const boothModel: IAutoMovieModel = {
      ...kiosk(2),
      id: "transition-booth",
      materials: [
        {
          id: "frame",
          name: "frame",
          baseColor: { r: 0.2, g: 0.2, b: 0.2, a: 1, hex: null },
          metallic: 0,
          roughness: 0.8,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
        },
      ],
      parts: [
        {
          id: "housing",
          name: "housing",
          material: "frame",
          attachedBone: null,
          transform: null,
          geometry: {
            type: "primitive",
            shape: { type: "box", width: 2, height: 1, depth: 0.1 },
          },
        },
      ],
    };

    const baseProd = createTestProduction([{ shot: "desk", duration: 4 }]);
    const prod = Object.assign(Object.create(baseProd), {
      layer: (_entryId: string, seconds: number) => ({
        success: true as const,
        value: {
          view: {
            shotId: "desk",
            shotSecond: seconds,
            draws: [{ placement: "booth", model: boothModel }],
            surfaceGraphics:
              seconds < 1
                ? [{ node: "booth", surface: "screen", key: 0, graphic: graphicA }]
                : seconds < 2
                  ? [{ node: "booth", surface: "screen", key: 1, graphic: graphicB }]
                  : seconds < 3
                    ? []
                    : [{ node: "booth", surface: "screen", key: 0, graphic: graphicA }],
            fonts: [],
          },
        },
      }),
    });
    const scene: THREE.Scene = new THREE.Scene();
    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    cam.position.set(0, 1, 5);
    cam.lookAt(0, 1, 0);
    cam.updateMatrixWorld(true);

    const subject = await AutoMovieRenderFilm.subject("key-transition-film", {
      durationSeconds: 4,
      fps: 24,
      create: async () => ({
        scene,
        camera: cam,
        playback: { production: prod },
        seek: (): void => undefined,
        dispose: (): void => undefined,
      }),
    }).create();

    function graphicRoots(): THREE.Object3D[] {
      const label: string = surfaceGraphicNodeName("booth", "screen");
      const found: THREE.Object3D[] = [];
      scene.traverse((obj: THREE.Object3D): void => {
        if (obj.name === label) found.push(obj);
      });
      return found;
    }

    try {
      // Phase A (t = 0.5): exactly 1 root mounted and visible.
      await subject.seek(0.5);
      const rootsAtA1 = graphicRoots();
      assert.equal(rootsAtA1.length, 1);
      const rootA = rootsAtA1[0]!;
      assert.equal(rootA.visible, true);

      // Phase B (t = 1.5): second root mounted for key 1, old root A hidden, only root B visible!
      await subject.seek(1.5);
      const rootsAtB = graphicRoots();
      assert.equal(rootsAtB.length, 2);
      const rootB = rootsAtB.find((r) => r !== rootA)!;
      assert.equal(rootA.visible, false);
      assert.equal(rootB.visible, true);

      // Phase None (t = 2.5): 0 graphic roots visible!
      await subject.seek(2.5);
      assert.equal(rootA.visible, false);
      assert.equal(rootB.visible, false);

      // Return to Phase A (t = 3.5): reuses existing root A (still 2 roots total), only root A visible!
      await subject.seek(3.5);
      assert.equal(graphicRoots().length, 2);
      assert.equal(rootA.visible, true);
      assert.equal(rootB.visible, false);
    } finally {
      subject.dispose();
    }
    assert.equal(graphicRoots().length, 0);
  });

  test("uses the scheduled set inside a monitor", async (): Promise<void> => {
    const monitorGraphic: IAutoMovieSurfaceGraphic = {
      emission: { kind: "emissive", luminance: 100 },
      background: { r: 0.1, g: 0.1, b: 0.1, a: null, hex: null },
      layers: [
        {
          kind: "shot",
          x: 0,
          y: 0,
          width: 1,
          height: 1,
          shot: "corridor",
          trimStart: 1.5,
          trimEnd: 5.0,
          rate: 0.5,
          afterEnd: "hold",
          pixels: 64,
        },
      ],
    };
    const makeBoxModel = (id: string, width: number = 1): IAutoMovieModel => ({
      ...kiosk(width),
      id,
      materials: [
        {
          id: "mat",
          name: "mat",
          baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: null },
          metallic: 0,
          roughness: 0.8,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
        },
      ],
      parts: [
        {
          id: "body",
          name: "body",
          material: "mat",
          attachedBone: null,
          transform: null,
          geometry: { type: "primitive", shape: { type: "box", width, height: 1, depth: 0.2 } },
        },
      ],
    });
    const guardDeskModel: IAutoMovieModel = makeBoxModel("guard-desk", 2);
    const corridorWallModel: IAutoMovieModel = makeBoxModel("corridor-wall", 2);
    const lampPub: IAutoMovieModelPublication = {
      type: "model-publication",
      id: "pub:corridor-lamp",
      model: {
        id: "corridor-lamp",
        name: "corridor-lamp",
        parts: corridorWallModel.parts,
        affordances: [],
        materials: corridorWallModel.materials,
        images: [],
      },
    } as unknown as IAutoMovieModelPublication;
    const corridorInstances: IAutoMovieCompilerEnvironment.IInstances = {
      path: ["corridor", "lamps"],
      frame: { position: { x: 0, y: 2, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      prototypes: [{ id: "lamp", model: lampPub }],
      transforms: [
        {
          id: "lamp-0",
          prototype: "lamp",
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      ],
    };
    const guardMedia = [{ scattering: 0.02, absorption: 0.01, anisotropy: 0.1 }];
    const corridorMedia = [{ scattering: 0.25, absorption: 0.15, anisotropy: 0.5 }];

    const baseProd = createTestProduction([
      { shot: "guard-room", duration: 5 },
      { shot: "corridor", duration: 5 },
    ]);
    let lookAtMonitor: boolean = false;
    let corridorLayerReads: number = 0;
    const bodyWrites: { readonly entry: string; readonly present: boolean; readonly x: number }[] = [];
    const prod: IAutoMovieProductionReader = Object.assign(
      Object.create(baseProd) as IAutoMovieProductionReader,
      {
        layerStaged(entryId: string, productionSecond: number) {
          const isCorridor: boolean = entryId === "play-1";
          const local: number = isCorridor ? productionSecond - 5 : productionSecond;
          return {
            success: true as const,
            value: {
              motion: {
                staging: isCorridor ? "st-corridor" : "st-guard",
                tolerance: { distance: 0.01, angle: 0.1, time: 0.001 },
                duration: 5,
                bodies: [{ id: isCorridor ? "bot" : "guard", rig: { bones: [], coordinates: [], sounds: {} } }],
              },
              sample: {
                second: local,
                side: "right" as const,
                relations: new Int32Array(0),
                bodies: [
                  {
                    type: "present" as const,
                    frames: Float64Array.of(isCorridor ? 10 + local : 0, 0, -2, 0, 0, 0, 1),
                    values: new Float64Array(0),
                    velocities: null,
                    rates: null,
                    loose: [],
                    looseSpeeds: null,
                    cells: [],
                  },
                ],
              },
            },
          };
        },
        layer(entryId: string, productionSecond: number) {
          if (entryId === "play-1") {
            ++corridorLayerReads;
            const local: number = productionSecond - 5;
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entryId,
                view: {
                  shotId: "corridor",
                  shotSecond: local,
                  camera: {
                    position: { x: 10, y: 1.5, z: -2 + local },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                  draws: [{ placement: "corridor/wall", model: corridorWallModel }],
                  instances: [corridorInstances],
                  media: corridorMedia,
                  surfaceGraphics: [],
                  practicalSurfaces: [],
                  flames: [],
                  fonts: [],
                },
              },
            };
          }
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId,
              view: {
                shotId: "guard-room",
                shotSecond: productionSecond,
                camera: {
                  position: { x: 0, y: 1, z: 5 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
                draws: [{ placement: "booth", model: guardDeskModel }],
                instances: [],
                media: guardMedia,
                surfaceGraphics: [{ node: "booth", surface: "screen", key: 0, graphic: monitorGraphic }],
                practicalSurfaces: [],
                flames: [],
                fonts: [],
              },
            },
          };
        },
      },
    );

    // Start with an empty scene and a camera-only seek/seekShot hook (zero manual group toggling!).
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    const guardBodyObj = new THREE.Group();
    const botBodyObj = new THREE.Group();
    scene.add(guardBodyObj, botBodyObj);

    const subject = await AutoMovieRenderFilm.subject("monitor-scheduled-set-8994", {
      durationSeconds: 10,
      fps: 24,
      create: async () => ({
        scene,
        camera,
        playback: {
          production: prod,
          bodies: (
            entryId: string,
          ): Readonly<Record<string, IAutoMovieRenderFilmProduction.IStagedBody>> => {
            if (entryId === "play-1") {
              return {
                bot: {
                  object: botBodyObj,
                  write: (state): void => {
                    if (state.type === "present") {
                      botBodyObj.visible = true;
                      const x: number = state.frames[0]!;
                      botBodyObj.position.set(x, 0, -2);
                      bodyWrites.push({ entry: "play-1", present: true, x });
                    } else {
                      botBodyObj.visible = false;
                      bodyWrites.push({ entry: "play-1", present: false, x: NaN });
                    }
                  },
                },
              };
            }
            return {
              guard: {
                object: guardBodyObj,
                write: (state): void => {
                  const present: boolean = state.type === "present";
                  guardBodyObj.visible = present;
                  bodyWrites.push({ entry: "play-0", present, x: 0 });
                },
              },
            };
          },
        },
        seek: (seconds: number): void => {
          if (seconds < 5) {
            camera.position.set(0, 1, 5);
            if (lookAtMonitor) camera.lookAt(0, 1, 0);
            else camera.lookAt(0, 1, 10);
          } else {
            camera.position.set(10, 1.5, -2 + (seconds - 5));
            camera.lookAt(10, 1.5, -8);
          }
          camera.updateMatrixWorld(true);
        },
        seekShot: (shot: string, time: number): void => {
          if (shot === "corridor") {
            camera.position.set(10, 1.5, -2 + time);
            camera.lookAt(10, 1.5, -8);
          } else {
            camera.position.set(0, 1, 5);
            if (lookAtMonitor) camera.lookAt(0, 1, 0);
            else camera.lookAt(0, 1, 10);
          }
          camera.updateMatrixWorld(true);
        },
        dispose: (): void => undefined,
      }),
    }).create();

    let throwInNestedRender: boolean = false;
    const nestedSnapshots: {
      readonly guardRootVisible: boolean;
      readonly corridorRootVisible: boolean;
      readonly hasCorridorInstance: boolean;
      readonly botVisible: boolean;
      readonly botX: number;
      readonly guardVisible: boolean;
      readonly media: ReturnType<typeof readSceneMedia>;
    }[] = [];

    const hostRenderer = Object.assign(
      renderer((target): void => {
        if (target === null) return;
        const guardRoot = scene.getObjectByName("environment:draw-groups:play-0");
        const corridorRoot = scene.getObjectByName("environment:draw-groups:play-1");
        const lampInst = corridorRoot?.getObjectByName("corridor/lamps/lamp-0");
        nestedSnapshots.push({
          guardRootVisible: guardRoot?.visible ?? false,
          corridorRootVisible: corridorRoot?.visible ?? false,
          hasCorridorInstance: lampInst !== undefined,
          botVisible: botBodyObj.visible,
          botX: botBodyObj.position.x,
          guardVisible: guardBodyObj.visible,
          media: readSceneMedia(scene),
        });
        if (throwInNestedRender) throw new Error("nested-render-failed");
      }),
      {
        getViewport: (v: THREE.Vector4) => v,
        setViewport: (): void => undefined,
        getScissor: (v: THREE.Vector4) => v,
        setScissor: (): void => undefined,
        getScissorTest: (): boolean => false,
        setScissorTest: (): void => undefined,
      },
    ) as unknown as THREE.WebGLRenderer;

    try {
      // 1. Off-screen: zero hidden target work!
      lookAtMonitor = false;
      await subject.seek(1.0);
      AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, 1.0);
      assert.equal(corridorLayerReads, 0);
      assert.equal(nestedSnapshots.length, 0);

      // 2. Visible at t = 1.0 -> monitor shows corridor at source 1.5 + 0.5*1.0 = 2.0 s:
      //    corridor draw, instance, body (botX = 12), and corridorMedia active; guard room hidden;
      //    then outer guard-room set, body, and guardMedia restored after render!
      lookAtMonitor = true;
      await subject.seek(1.0);
      AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, 1.0);
      assert.equal(nestedSnapshots.length, 1);
      assert.deepEqual(nestedSnapshots[0], {
        guardRootVisible: false,
        corridorRootVisible: true,
        hasCorridorInstance: true,
        botVisible: true,
        botX: 12,
        guardVisible: false,
        media: corridorMedia,
      });
      assert.equal(scene.getObjectByName("environment:draw-groups:play-0")?.visible, true);
      assert.equal(scene.getObjectByName("environment:draw-groups:play-1")?.visible, false);
      assert.equal(guardBodyObj.visible, true);
      assert.equal(botBodyObj.visible, false);
      assert.deepEqual(readSceneMedia(scene), guardMedia);

      // 3. Failure during nested render STILL restores outer guard room set, body, and media!
      throwInNestedRender = true;
      await subject.seek(2.0);
      assert.throws(
        () => AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, 2.0),
        /nested-render-failed/u,
      );
      throwInNestedRender = false;
      assert.equal(scene.getObjectByName("environment:draw-groups:play-0")?.visible, true);
      assert.equal(scene.getObjectByName("environment:draw-groups:play-1")?.visible, false);
      assert.equal(guardBodyObj.visible, true);
      assert.equal(botBodyObj.visible, false);
      assert.deepEqual(readSceneMedia(scene), guardMedia);

      // 4. Reverse seek back to t = 1.0 renders corridor source 2.0 again and restores outer guard room.
      await subject.seek(1.0);
      AutoMovieRenderDraw.preparePlacedScene(subject, hostRenderer, 1.0);
      assert.equal(nestedSnapshots.at(-1)?.botX, 12);
      assert.equal(scene.getObjectByName("environment:draw-groups:play-0")?.visible, true);
      assert.equal(guardBodyObj.visible, true);
      assert.deepEqual(readSceneMedia(scene), guardMedia);
      assert.ok(bodyWrites.some((w) => w.entry === "play-1" && w.present && w.x === 12));
    } finally {
      subject.dispose();
    }
  });

  test("keeps scoped signs on their own surfaces", async (): Promise<void> => {
    const makeScopedSign = (
      width: number,
      surfaceId: string = "screen",
    ): IAutoMovieModel => ({
      id: "sign",
      name: null,
      origin: "generated",
      parts: [
        {
          id: "panel",
          name: "panel",
          material: "mat",
          attachedBone: null,
          transform: null,
          geometry: {
            type: "primitive",
            shape: { type: "box", width, height: 0.6, depth: 0.05 },
          },
        },
      ],
      body: null,
      materials: [
        {
          id: "mat",
          name: "mat",
          baseColor: { r: 0.2, g: 0.2, b: 0.2, a: 1, hex: null },
          metallic: 0,
          roughness: 0.8,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
        },
      ],
      asset: null,
      affordances: [
        {
          id: surfaceId,
          frame: { ...identity, translation: { x: 0, y: 1, z: 0 } },
          extent: null,
          width,
          depth: 0.5,
        },
      ],
    });

    const signSmall: IAutoMovieModel = makeScopedSign(0.4, "screen");
    const signLarge: IAutoMovieModel = makeScopedSign(1.2, "screen");
    const signAltFace: IAutoMovieModel = makeScopedSign(0.8, "badge");

    const baseProd = createTestProduction([{ shot: "signs", duration: 3 }]);
    const prod: IAutoMovieProductionReader = Object.assign(
      Object.create(baseProd) as IAutoMovieProductionReader,
      {
        layer(_entryId: string, seconds: number) {
          const reversed: boolean = seconds >= 1 && seconds < 2;
          const draws: IAutoMovieCompilerEnvironment.IDraw[] = reversed
            ? [
                { placement: "sign/large", model: signLarge },
                { placement: "sign/small", model: signSmall },
                { placement: "sign/alt", model: signAltFace },
              ]
            : [
                { placement: "sign/small", model: signSmall },
                { placement: "sign/large", model: signLarge },
                { placement: "sign/alt", model: signAltFace },
              ];
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId: "play-0",
              view: {
                shotId: "signs",
                shotSecond: seconds,
                environment: {
                  id: "env-8995",
                  key: reversed ? "rev" : "fwd",
                  placements: [
                    { id: "sign/small", entryId: "sign/small", path: ["sign", "small"], iterations: [], frame: { position: { x: -2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, model: null, bounds: null, anchored: false, anchoredParts: [] },
                    { id: "sign/large", entryId: "sign/large", path: ["sign", "large"], iterations: [], frame: { position: { x: 2, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, model: null, bounds: null, anchored: false, anchoredParts: [] },
                    { id: "sign/alt", entryId: "sign/alt", path: ["sign", "alt"], iterations: [], frame: { position: { x: 0, y: 0, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, model: null, bounds: null, anchored: false, anchoredParts: [] },
                  ],
                  spaces: [],
                },
                draws,
                instances: [],
                surfaceGraphics: [
                  { node: "sign/small", surface: "screen", key: 0, graphic: plain },
                  { node: "sign/large", surface: "screen", key: 0, graphic: plain },
                  { node: "sign/alt", surface: "badge", key: 0, graphic: plain },
                  { node: "sign/alt", surface: "missing-face", key: 0, graphic: plain },
                ],
                practicalSurfaces: [],
                flames: [],
                fonts: [],
              },
            },
          };
        },
      },
    );

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    const subject = await AutoMovieRenderFilm.subject("scoped-signs-8995", {
      durationSeconds: 3,
      fps: 24,
      create: async () => ({
        scene,
        camera,
        playback: { production: prod },
        seek: (): void => undefined,
        dispose: (): void => undefined,
      }),
    }).create();

    const widthOfGraphic = (node: string, surface: string): number => {
      scene.updateMatrixWorld(true);
      const root = scene.getObjectByName(surfaceGraphicNodeName(node, surface));
      assert.ok(root !== undefined, `expected graphic root for ${node}/${surface}`);
      const box = new THREE.Box3().setFromObject(root);
      return box.max.x - box.min.x;
    };

    try {
      await subject.seek(0.25);
      // Both scoped models share id "sign" yet MUST bind their own 0.4 m vs 1.2 m vs 0.8 m surface extents!
      assert.ok(Math.abs(widthOfGraphic("sign/small", "screen") - 0.4) < 1e-3);
      assert.ok(Math.abs(widthOfGraphic("sign/large", "screen") - 1.2) < 1e-3);
      assert.ok(Math.abs(widthOfGraphic("sign/alt", "badge") - 0.8) < 1e-3);
      // Picking hits sign/large at its mounted placement (box centered at y = 0, x = 2).
      camera.position.set(2, 0, 2);
      camera.lookAt(2, 0, 0);
      camera.updateMatrixWorld(true);
      const hit = AutoMovieRenderInspection.pick({ scene, camera, point: { u: 0.5, v: 0.5 } });
      assert.ok(hit.hits.length >= 1);
      assert.equal(hit.hits[0]?.attributes.find((a) => a.id === "node")?.value, "sign/large");

      // Partial error from missing-face on sign/alt MUST surface in diagnostics while keeping valid signs usable!
      const diag = subject.inspectPlaced?.({
        time: { filmTime: 0.25 },
        scene,
        camera,
        width: 64,
        height: 64,
        mode: "capture",
      });
      assert.ok(
        diag !== undefined &&
          diag.findings.some((f) => f.message.includes("missing-face") || f.paths.includes("sign/alt")),
        "partial surface-graphics error must surface in inspection diagnostics",
      );

      // Reordering draws at t = 1.25 preserves exact per-placement extents.
      await subject.seek(1.25);
      assert.ok(Math.abs(widthOfGraphic("sign/small", "screen") - 0.4) < 1e-3);
      assert.ok(Math.abs(widthOfGraphic("sign/large", "screen") - 1.2) < 1e-3);
    } finally {
      subject.dispose();
    }

    // Warm-read work-count proof for 8 and 16 signs: warm seeks must NOT rescan view.draws!
    for (const count of [8, 16]) {
      const signModels = Array.from({ length: count }, (_, i) => makeScopedSign(0.4 + i * 0.05, "screen"));
      const rawDraws = signModels.map((model, i) => ({ placement: `s/${i}`, model }));
      const graphics = signModels.map((_, i) => ({ node: `s/${i}`, surface: "screen", key: 0, graphic: plain }));
      let drawIterationReads: number = 0;
      const countedDraws = new Proxy(rawDraws, {
        get(target, prop, receiver) {
          if (prop === Symbol.iterator || prop === "map") ++drawIterationReads;
          const v: unknown = Reflect.get(target, prop, receiver);
          return typeof v === "function" ? v.bind(target) : v;
        },
      });
      const baseN = createTestProduction([{ shot: "many", duration: 2 }]);
      const prodN: IAutoMovieProductionReader = Object.assign(
        Object.create(baseN) as IAutoMovieProductionReader,
        {
          layer(_entryId: string, seconds: number) {
            return {
              success: true as const,
              value: {
                type: "play" as const,
                entryId: "play-0",
                view: {
                  shotId: "many",
                  shotSecond: seconds,
                  draws: countedDraws,
                  instances: [],
                  surfaceGraphics: graphics,
                  practicalSurfaces: [],
                  flames: [],
                  fonts: [],
                },
              },
            };
          },
        },
      );
      const sceneN = new THREE.Scene();
      const subjN = await AutoMovieRenderFilm.subject(`signs-${count}`, {
        durationSeconds: 2,
        fps: 24,
        create: async () => ({
          scene: sceneN,
          camera: new THREE.PerspectiveCamera(),
          playback: { production: prodN },
          seek: (): void => undefined,
          dispose: (): void => undefined,
        }),
      }).create();
      try {
        await subjN.seek(0.1);
        const afterCold: number = drawIterationReads;
        await subjN.seek(0.2);
        await subjN.seek(0.3);
        // Warm hits with identical signature must not re-iterate draws on every seek!
        assert.equal(drawIterationReads, afterCold, `warm seeks re-iterated draws for N=${count}`);
      } finally {
        subjN.dispose();
      }
    }
  });

  test("prepares multiple keys over one relief surface", async (): Promise<void> => {
    const surface = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 1, 4, 4).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial(),
    );
    surface.position.set(0, 1, 0);
    const parts = new Map<string, THREE.Object3D>([["screen-surface", surface]]);
    const color = { r: 1, g: 0, b: 0, a: null, hex: null };
    const keys: IAutoMovieSurfaceGraphicTrack.IKey[] = [0, 1].map(
      (time): IAutoMovieSurfaceGraphicTrack.IKey => ({
        time,
        graphic: {
          ...plain,
          layers: [
            {
              kind: "rect",
              color,
              x: 0.2 * time,
              y: 0.2,
              width: 0.2,
              height: 0.2,
            },
          ],
        },
      }),
    );
    const [props, prop] = setup(keys, kiosk(2), parts);
    const prepared = await prepare(props);
    assert.ok(prepared.success);
    const groups = keyGroups(prop);
    assert.equal(groups.length, 2);
    const pictures = groups.map((group): string[] =>
      group.children.map((child): string => {
        assert.ok(child instanceof THREE.Mesh);
        return JSON.stringify([
          child.renderOrder,
          Array.from(child.geometry.getAttribute("position").array),
        ]);
      }),
    );
    assert.notDeepEqual(pictures[0], pictures[1]);
    assert.ok(
      groups[0]!.children.some(
        (child): boolean =>
          child instanceof THREE.Mesh &&
          child.geometry.getAttribute("position").count > 6,
      ),
    );
    assert.equal(
      readDrawFaults(prop.object).filter(({ code }) => code === "graphic-flat")
        .length,
      0,
    );
    prepared.value.dispose();
  });
});
