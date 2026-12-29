import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieFilmView,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMaterial,
  IAutoMovieMedium,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMovieProductionReader,
  IAutoMovieRigidTransform,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFlamesObject } from "../../scene/lighting/IAutoMovieRenderFlamesObject";
import { AutoMovieRenderMaterial } from "../../scene/material/AutoMovieRenderMaterial";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { preparePlacedPlay } from "../draw-session/preparePlacedPlay";
import type { IImageProxy } from "../image-proxy/IImageProxy";
import { bakeObjectProxyRgba } from "../image-proxy/bakeObjectProxyRgba";
import { applyPracticalSurfaceMaterials } from "../material-textures/applyPracticalSurfaceMaterials";
import type { ICertifiedModelLod } from "../model-lod/ICertifiedModelLod";
import { projectInspectionResult } from "../production-admission/projectInspectionResult";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { IEnvironmentDrawGroups } from "../scene-assembly/IEnvironmentDrawGroups";
import { prepareEnvironmentDrawGroups } from "../scene-assembly/prepareEnvironmentDrawGroups";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { flameNodeName } from "../semantic-mask/flameNodeName";
import { prepareFlameRendering } from "../surface-shaders/prepareFlameRendering";
import { applySceneMedia } from "../volumetric-lighting/applySceneMedia";

const AUTOMATIC_LOD_ERRORS: readonly number[] = [0.005, 0.02];
const AUTOMATIC_PROXY_ATLAS_SIZE: number = 64;
const MAX_PROXY_CAMERA_SAMPLES: number = 16;
const MAX_RETAINED_ENTRY_ROOTS: number = 6;
const IDENTITY_RIGID: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Mount environment prototype instance sets (`IAutoMovieFilmView.instances`)
 * and any unmounted environment draws (`IAutoMovieFilmView.draws`) from a
 * production reader's active film view directly into the production's scene
 * (#8760), automatically admitting camera-independent `#8763` certified model
 * LODs and cost-bounded `#8764` baked image proxies whenever profitable.
 *
 * - Existing placements already present in the scene (registered via
 *   `SCENE_NODE_IDS` or `userData.automovieInstancePath`, excluding staged
 *   body objects owned by `prepareFilmBodies`) are never duplicated.
 * - Shares one ref-counted template pool by model/publication object identity
 *   and bounds retained entry roots across camera cuts (#8998).
 * - Refreshes active group membership, rest+ride composition, scene media,
 *   practical surface materials and flames cleanly across seeks (#8920, #8921,
 *   #8996, #9000, #9047, #9048, #9052).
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
  stagedBodyObjects?: (entryId: string) => ReadonlySet<THREE.Object3D>,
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

  const spansByEntry: Map<string, IAutoMovieSequenceDisplay.ISpan> = new Map();
  for (const entry of layout.entries) {
    spansByEntry.set(entry.entryId, entry);
  }
  for (const layer of layout.layers ?? []) {
    for (const clip of layer.clips) {
      spansByEntry.set(clip.entryId, clip);
    }
  }

  // Identity tokens for layout comparison without aliasing models sharing .id.
  const identityTokens: WeakMap<object, number> = new WeakMap();
  let nextIdentityToken: number = 0;
  function objectToken(value: object): number {
    let token: number | undefined = identityTokens.get(value);
    if (token === undefined) {
      token = ++nextIdentityToken;
      identityTokens.set(value, token);
    }
    return token;
  }

  // Production-scoped ref-counted template pool shared across entries/cuts (#8998).
  const pooledModels: Map<
    IAutoMovieModel,
    { readonly template: IAutoMovieRenderPreparedModel; refs: number }
  > = new Map();
  const pooledPublications: Map<
    IAutoMovieModelPublication,
    IAutoMovieModel | undefined
  > = new Map();
  const templatePool = {
    acquireModel(
      model: IAutoMovieModel,
      create: () => IAutoMovieRenderPreparedModel,
    ): IAutoMovieRenderPreparedModel {
      const existing = pooledModels.get(model);
      if (existing !== undefined) {
        ++existing.refs;
        return existing.template;
      }
      const created: IAutoMovieRenderPreparedModel = create();
      pooledModels.set(model, { template: created, refs: 1 });
      return created;
    },
    releaseModel(model: IAutoMovieModel): void {
      const existing = pooledModels.get(model);
      if (existing === undefined) return;
      --existing.refs;
      if (existing.refs <= 0) {
        pooledModels.delete(model);
        existing.template.dispose();
      }
    },
    resolvePublication(
      publication: IAutoMovieModelPublication,
      resolve: () => IAutoMovieModel | undefined,
    ): IAutoMovieModel | undefined {
      if (pooledPublications.has(publication)) {
        return pooledPublications.get(publication);
      }
      const resolved: IAutoMovieModel | undefined = resolve();
      pooledPublications.set(publication, resolved);
      return resolved;
    },
  };

  // Cached per-(modelIdentity, materialId) variants built for practical cues (#9000).
  const practicalMaterialCache: Map<
    IAutoMovieModel,
    Map<string, THREE.MeshPhysicalMaterial>
  > = new Map();

  const mountedByEntry: Map<string, IEnvironmentDrawGroups | null> = new Map();
  const managedRoots: Set<THREE.Object3D> = new Set();
  const entryLayoutKeys: Map<string, string> = new Map();
  const entryTracksLayout: Map<string, boolean> = new Map();
  const entryRestFrames: Map<
    string,
    Map<string, IAutoMovieRigidTransform>
  > = new Map();
  const entryDrawModels: Map<
    string,
    Map<string, IAutoMovieModel>
  > = new Map();
  const entryLightingDigests: Map<string, string> = new Map();
  const entryLastSeconds: Map<string, number> = new Map();
  const entryTracksRiding: Map<string, boolean> = new Map();
  const entryTracksMedia: Map<string, boolean> = new Map();
  const entryLastMedia: Map<
    string,
    readonly IAutoMovieMedium[] | undefined
  > = new Map();
  const entryTracksPractical: Map<string, boolean> = new Map();
  const entryLastPracticalCues: Map<
    string,
    readonly IAutoMovieFilmView.ISurface[]
  > = new Map();
  const entryPracticalRestore: Map<string, () => void> = new Map();
  const entryPracticalDigest: Map<string, string> = new Map();
  const entryTracksFlames: Map<string, boolean> = new Map();
  const entryFlames: Map<
    string,
    { readonly shotId: string; readonly handle: IAutoMovieRenderFlamesObject }
  > = new Map();
  const entryMovedRidingIds: Map<string, Set<string>> = new Map();
  const entryLastRidingDeltas: Map<
    string,
    Readonly<Record<string, IAutoMovieRigidTransform>> | undefined
  > = new Map();
  const entryDiagnostics: Map<
    string,
    Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">
  > = new Map();

  let lastAppliedMedia: readonly IAutoMovieMedium[] | undefined;
  let hasAppliedMedia: boolean = false;
  let lastDiagnostics: Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  > = { findings: [], coverage: [] };
  let activeEntry: string | null = null;
  let disposed: boolean = false;

  function syncSceneMedia(media: readonly IAutoMovieMedium[] | undefined): void {
    if (media === undefined || media.length === 0) {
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
    hasAppliedMedia = true;
  }

  function collectExistingScenePaths(entryId: string): Set<string> {
    const existing: Set<string> = new Set();
    const stagedSet: ReadonlySet<THREE.Object3D> | undefined =
      stagedBodyObjects?.(entryId);
    const stack: THREE.Object3D[] = [scene];
    while (stack.length > 0) {
      const object: THREE.Object3D = stack.pop()!;
      if (managedRoots.has(object)) continue;
      if (stagedSet !== undefined && stagedSet.has(object)) continue;
      const nodeId: string | undefined = SCENE_NODE_IDS.get(object);
      if (nodeId !== undefined) existing.add(nodeId);
      const instancePath: unknown = object.userData.automovieInstancePath;
      if (typeof instancePath === "string") existing.add(instancePath);
      for (const child of object.children) stack.push(child);
    }
    return existing;
  }

  function computeLayoutKey(
    view: IAutoMovieFilmView,
    unmountedDraws: readonly IAutoMovieCompilerEnvironment.IDraw[],
    instances: readonly IAutoMovieCompilerEnvironment.IInstances[],
  ): string {
    const envKey: string = view.environment?.key ?? "";
    const drawParts: string[] = unmountedDraws.map(
      (draw: IAutoMovieCompilerEnvironment.IDraw): string =>
        `${draw.placement}@${objectToken(draw.model)}`,
    );
    const instParts: string[] = instances.map(
      (set: IAutoMovieCompilerEnvironment.IInstances): string => {
        const protos: string = set.prototypes
          .map((p): string => `${p.id}=${objectToken(p.model)}`)
          .join(",");
        const items: string = set.transforms
          .filter((t): boolean => t.visible !== false)
          .map((t): string => `${t.id}@${t.prototype}@${t.palette ?? ""}`)
          .join(",");
        return `${set.path.join("/")}:${protos}:${items}`;
      },
    );
    return `${envKey}|${drawParts.join(";")}|${instParts.join(";")}`;
  }

  function mergeRestFrames(
    entryId: string,
    view: IAutoMovieFilmView,
  ): Map<string, IAutoMovieRigidTransform> {
    let frames: Map<string, IAutoMovieRigidTransform> | undefined =
      entryRestFrames.get(entryId);
    if (frames === undefined) {
      frames = new Map();
      entryRestFrames.set(entryId, frames);
    }
    const placements = view.environment?.placements;
    if (placements === undefined || placements.length === 0) return frames;
    const deltas = view.ridingPlacementDeltas;
    for (const placement of placements) {
      const hasDelta: boolean =
        deltas !== undefined && Object.hasOwn(deltas, placement.id);
      if (!hasDelta) {
        frames.set(placement.id, placement.frame);
      } else if (!frames.has(placement.id)) {
        // First visit occurred while already riding: recover rest frame via inverse(delta) * posed.
        const delta: IAutoMovieRigidTransform = deltas![placement.id]!;
        const recovered: IAutoMovieRigidTransform =
          AutoMovieGeometryRigidTransform.prepareCompose(
            AutoMovieGeometryRigidTransform.inverse(delta),
          )(placement.frame);
        frames.set(placement.id, recovered);
      }
    }
    return frames;
  }

  function probeEntryTracksLayout(
    entryId: string,
    sampledSecond: number,
    initialLayoutKey: string,
    initialEmpty: boolean,
  ): boolean {
    if (initialEmpty) return true;
    const stagedSet: ReadonlySet<THREE.Object3D> | undefined =
      stagedBodyObjects?.(entryId);
    if (stagedSet !== undefined && stagedSet.size > 0) return true;
    const span: IAutoMovieSequenceDisplay.ISpan | undefined =
      spansByEntry.get(entryId);
    if (
      span === undefined ||
      typeof production.layer !== "function" ||
      span.activeEnd <= span.activeStart
    ) {
      return false;
    }
    const midProbe: number = (span.activeStart + span.activeEnd) * 0.5;
    const endProbe: number = Math.max(
      span.activeStart,
      span.activeEnd - 1e-3,
    );
    const probeSeconds: number[] = [];
    for (const candidate of [midProbe, endProbe, span.activeStart]) {
      if (
        Math.abs(candidate - sampledSecond) > 1e-6 &&
        !probeSeconds.some((prev: number): boolean => Math.abs(prev - candidate) <= 1e-6)
      ) {
        probeSeconds.push(candidate);
      }
      if (probeSeconds.length >= 2) break;
    }
    if (probeSeconds.length === 0) return false;
    const probeExisting: Set<string> = collectExistingScenePaths(entryId);
    for (const probeSecond of probeSeconds) {
      const probeRead = production.layer(entryId, probeSecond);
      if (!probeRead.success || probeRead.value === null) return true;
      const probeView: IAutoMovieFilmView = probeRead.value.view;
      const probeDraws = (probeView.draws ?? []).filter(
        (draw): boolean => !probeExisting.has(draw.placement),
      );
      const probeInstances = probeView.instances ?? [];
      const probeKey: string = computeLayoutKey(
        probeView,
        probeDraws,
        probeInstances,
      );
      if (probeKey !== initialLayoutKey) return true;
    }
    return false;
  }

  function sampleEntryCameras(
    entryId: string,
  ): readonly Pick<IAutoMovieFilmView, "camera" | "projection">[] {
    if (typeof production.layerCamera !== "function") return [];
    const span: IAutoMovieSequenceDisplay.ISpan | undefined =
      spansByEntry.get(entryId);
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

  /**
   * Lighting digest without reading lazy `flame.mesh` getters (#9047).
   */
  function viewLightingDigest(view: IAutoMovieFilmView): string {
    const flames =
      view.flames === undefined || view.flames.length === 0
        ? null
        : view.flames.map((flame: IAutoMovieFilmView.IFlame) => ({
            id: flame.id,
            node: flame.node,
            visible: flame.visible,
            translucent: flame.translucent,
            frame: flame.frame,
            emission: flame.emission,
          }));
    return JSON.stringify({
      lighting: view.lighting ?? null,
      flames,
    });
  }

  function collectDynamicNodes(view: IAutoMovieFilmView): Set<string> {
    const nodes: Set<string> = new Set();
    for (const flame of view.flames ?? []) nodes.add(flame.node);
    for (const surface of view.practicalSurfaces ?? []) nodes.add(surface.node);
    for (const graphic of view.surfaceGraphics ?? []) nodes.add(graphic.node);
    return nodes;
  }

  function resolvePracticalMaterial(
    model: IAutoMovieModel,
    materialId: string,
  ): THREE.MeshPhysicalMaterial | undefined {
    let byId: Map<string, THREE.MeshPhysicalMaterial> | undefined =
      practicalMaterialCache.get(model);
    const cached: THREE.MeshPhysicalMaterial | undefined = byId?.get(materialId);
    if (cached !== undefined) return cached;
    const decl: IAutoMovieMaterial | undefined = model.materials.find(
      (candidate: IAutoMovieMaterial): boolean => candidate.id === materialId,
    );
    if (decl === undefined) return undefined;
    const built: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(decl);
    if (byId === undefined) {
      byId = new Map();
      practicalMaterialCache.set(model, byId);
    }
    byId.set(materialId, built);
    return built;
  }

  function restoreEntryPractical(entryId: string): void {
    const restore = entryPracticalRestore.get(entryId);
    if (restore !== undefined) {
      entryPracticalRestore.delete(entryId);
      restore();
    }
    entryPracticalDigest.delete(entryId);
  }

  function syncPracticalSurfaces(
    entryId: string,
    view: Pick<IAutoMovieFilmView, "practicalSurfaces">,
    groups: IEnvironmentDrawGroups,
  ): void {
    const rawCues: readonly IAutoMovieFilmView.ISurface[] =
      view.practicalSurfaces ?? [];
    entryLastPracticalCues.set(entryId, rawCues);
    const ownedCues: IAutoMovieFilmView.ISurface[] = [];
    for (const cue of rawCues) {
      if (groups.occurrences.has(cue.node)) ownedCues.push(cue);
    }
    const digest: string = ownedCues
      .map(
        (cue: IAutoMovieFilmView.ISurface): string =>
          `${cue.node}\0${cue.part}\0${cue.slot ?? ""}\0${cue.material}`,
      )
      .join("\n");
    if (entryPracticalDigest.get(entryId) === digest) return;
    restoreEntryPractical(entryId);
    if (ownedCues.length === 0) {
      entryPracticalDigest.set(entryId, "");
      return;
    }
    const modelsByNode: Map<string, IAutoMovieModel> | undefined =
      entryDrawModels.get(entryId);
    const restore = applyPracticalSurfaceMaterials(
      { practicalSurfaces: ownedCues },
      (node: string): IAutoMovieRenderModelObject | undefined =>
        groups.occurrences.get(node)?.instance.model,
      (
        node: string,
        _part: string,
        materialId: string,
      ): THREE.Material | undefined => {
        const model: IAutoMovieModel | undefined = modelsByNode?.get(node);
        if (model === undefined) return undefined;
        return resolvePracticalMaterial(model, materialId);
      },
    );
    entryPracticalRestore.set(entryId, restore);
    entryPracticalDigest.set(entryId, digest);
  }

  function disposeEntryFlames(entryId: string): void {
    const existing = entryFlames.get(entryId);
    if (existing !== undefined) {
      entryFlames.delete(entryId);
      existing.handle.dispose();
    }
  }

  function syncEntryFlames(
    entryId: string,
    view: IAutoMovieFilmView,
    groups: IEnvironmentDrawGroups,
  ): void {
    const rawFlames: readonly IAutoMovieFilmView.IFlame[] = view.flames ?? [];
    const existing = entryFlames.get(entryId);
    const ownedCues: IAutoMovieFilmView.IFlame[] = [];
    for (const cue of rawFlames) {
      const occ = groups.occurrences.get(cue.node);
      if (occ === undefined) continue;
      // Do not duplicate a flame that a caller already mounted manually.
      if (existing === undefined) {
        const targetName: string = flameNodeName(cue.node, cue.id);
        if (occ.instance.model.object.getObjectByName(targetName) !== undefined) {
          continue;
        }
      }
      ownedCues.push(cue);
    }
    if (ownedCues.length === 0) {
      if (existing !== undefined) {
        if (existing.shotId === view.shotId) {
          existing.handle.apply({ shotId: existing.shotId, flames: [] });
        } else {
          disposeEntryFlames(entryId);
        }
      }
      return;
    }
    if (existing !== undefined && existing.shotId !== view.shotId) {
      disposeEntryFlames(entryId);
    }
    const activeHandle = entryFlames.get(entryId);
    if (activeHandle === undefined) {
      const handle: IAutoMovieRenderFlamesObject = prepareFlameRendering({
        view: { shotId: view.shotId, flames: ownedCues },
        resolveNode: (node: string): IAutoMovieRenderModelObject | undefined =>
          groups.occurrences.get(node)?.instance.model,
      });
      entryFlames.set(entryId, { shotId: view.shotId, handle });
    } else {
      activeHandle.handle.apply({ shotId: view.shotId, flames: ownedCues });
    }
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
    const restFrames: Map<string, IAutoMovieRigidTransform> | undefined =
      entryRestFrames.get(entryId);

    // Reset previously moved occurrences to their rest frame (#8921).
    for (const prevId of movedIds) {
      if (Object.hasOwn(deltas, prevId)) continue;
      const occ = groups.occurrences.get(prevId);
      if (occ !== undefined) {
        const rest: IAutoMovieRigidTransform =
          restFrames?.get(prevId) ?? IDENTITY_RIGID;
        occ.setLocalTransform({
          position: rest.position,
          rotation: rest.rotation,
        });
      }
      movedIds.delete(prevId);
    }

    // Compose owner-supplied rigid deltas onto each occurrence's rest frame (#8921).
    for (const [id, delta] of Object.entries(deltas)) {
      const occ = groups.occurrences.get(id);
      if (occ === undefined) continue;
      const rest: IAutoMovieRigidTransform | undefined = restFrames?.get(id);
      const posed: IAutoMovieRigidTransform =
        rest === undefined
          ? delta
          : AutoMovieGeometryRigidTransform.prepareCompose(delta)(rest);
      occ.setLocalTransform({
        position: posed.position,
        rotation: posed.rotation,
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

  function retireEntryGroup(
    entryId: string,
    groups: IEnvironmentDrawGroups | null,
  ): void {
    disposeEntryFlames(entryId);
    restoreEntryPractical(entryId);
    if (groups !== null) {
      managedRoots.delete(groups.root);
      groups.root.removeFromParent();
      groups.dispose();
    }
    entryDrawModels.delete(entryId);
    entryMovedRidingIds.delete(entryId);
    entryLastRidingDeltas.delete(entryId);
  }

  function touchEntryLru(
    entryId: string,
    groups: IEnvironmentDrawGroups | null,
  ): void {
    mountedByEntry.delete(entryId);
    mountedByEntry.set(entryId, groups);
  }

  function evictExcessRetainedEntries(): void {
    let retainedCount: number = 0;
    for (const groups of mountedByEntry.values()) {
      if (groups !== null) ++retainedCount;
    }
    if (retainedCount <= MAX_RETAINED_ENTRY_ROOTS) return;
    for (const [candidateId, candidateGroups] of [...mountedByEntry.entries()]) {
      if (retainedCount <= MAX_RETAINED_ENTRY_ROOTS) break;
      if (candidateGroups === null || candidateId === activeEntry) continue;
      mountedByEntry.delete(candidateId);
      retireEntryGroup(candidateId, candidateGroups);
      entryLayoutKeys.delete(candidateId);
      entryLastSeconds.delete(candidateId);
      entryLightingDigests.delete(candidateId);
      entryRestFrames.delete(candidateId);
      --retainedCount;
    }
  }

  function mountEntryFromView(
    entryId: string,
    seconds: number,
    view: IAutoMovieFilmView,
    previousGroups: IEnvironmentDrawGroups | null,
  ): { readonly groups: IEnvironmentDrawGroups | null; readonly visible: boolean } {
    const restFrames: Map<string, IAutoMovieRigidTransform> = mergeRestFrames(
      entryId,
      view,
    );
    const draws: readonly IAutoMovieCompilerEnvironment.IDraw[] =
      view.draws ?? [];
    const instances: readonly IAutoMovieCompilerEnvironment.IInstances[] =
      view.instances ?? [];
    const existingPaths: Set<string> = collectExistingScenePaths(entryId);
    const unmountedDraws: IAutoMovieCompilerEnvironment.IDraw[] = draws.filter(
      (draw: IAutoMovieCompilerEnvironment.IDraw): boolean =>
        !existingPaths.has(draw.placement),
    );
    const layoutKey: string = computeLayoutKey(view, unmountedDraws, instances);

    if (unmountedDraws.length === 0 && instances.length === 0) {
      if (previousGroups !== null) retireEntryGroup(entryId, previousGroups);
      entryLayoutKeys.set(entryId, layoutKey);
      entryLastSeconds.set(entryId, seconds);
      touchEntryLru(entryId, null);
      if (!entryTracksLayout.has(entryId)) {
        entryTracksLayout.set(entryId, true);
      }
      return { groups: null, visible: false };
    }

    const sampledCameras = sampleEntryCameras(entryId);
    // Avoid reading flame.mesh / serializing lighting when no proxy can be built (#9047).
    const lightingDigest: string =
      sampledCameras.length < 2 ? "" : viewLightingDigest(view);
    const dynamicNodes: Set<string> =
      sampledCameras.length < 2 ? new Set() : collectDynamicNodes(view);

    // Build replacement BEFORE retiring previousGroups so shared templates stay refCount >= 1.
    const groups: IEnvironmentDrawGroups = prepareEnvironmentDrawGroups({
      draws: unmountedDraws,
      instances,
      restFrames,
      existingPaths,
      templatePool,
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

    if (previousGroups !== null) retireEntryGroup(entryId, previousGroups);

    if (groups.occurrences.size === 0 && groups.root.children.length === 0) {
      groups.dispose();
      entryLayoutKeys.set(entryId, layoutKey);
      entryLastSeconds.set(entryId, seconds);
      touchEntryLru(entryId, null);
      return { groups: null, visible: false };
    }

    groups.root.name = `environment:draw-groups:${entryId}`;
    managedRoots.add(groups.root);
    scene.add(groups.root);

    const modelsByNode: Map<string, IAutoMovieModel> = new Map();
    for (const draw of unmountedDraws) {
      if (groups.occurrences.has(draw.placement)) {
        modelsByNode.set(draw.placement, draw.model);
      }
    }
    entryDrawModels.set(entryId, modelsByNode);
    entryLayoutKeys.set(entryId, layoutKey);
    if (lightingDigest.length > 0) entryLightingDigests.set(entryId, lightingDigest);
    entryLastSeconds.set(entryId, seconds);
    touchEntryLru(entryId, groups);
    evictExcessRetainedEntries();

    const tracksRiding: boolean = view.ridingPlacementDeltas !== undefined;
    entryTracksRiding.set(entryId, tracksRiding);
    if (tracksRiding) {
      syncRidingPlacementDeltas(entryId, view, groups, seconds);
    }
    const tracksPractical: boolean =
      (view.practicalSurfaces?.length ?? 0) > 0 ||
      entryTracksPractical.get(entryId) === true;
    entryTracksPractical.set(entryId, tracksPractical);
    if (tracksPractical) {
      syncPracticalSurfaces(entryId, view, groups);
    }
    const tracksFlames: boolean =
      (view.flames?.length ?? 0) > 0 || entryTracksFlames.get(entryId) === true;
    entryTracksFlames.set(entryId, tracksFlames);
    if (tracksFlames) {
      syncEntryFlames(entryId, view, groups);
    }
    if (!entryTracksLayout.has(entryId)) {
      const tracksLayout: boolean =
        view.environment !== undefined && view.environment !== null
          ? probeEntryTracksLayout(entryId, seconds, layoutKey, false)
          : (stagedBodyObjects?.(entryId)?.size ?? 0) > 0;
      entryTracksLayout.set(entryId, tracksLayout);
    }
    return { groups, visible: true };
  }

  function refreshMountedEntry(
    entryId: string,
    seconds: number,
    groups: IEnvironmentDrawGroups | null,
  ): { readonly groups: IEnvironmentDrawGroups | null; readonly visible: boolean } {
    if (entryLastSeconds.get(entryId) === seconds) {
      // Same second (e.g. cut back to this entry at same second): restore cached media
      // and practical cues without re-reading production.layer (#8996, #9000).
      syncSceneMedia(entryLastMedia.get(entryId));
      if (
        groups !== null &&
        entryTracksPractical.get(entryId) === true &&
        !entryPracticalDigest.has(entryId)
      ) {
        syncPracticalSurfaces(
          entryId,
          { practicalSurfaces: entryLastPracticalCues.get(entryId) ?? [] },
          groups,
        );
      }
      return { groups, visible: groups !== null };
    }
    if (fetchLayer === undefined) {
      syncSceneMedia(entryLastMedia.get(entryId));
      return { groups, visible: groups !== null };
    }
    const hasLiveProxy: boolean =
      groups !== null &&
      groups.proxies.some((proxy: IImageProxy): boolean => proxy.valid);
    const tracksRidingFrames: boolean =
      entryTracksRiding.get(entryId) === true;
    const tracksMedia: boolean = entryTracksMedia.get(entryId) === true;
    const tracksPractical: boolean =
      entryTracksPractical.get(entryId) === true;
    const tracksFlames: boolean = entryTracksFlames.get(entryId) === true;
    const tracksLayout: boolean =
      groups === null || entryTracksLayout.get(entryId) === true;
    if (
      !hasLiveProxy &&
      !tracksRidingFrames &&
      !tracksMedia &&
      !tracksPractical &&
      !tracksFlames &&
      !tracksLayout
    ) {
      syncSceneMedia(entryLastMedia.get(entryId));
      return { groups, visible: groups !== null };
    }
    const layerResult = fetchLayer(entryId, seconds);
    if (!layerResult.success || layerResult.value === null) {
      lastDiagnostics = projectInspectionResult(
        "environment-draw-groups",
        layerResult,
      );
      if (groups !== null) groups.root.visible = false;
      entryLastMedia.set(entryId, undefined);
      syncSceneMedia(undefined);
      if (hasLiveProxy && groups !== null) {
        for (const proxy of groups.proxies) {
          if (!proxy.valid) continue;
          proxy.invalidate({
            sourceDigest: proxy.id,
            materialDigest: "film-layer-refused",
            lightingDigest: `refused:${seconds}`,
          });
        }
      }
      return { groups, visible: false };
    }
    entryLastSeconds.set(entryId, seconds);
    const view: IAutoMovieFilmView = layerResult.value.view;
    entryLastMedia.set(entryId, view.media);
    syncSceneMedia(view.media);
    if (view.media !== undefined) entryTracksMedia.set(entryId, true);

    // Check active membership / layout change (#8920, #8921, #9052).
    const existingPaths: Set<string> = collectExistingScenePaths(entryId);
    const unmountedDraws: IAutoMovieCompilerEnvironment.IDraw[] = (
      view.draws ?? []
    ).filter(
      (draw: IAutoMovieCompilerEnvironment.IDraw): boolean =>
        !existingPaths.has(draw.placement),
    );
    const instances: readonly IAutoMovieCompilerEnvironment.IInstances[] =
      view.instances ?? [];
    const nextLayoutKey: string = computeLayoutKey(
      view,
      unmountedDraws,
      instances,
    );
    if (nextLayoutKey !== entryLayoutKeys.get(entryId)) {
      return mountEntryFromView(entryId, seconds, view, groups);
    }
    if (groups === null) {
      return { groups: null, visible: false };
    }

    mergeRestFrames(entryId, view);
    if (tracksRidingFrames || view.ridingPlacementDeltas !== undefined) {
      entryTracksRiding.set(entryId, true);
      syncRidingPlacementDeltas(entryId, view, groups, seconds);
    }
    if (tracksPractical || (view.practicalSurfaces?.length ?? 0) > 0) {
      entryTracksPractical.set(entryId, true);
      syncPracticalSurfaces(entryId, view, groups);
    }
    if (tracksFlames || (view.flames?.length ?? 0) > 0) {
      entryTracksFlames.set(entryId, true);
      syncEntryFlames(entryId, view, groups);
    }
    if (!hasLiveProxy) return { groups, visible: true };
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
      return { groups, visible: true };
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
    return { groups, visible: true };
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
      touchEntryLru(entryId, existing);
      return refreshMountedEntry(entryId, seconds, existing);
    }
    if (fetchLayer === undefined) {
      touchEntryLru(entryId, null);
      entryLastMedia.set(entryId, undefined);
      syncSceneMedia(undefined);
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
      syncSceneMedia(undefined);
      return { groups: null, visible: false };
    }
    entryDiagnostics.set(entryId, projected);

    const view: IAutoMovieFilmView = layerResult.value.view;
    const tracksMedia: boolean = view.media !== undefined;
    entryTracksMedia.set(entryId, tracksMedia);
    entryLastMedia.set(entryId, view.media);
    syncSceneMedia(view.media);
    return mountEntryFromView(entryId, seconds, view, null);
  }

  return {
    place(seconds, placed): void {
      if (disposed) return;
      const entryId: string | null = playAt(seconds, placed)?.entryId ?? null;
      if (activeEntry !== null && activeEntry !== entryId) {
        restoreEntryPractical(activeEntry);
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
      const ops: (() => void)[] = [];
      for (const [entryId, groups] of mountedByEntry.entries()) {
        ops.push((): void => retireEntryGroup(entryId, groups));
      }
      for (const byId of practicalMaterialCache.values()) {
        for (const mat of byId.values()) {
          ops.push((): void => mat.dispose());
        }
      }
      for (const pooled of pooledModels.values()) {
        ops.push((): void => pooled.template.dispose());
      }
      mountedByEntry.clear();
      practicalMaterialCache.clear();
      pooledModels.clear();
      pooledPublications.clear();
      syncSceneMedia(undefined);
      entryLayoutKeys.clear();
      entryTracksLayout.clear();
      entryRestFrames.clear();
      entryDrawModels.clear();
      entryLightingDigests.clear();
      entryLastSeconds.clear();
      entryTracksRiding.clear();
      entryTracksMedia.clear();
      entryLastMedia.clear();
      entryTracksPractical.clear();
      entryLastPracticalCues.clear();
      entryPracticalRestore.clear();
      entryPracticalDigest.clear();
      entryTracksFlames.clear();
      entryFlames.clear();
      entryMovedRidingIds.clear();
      entryLastRidingDeltas.clear();
      entryDiagnostics.clear();
      managedRoots.clear();
      lastDiagnostics = { findings: [], coverage: [] };
      activeEntry = null;
      restoreRenderModeState(ops);
    },
  };
}
