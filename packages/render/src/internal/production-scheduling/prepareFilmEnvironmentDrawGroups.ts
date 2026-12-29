import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieFilmView,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMedium,
  IAutoMovieProductionReader,
  IAutoMovieRigidTransform,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";
import * as THREE from "three";

import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import type { IImageProxy } from "../image-proxy/IImageProxy";
import { bakeObjectProxyRgba } from "../image-proxy/bakeObjectProxyRgba";
import type { ICertifiedModelLod } from "../model-lod/ICertifiedModelLod";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import type { IEnvironmentDrawGroups } from "../scene-assembly/IEnvironmentDrawGroups";
import { prepareEnvironmentDrawGroups } from "../scene-assembly/prepareEnvironmentDrawGroups";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { applySceneMedia } from "../volumetric-lighting/applySceneMedia";

const AUTOMATIC_LOD_ERRORS: readonly number[] = [0.005, 0.02];
const AUTOMATIC_PROXY_ATLAS_SIZE: number = 64;
const MAX_PROXY_CAMERA_SAMPLES: number = 16;

/**
 * Mount environment prototype instance sets (`IAutoMovieFilmView.instances`)
 * and any unmounted environment draws (`IAutoMovieFilmView.draws`) from a
 * production reader's active film view directly into the production's scene
 * (#8760), automatically admitting camera-independent `#8763` certified model
 * LODs and cost-bounded `#8764` baked image proxies whenever profitable.
 *
 * - Existing placements already present in the scene (registered via
 *   `SCENE_NODE_IDS` or `userData.automovieInstancePath`) are never duplicated.
 * - Unprofitable single-use sources, small meshes, wide camera orbits,
 *   deforming/transparent meshes and exact/auxiliary/shadow passes retain
 *   exact original geometry automatically.
 * - Preserves layer refusal/warning findings in diagnostics, toggles cleanly
 *   across shots and releases all templates, LODs and proxy atlases on dispose.
 */
export function prepareFilmEnvironmentDrawGroups(
  production: IAutoMovieProductionReader,
  scene: THREE.Scene,
  layout: IAutoMovieProductionReader["layout"] = production.layout,
  prepared?: ReturnType<typeof preparePlacedPlay>,
  readLayer?: (
    entryId: string,
    seconds: number,
  ) => ReturnType<IAutoMovieProductionReader["layer"]>,
): {
  place(
    seconds: number,
    placed?: {
      readonly shot: string;
      readonly time: number;
      readonly entryId?: string;
    },
  ): void;
  diagnostics(): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">;
  dispose(): void;
} {
  const playAt: ReturnType<typeof preparePlacedPlay> =
    prepared ?? preparePlacedPlay(production, layout);
  const fetchLayer:
    | ((
        entryId: string,
        seconds: number,
      ) => ReturnType<IAutoMovieProductionReader["layer"]>)
    | undefined =
    readLayer ??
    (typeof production.layer === "function"
      ? (entryId: string, seconds: number) => production.layer(entryId, seconds)
      : undefined);
  const mountedByEntry: Map<string, IEnvironmentDrawGroups | null> = new Map();
  const managedRoots: Set<THREE.Object3D> = new Set();
  const entryLightingDigests: Map<string, string> = new Map();
  const entryLastSeconds: Map<string, number> = new Map();
  const entryTracksRiding: Map<string, boolean> = new Map();
  const entryTracksMedia: Map<string, boolean> = new Map();
  const entryMovedRidingIds: Map<string, Set<string>> = new Map();
  const entryLastRidingDeltas: Map<
    string,
    Readonly<Record<string, IAutoMovieRigidTransform>> | undefined
  > = new Map();
  let lastAppliedMedia: readonly IAutoMovieMedium[] | undefined;
  let hasAppliedMedia: boolean = false;
  const entryDiagnostics: Map<
    string,
    Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">
  > = new Map();

  function syncSceneMedia(media: readonly IAutoMovieMedium[] | undefined): void {
    if (media === undefined) {
      if (hasAppliedMedia) {
        applySceneMedia(scene, undefined);
        lastAppliedMedia = undefined;
        hasAppliedMedia = false;
      }
      return;
    }
    if (hasAppliedMedia && media === lastAppliedMedia) return;
    applySceneMedia(scene, media);
    lastAppliedMedia = media;
    hasAppliedMedia = media.length > 0;
  }
  let lastDiagnostics: Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  > = { findings: [], coverage: [] };
  let activeEntry: string | null = null;
  let disposed: boolean = false;

  function collectExistingScenePaths(): Set<string> {
    const existing: Set<string> = new Set();
    const stack: THREE.Object3D[] = [scene];
    while (stack.length > 0) {
      const object: THREE.Object3D = stack.pop()!;
      if (managedRoots.has(object)) continue;
      const nodeId: string | undefined = SCENE_NODE_IDS.get(object);
      if (nodeId !== undefined) existing.add(nodeId);
      const instancePath: unknown = object.userData.automovieInstancePath;
      if (typeof instancePath === "string") existing.add(instancePath);
      for (const child of object.children) stack.push(child);
    }
    return existing;
  }

  function sampleEntryCameras(
    entryId: string,
  ): readonly Pick<IAutoMovieFilmView, "camera" | "projection">[] {
    if (typeof production.layerCamera !== "function") return [];
    const span: IAutoMovieSequenceDisplay.ISpan | undefined =
      layout.entries.find(
        (candidate: IAutoMovieSequenceDisplay.ISpan): boolean =>
          candidate.entryId === entryId,
      );
    if (span === undefined) return [];
    const duration: number = span.activeEnd - span.activeStart;
    // Guard against empty or unbounded entry duration before dividing into frame samples.
    if (duration <= 0 || duration === Infinity) return [];
    const fps: number =
      production.rate.denominator > 0
        ? production.rate.numerator / production.rate.denominator
        : 24;
    const totalFrames: number = Math.max(1, Math.floor(duration * fps));
    if (totalFrames < 2) return [];
    const sampleCount: number = Math.min(totalFrames, MAX_PROXY_CAMERA_SAMPLES);
    const cameras: Pick<IAutoMovieFilmView, "camera" | "projection">[] = [];
    for (let i: number = 0; i < sampleCount; ++i) {
      const t: number =
        span.activeStart + ((i + 0.5) / sampleCount) * duration;
      const read = production.layerCamera(entryId, t);
      if (read.success && read.value !== null) cameras.push(read.value);
    }
    return cameras;
  }

  function buildAutomaticProxySpec(
    occurrence: IEnvironmentDrawGroups.IOccurrence,
    cameras: readonly Pick<IAutoMovieFilmView, "camera" | "projection">[],
    lightingDigest: string,
    dynamicNodes: ReadonlySet<string>,
  ): Omit<IImageProxy.IPrepareProps, "original"> | undefined {
    if (cameras.length < 2 || dynamicNodes.has(occurrence.path))
      return undefined;

    let fullTriangles: number = 0;
    let reducedTriangles: number = 0;
    let hasUnsupportedAppearance: boolean = false;
    const materialTokens: string[] = [];
    const localBox: THREE.Box3 = new THREE.Box3();
    const meshBox: THREE.Box3 = new THREE.Box3();

    updateWorldPlacement(occurrence.group);
    occurrence.group.updateMatrixWorld(true);
    const invGroupWorld: THREE.Matrix4 = new THREE.Matrix4()
      .copy(occurrence.group.matrixWorld)
      .invert();
    const childToGroup: THREE.Matrix4 = new THREE.Matrix4();

    occurrence.instance.model.object.traverse((child: THREE.Object3D): void => {
      if (!(child instanceof THREE.Mesh)) return;
      if (
        child instanceof THREE.SkinnedMesh ||
        (child.morphTargetInfluences !== undefined &&
          child.morphTargetInfluences.length > 0) ||
        child.geometry.hasAttribute("color")
      ) {
        hasUnsupportedAppearance = true;
      }
      if (Array.isArray(child.material)) {
        hasUnsupportedAppearance = true;
      } else {
        const mat: THREE.Material = child.material;
        if (mat instanceof THREE.MeshStandardMaterial) {
          if (
            mat.transparent ||
            mat.alphaTest > 0 ||
            mat.metalness > 0 ||
            (mat instanceof THREE.MeshPhysicalMaterial &&
              (mat.transmission > 0 ||
                mat.clearcoat > 0 ||
                mat.sheen > 0 ||
                mat.iridescence > 0)) ||
            mat.map !== null ||
            mat.normalMap !== null ||
            mat.roughnessMap !== null ||
            mat.metalnessMap !== null ||
            mat.emissiveMap !== null ||
            mat.aoMap !== null ||
            mat.displacementMap !== null ||
            mat.alphaMap !== null
          ) {
            hasUnsupportedAppearance = true;
          }
          materialTokens.push(
            `std:${mat.color.getHexString()}:${mat.emissive.getHexString()}:${mat.emissiveIntensity}:${mat.roughness}:${mat.metalness}`,
          );
        } else if (mat instanceof THREE.MeshLambertMaterial) {
          if (
            mat.transparent ||
            mat.alphaTest > 0 ||
            mat.map !== null ||
            mat.alphaMap !== null ||
            mat.emissiveMap !== null ||
            mat.aoMap !== null ||
            mat.envMap !== null ||
            mat.specularMap !== null
          ) {
            hasUnsupportedAppearance = true;
          }
          materialTokens.push(
            `lambert:${mat.color.getHexString()}:${mat.emissive.getHexString()}:${mat.emissiveIntensity}`,
          );
        } else if (mat instanceof THREE.MeshBasicMaterial) {
          if (mat.transparent || mat.alphaTest > 0 || mat.map !== null || mat.alphaMap !== null) {
            hasUnsupportedAppearance = true;
          }
          materialTokens.push(`basic:${mat.color.getHexString()}`);
        } else {
          hasUnsupportedAppearance = true;
        }
      }
      const idx = child.geometry.getIndex();
      const pos = child.geometry.getAttribute("position");
      const tris: number =
        idx !== null
          ? Math.floor(idx.count / 3)
          : pos !== undefined
            ? Math.floor(pos.count / 3)
            : 0;
      fullTriangles += tris;

      const attachedLod = child.userData.automovieCertifiedLod as
        | { readonly lod: ICertifiedModelLod }
        | undefined;
      if (attachedLod !== undefined && attachedLod.lod.tiers.length > 1) {
        reducedTriangles +=
          attachedLod.lod.tiers[attachedLod.lod.tiers.length - 1]!.triangles;
      } else {
        reducedTriangles += tris;
      }

      if (pos instanceof THREE.BufferAttribute && pos.count > 0) {
        // Transform child bounds into occurrence.group's local frame so
        // translated/rotated child meshes stay accurately inside the sphere.
        childToGroup.multiplyMatrices(invGroupWorld, child.matrixWorld);
        meshBox.setFromBufferAttribute(pos).applyMatrix4(childToGroup);
        localBox.union(meshBox);
      }
    });

    if (hasUnsupportedAppearance || fullTriangles <= 0 || localBox.isEmpty())
      return undefined;

    const bounds: THREE.Sphere = localBox.getBoundingSphere(new THREE.Sphere());
    // Guard against degenerate or overflowed local bounding sphere before proxy projection.
    if (bounds.radius <= 0 || bounds.radius === Infinity) return undefined;

    updateWorldPlacement(occurrence.group);
    const invWorld: THREE.Matrix4 = new THREE.Matrix4()
      .copy(occurrence.group.matrixWorld)
      .invert();
    const centerWorld: THREE.Vector3 = bounds.center
      .clone()
      .applyMatrix4(occurrence.group.matrixWorld);
    const invRot: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(
      invWorld,
    );
    const objScale: number = Math.max(
      1e-6,
      AutoMovieGeometryMath.hypot(
        occurrence.group.matrixWorld.elements[0]!,
        occurrence.group.matrixWorld.elements[1]!,
        occurrence.group.matrixWorld.elements[2]!,
      ),
    );

    const uses: IImageProxy.IViewSample[] = [];
    let firstWorldDir: THREE.Vector3 | null = null;
    let firstWorldUp: THREE.Vector3 | null = null;
    let firstWorldDistance: number | null = null;

    for (let i: number = 0; i < cameras.length; ++i) {
      const sample = cameras[i]!;
      const camPos: THREE.Vector3 = new THREE.Vector3(
        sample.camera.position.x,
        sample.camera.position.y,
        sample.camera.position.z,
      );
      const offset: THREE.Vector3 = camPos.sub(centerWorld);
      const dist: number = offset.length();
      if (dist <= bounds.radius * objScale) continue;
      const worldDir: THREE.Vector3 = offset.clone().divideScalar(dist);
      const camQuat: THREE.Quaternion = new THREE.Quaternion(
        sample.camera.rotation.x,
        sample.camera.rotation.y,
        sample.camera.rotation.z,
        sample.camera.rotation.w,
      );
      const worldUp: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
        .applyQuaternion(camQuat)
        .normalize();
      if (firstWorldDir === null) {
        firstWorldDir = worldDir;
        firstWorldUp = worldUp;
        firstWorldDistance = dist;
      }
      const localDir: THREE.Vector3 = worldDir
        .clone()
        .applyQuaternion(invRot)
        .normalize();
      const localUp: THREE.Vector3 = worldUp
        .clone()
        .applyQuaternion(invRot)
        .normalize();
      uses.push({
        id: `frame-${i}`,
        pass: "beauty",
        projection: "perspective",
        viewDirection: { x: localDir.x, y: localDir.y, z: localDir.z },
        viewUp: { x: localUp.x, y: localUp.y, z: localUp.z },
        distance: dist / objScale,
      });
    }

    if (
      uses.length < 2 ||
      firstWorldDir === null ||
      firstWorldUp === null ||
      firstWorldDistance === null
    )
      return undefined;

    const bakeDir = {
      x: firstWorldDir.x,
      y: firstWorldDir.y,
      z: firstWorldDir.z,
    };
    const bakeUp = {
      x: firstWorldUp.x,
      y: firstWorldUp.y,
      z: firstWorldUp.z,
    };
    const bakeDistance: number = firstWorldDistance;

    return {
      source: {
        id: occurrence.path,
        sourceDigest: `${occurrence.prototypeId}:${fullTriangles}:${bounds.radius.toFixed(4)}`,
        materialDigest: `${occurrence.palette ?? "none"}:${materialTokens.join("|")}`,
        lightingDigest,
        fullTriangles,
        reducedTriangles,
        bounds,
      },
      uses,
      atlas: {
        width: AUTOMATIC_PROXY_ATLAS_SIZE,
        height: AUTOMATIC_PROXY_ATLAS_SIZE,
        bytesPerPixel: 4,
        maxParallaxAngleDegrees: 0.5,
        maxRollDegrees: 0.5,
        maxScaleRatio: 1.2,
        maxRadialParallaxRatio: 0.005,
        maxAtlasBytes: AUTOMATIC_PROXY_ATLAS_SIZE * AUTOMATIC_PROXY_ATLAS_SIZE * 4,
      },
      bakePixels: (width: number, height: number): Uint8Array =>
        bakeObjectProxyRgba(
          occurrence.group,
          bounds,
          bakeDir,
          bakeUp,
          width,
          height,
          bakeDistance,
          scene,
        ) ?? new Uint8Array(0),
    };
  }

  function viewLightingDigest(view: IAutoMovieFilmView): string {
    return JSON.stringify({
      lighting: view.lighting ?? null,
      flames: view.flames ?? null,
    });
  }

  function collectDynamicNodes(view: IAutoMovieFilmView): Set<string> {
    const nodes: Set<string> = new Set();
    for (const flame of view.flames ?? []) nodes.add(flame.node);
    for (const surface of view.practicalSurfaces ?? []) nodes.add(surface.node);
    for (const graphic of view.surfaceGraphics ?? []) nodes.add(graphic.node);
    return nodes;
  }

  function refreshMountedEntry(
    entryId: string,
    seconds: number,
    groups: IEnvironmentDrawGroups,
  ): boolean {
    if (
      entryLastSeconds.get(entryId) === seconds ||
      fetchLayer === undefined
    ) {
      return true;
    }
    const hasLiveProxy: boolean = groups.proxies.some(
      (proxy: IImageProxy): boolean => proxy.valid,
    );
    const tracksRidingFrames: boolean =
      entryTracksRiding.get(entryId) === true;
    const tracksMedia: boolean = entryTracksMedia.get(entryId) === true;
    if (!hasLiveProxy && !tracksRidingFrames && !tracksMedia) return true;
    const layerResult = fetchLayer(entryId, seconds);
    if (!layerResult.success || layerResult.value === null) {
      lastDiagnostics = projectInspectionResult(
        "environment-draw-groups",
        layerResult,
      );
      groups.root.visible = false;
      if (tracksMedia) syncSceneMedia(undefined);
      if (hasLiveProxy) {
        for (const proxy of groups.proxies) {
          if (!proxy.valid) continue;
          proxy.invalidate({
            sourceDigest: proxy.id,
            materialDigest: "film-layer-refused",
            lightingDigest: `refused:${seconds}`,
          });
        }
      }
      return false;
    }
    entryLastSeconds.set(entryId, seconds);
    const view: IAutoMovieFilmView = layerResult.value.view;
    if (tracksMedia) syncSceneMedia(view.media);
    if (tracksRidingFrames) {
      syncRidingPlacementDeltas(entryId, view, groups, seconds);
    }
    if (!hasLiveProxy) return true;
    const nextDigest: string = viewLightingDigest(view);
    const priorDigest: string | undefined = entryLightingDigests.get(entryId);
    const dynamicNodes: Set<string> = collectDynamicNodes(view);
    if (nextDigest !== priorDigest) {
      entryLightingDigests.set(entryId, nextDigest);
      for (const proxy of groups.proxies) {
        if (!proxy.valid) continue;
        proxy.invalidate({
          sourceDigest: proxy.id,
          materialDigest: "film-dynamic",
          lightingDigest: nextDigest,
        });
      }
      return true;
    }
    if (dynamicNodes.size > 0) {
      for (const proxy of groups.proxies) {
        if (!proxy.valid || !dynamicNodes.has(proxy.id)) continue;
        proxy.invalidate({
          sourceDigest: proxy.id,
          materialDigest: `film-dynamic-node:${seconds}`,
          lightingDigest: nextDigest,
        });
      }
    }
    return true;
  }

  function syncRidingPlacementDeltas(
    entryId: string,
    view: IAutoMovieFilmView,
    groups: IEnvironmentDrawGroups,
    seconds: number,
  ): void {
    const deltas: Readonly<Record<string, IAutoMovieRigidTransform>> | undefined =
      view.ridingPlacementDeltas;
    if (deltas === undefined) return;
    if (entryLastRidingDeltas.get(entryId) === deltas) return;
    entryLastRidingDeltas.set(entryId, deltas);

    let movedIds: Set<string> | undefined = entryMovedRidingIds.get(entryId);
    if (movedIds === undefined) {
      movedIds = new Set();
      entryMovedRidingIds.set(entryId, movedIds);
    }

    // Reset previously moved occurrences that returned to rest at this instant.
    for (const prevId of movedIds) {
      if (Object.hasOwn(deltas, prevId)) continue;
      const occ = groups.occurrences.get(prevId);
      if (occ !== undefined) {
        occ.setLocalTransform({
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        });
      }
      movedIds.delete(prevId);
    }

    // Apply owner-supplied rigid deltas directly from rest to posed frame.
    for (const [id, delta] of Object.entries(deltas)) {
      const occ = groups.occurrences.get(id);
      if (occ === undefined) continue;
      occ.setLocalTransform({
        position: delta.position,
        rotation: delta.rotation,
      });
      movedIds.add(id);
      for (const proxy of groups.proxies) {
        if (proxy.valid && proxy.id === id) {
          proxy.invalidate({
            sourceDigest: proxy.id,
            materialDigest: `riding-place:${seconds}`,
            lightingDigest: entryLightingDigests.get(entryId) ?? "",
          });
        }
      }
    }
  }

  function ensureEntry(
    entryId: string,
    seconds: number,
  ): { readonly groups: IEnvironmentDrawGroups | null; readonly visible: boolean } {
    if (mountedByEntry.has(entryId)) {
      lastDiagnostics = entryDiagnostics.get(entryId) ?? {
        findings: [],
        coverage: [],
      };
      const existing: IEnvironmentDrawGroups | null =
        mountedByEntry.get(entryId) ?? null;
      if (existing !== null) {
        const ok: boolean = refreshMountedEntry(entryId, seconds, existing);
        return { groups: existing, visible: ok };
      }
      if (entryTracksMedia.get(entryId) === true && fetchLayer !== undefined) {
        if (entryLastSeconds.get(entryId) !== seconds) {
          const mediaRead = fetchLayer(entryId, seconds);
          if (mediaRead.success && mediaRead.value !== null) {
            entryLastSeconds.set(entryId, seconds);
            syncSceneMedia(mediaRead.value.view.media);
          } else {
            syncSceneMedia(undefined);
          }
        }
      } else {
        syncSceneMedia(undefined);
      }
      return { groups: null, visible: false };
    }
    if (fetchLayer === undefined) {
      mountedByEntry.set(entryId, null);
      lastDiagnostics = { findings: [], coverage: [] };
      return { groups: null, visible: false };
    }
    const layerResult = fetchLayer(entryId, seconds);
    const projected: Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    > = projectInspectionResult("environment-draw-groups", layerResult);
    lastDiagnostics = projected;
    // Do not poison entry cache on a transient layer refusal so a later valid
    // time in the same entry still mounts its environment draw groups, while
    // preserving the refusal's findings for inspection diagnostics.
    if (!layerResult.success || layerResult.value === null) {
      return { groups: null, visible: false };
    }
    entryDiagnostics.set(entryId, projected);

    const view: IAutoMovieFilmView = layerResult.value.view;
    const tracksMedia: boolean = view.media !== undefined;
    entryTracksMedia.set(entryId, tracksMedia);
    syncSceneMedia(view.media);
    const draws: readonly IAutoMovieCompilerEnvironment.IDraw[] =
      view.draws ?? [];
    const instances: readonly IAutoMovieCompilerEnvironment.IInstances[] =
      view.instances ?? [];
    if (draws.length === 0 && instances.length === 0) {
      entryLastSeconds.set(entryId, seconds);
      mountedByEntry.set(entryId, null);
      return { groups: null, visible: false };
    }
    const existingPaths: Set<string> = collectExistingScenePaths();
    const unmountedDraws: IAutoMovieCompilerEnvironment.IDraw[] = draws.filter(
      (draw: IAutoMovieCompilerEnvironment.IDraw): boolean =>
        !existingPaths.has(draw.placement),
    );
    if (unmountedDraws.length === 0 && instances.length === 0) {
      entryLastSeconds.set(entryId, seconds);
      mountedByEntry.set(entryId, null);
      return { groups: null, visible: false };
    }
    const sampledCameras = sampleEntryCameras(entryId);
    const lightingDigest: string = viewLightingDigest(view);
    const dynamicNodes: Set<string> = collectDynamicNodes(view);

    const groups: IEnvironmentDrawGroups = prepareEnvironmentDrawGroups({
      draws: unmountedDraws,
      instances,
      existingPaths,
      resolvePaletteColor: (palette: string): THREE.Color | undefined => {
        if (!palette.startsWith("#")) return undefined;
        try {
          return new THREE.Color(palette);
        } catch {
          return undefined;
        }
      },
      // Automatically derive camera-independent certified #8763 LOD tiers for
      // profitable repeated environment prototypes (minUses=2 skips single-use).
      lod: {
        errors: AUTOMATIC_LOD_ERRORS,
        minUses: 2,
        options: { maxPixelError: 0.5 },
      },
      // Automatically admit cost-bounded #8764 baked image proxies only when
      // genuine multi-frame Film camera tracks prove net profitability vs both
      // original and #8763 reduced meshes.
      ...(sampledCameras.length < 2
        ? {}
        : {
            imageProxy: (
              occurrence: IEnvironmentDrawGroups.IOccurrence,
            ): Omit<IImageProxy.IPrepareProps, "original"> | undefined =>
              buildAutomaticProxySpec(
                occurrence,
                sampledCameras,
                lightingDigest,
                dynamicNodes,
              ),
          }),
    });
    if (groups.occurrences.size === 0 && groups.root.children.length === 0) {
      groups.dispose();
      mountedByEntry.set(entryId, null);
      return { groups: null, visible: false };
    }
    groups.root.name = `environment:draw-groups:${entryId}`;
    managedRoots.add(groups.root);
    scene.add(groups.root);
    entryLightingDigests.set(entryId, lightingDigest);
    entryLastSeconds.set(entryId, seconds);
    const tracksRiding: boolean = view.ridingPlacementDeltas !== undefined;
    entryTracksRiding.set(entryId, tracksRiding);
    if (tracksRiding) {
      syncRidingPlacementDeltas(entryId, view, groups, seconds);
    }
    mountedByEntry.set(entryId, groups);
    return { groups, visible: true };
  }

  return {
    place(seconds, placed): void {
      if (disposed) return;
      const entryId: string | null = playAt(seconds, placed)?.entryId ?? null;
      if (activeEntry !== null && activeEntry !== entryId) {
        const prev: IEnvironmentDrawGroups | null | undefined =
          mountedByEntry.get(activeEntry);
        if (prev !== null && prev !== undefined) prev.root.visible = false;
      }
      activeEntry = entryId;
      if (entryId === null) {
        syncSceneMedia(undefined);
        lastDiagnostics = { findings: [], coverage: [] };
        return;
      }
      const current = ensureEntry(entryId, seconds);
      if (current.groups !== null) current.groups.root.visible = current.visible;
    },
    diagnostics(): Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    > {
      return lastDiagnostics;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const groups of mountedByEntry.values()) {
        if (groups === null) continue;
        groups.root.removeFromParent();
        groups.dispose();
      }
      mountedByEntry.clear();
      syncSceneMedia(undefined);
      entryLightingDigests.clear();
      entryLastSeconds.clear();
      entryTracksRiding.clear();
      entryTracksMedia.clear();
      entryMovedRidingIds.clear();
      entryLastRidingDeltas.clear();
      entryDiagnostics.clear();
      managedRoots.clear();
      lastDiagnostics = { findings: [], coverage: [] };
      activeEntry = null;
    },
  };
}
