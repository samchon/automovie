import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IConservativeVisibilityPlan } from "../visibility/IConservativeVisibilityPlan";
import { planConservativeVisibility } from "../visibility/planConservativeVisibility";
import { withScopedVisibility } from "../visibility/withScopedVisibility";
import type { IPlanarMirrorSurface } from "./IPlanarMirrorSurface";
import { reflectCameraAcrossPlane } from "./reflectCameraAcrossPlane";

const PLANARITY_TOLERANCE_METRES: number = 1e-3;
const DEFAULT_MIRROR_RESOLUTION: number = 512;

interface IMirrorDescriptor {
  readonly id: string;
  readonly mesh: THREE.Mesh;
  readonly reflection: IAutoMovieMaterial.IReflection;
  readonly planePoint: THREE.Vector3;
  readonly planeNormal: THREE.Vector3;
  readonly worldBounds: THREE.Sphere;
  readonly target: THREE.WebGLRenderTarget;
}

/**
 * Prepare a `placedSteps` step that draws planar reflective surfaces (mirrors
 * and still water) from their reflected cameras clipped at each mirror plane
 * (#8800 G1).
 *
 * - Reports curved reflective surfaces (e.g. curved shop windows) or surfaces
 *   whose roughness exceeds `maxRoughness` in `findings` and never draws them flat.
 * - Skips mirrors outside the main camera picture with zero draw work.
 * - Asks `planConservativeVisibility(..., "reflection", ...)` what to draw
 *   (writing no second planner), keeping objects behind the main camera that
 *   stand in front of the mirror while excluding objects strictly behind the mirror.
 * - Enforces single-level reflection by hiding reflective surfaces during the
 *   reflection draw so a mirror inside a mirror shows its background.
 */
export function preparePlanarMirrorSteps(
  props: IPlanarMirrorSurface.IPrepareProps,
): IPlanarMirrorSurface {
  const { scene } = props;
  const resolution: number = props.resolution ?? DEFAULT_MIRROR_RESOLUTION;
  const mirrors: IMirrorDescriptor[] = [];
  const allMirrorMeshes: Set<THREE.Mesh> = new Set();
  const findings: IPlanarMirrorSurface.IFinding[] = [];
  const drawnByMirror: Map<string, readonly string[]> = new Map();
  let renderedViews: number = 0;
  let skippedMirrors: number = 0;
  let disposed: boolean = false;

  scene.traverse((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const spec: IAutoMovieMaterial.IReflection | undefined =
      readReflectionSpec(object, props.reflections);
    if (spec === undefined) return;
    allMirrorMeshes.add(object);
    const id: string = object.name || `mirror:${mirrors.length}`;

    if (spec.reflectance <= 0) return;
    const matRoughness: number | null = readMaterialRoughness(object.material);
    if (matRoughness !== null && matRoughness > spec.maxRoughness) {
      findings.push({
        mirrorId: id,
        reason: `Surface roughness ${matRoughness} exceeds reflection maxRoughness ${spec.maxRoughness}.`,
      });
      return;
    }

    const plane = extractPlanarGeometry(object);
    if (plane === null) {
      findings.push({
        mirrorId: id,
        reason:
          "Curved or non-planar reflective surface requires a non-planar method and was not drawn flat.",
      });
      return;
    }

    mirrors.push({
      id,
      mesh: object,
      reflection: spec,
      planePoint: plane.point,
      planeNormal: plane.normal,
      worldBounds: plane.worldBounds,
      target: new THREE.WebGLRenderTarget(resolution, resolution),
    });
  });

  const step: IPlanarMirrorSurface["step"] = {
    id: "planar-mirrors",
    phase: "prepare",
    disturbedBy: AutoMovieRenderInspectionEffect.APPEARANCE,
    run(renderer: IPlanarMirrorSurface.IRenderer): void {
      if (disposed) return;
      renderedViews = 0;
      skippedMirrors = 0;
      drawnByMirror.clear();
      if (mirrors.length === 0) return;

      const mainCamera: THREE.Camera = props.camera();
      const visibilityCandidates: IConservativeVisibilityPlan.ICandidate[] = [];
      for (const mirror of mirrors) {
        if (!isEffectivelyVisible(mirror.mesh)) continue;
        const livePlane = extractPlanarGeometry(mirror.mesh);
        if (livePlane === null) continue;
        mirror.planePoint.copy(livePlane.point);
        mirror.planeNormal.copy(livePlane.normal);
        mirror.worldBounds.copy(livePlane.worldBounds);
        visibilityCandidates.push({
          id: mirror.id,
          object: mirror.mesh,
          bounds: mirror.worldBounds,
          castShadow: false,
        });
      }
      if (visibilityCandidates.length === 0) {
        skippedMirrors = mirrors.length;
        return;
      }

      const mirrorVisibility: IConservativeVisibilityPlan =
        planConservativeVisibility(mainCamera, "beauty", visibilityCandidates);
      const visibleMirrorIds: Set<string> = new Set();
      for (const d of mirrorVisibility.decisions) {
        if (d.beauty) visibleMirrorIds.add(d.id);
      }

      // Collect ordinary scene objects once per step for reflection pass planning.
      const sceneCandidates: {
        readonly candidate: IConservativeVisibilityPlan.ICandidate;
        readonly mesh: THREE.Mesh;
        readonly worldBounds: THREE.Sphere | null;
      }[] = [];
      scene.traverseVisible((object: THREE.Object3D): void => {
        if (!(object instanceof THREE.Mesh)) return;
        if (allMirrorMeshes.has(object)) return;
        const id: string =
          typeof object.userData.automovieInstancePath === "string"
            ? object.userData.automovieInstancePath
            : object.name || `scene-mesh:${sceneCandidates.length}`;
        const bounds: THREE.Sphere | null = computeWorldSphere(object);
        sceneCandidates.push({
          candidate: {
            id,
            object,
            bounds,
            unknownBounds: bounds === null,
            castShadow: object.castShadow,
          },
          mesh: object,
          worldBounds: bounds,
        });
      });

      const priorTarget: THREE.WebGLRenderTarget | null =
        renderer.getRenderTarget();
      const priorClipPlanes: THREE.Plane[] | undefined =
        renderer.clippingPlanes === undefined
          ? undefined
          : [...renderer.clippingPlanes];

      try {
        for (const mirror of mirrors) {
          if (!visibleMirrorIds.has(mirror.id)) {
            ++skippedMirrors;
            continue;
          }
          const reflected = reflectCameraAcrossPlane({
            camera: mainCamera,
            planePoint: mirror.planePoint,
            planeNormal: mirror.planeNormal,
          });
          if (!reflected.cameraInFront) {
            ++skippedMirrors;
            continue;
          }

          // Ask the existing conservative visibility planner with pass "reflection"
          // (keeps candidates behind the main camera!) and clip strictly behind mirror plane.
          const reflectionPlan: IConservativeVisibilityPlan =
            planConservativeVisibility(
              reflected.reflectedCamera,
              "reflection",
              sceneCandidates.map((entry) => entry.candidate),
            );

          const overrides: {
            readonly object: THREE.Object3D;
            readonly visible: boolean;
          }[] = [];
          // One level only: hide the mirror itself during its own reflection pass.
          overrides.push({ object: mirror.mesh, visible: false });
          // Any nested mirror inside a reflection shows its base background (no recursion).
          const drawnIds: string[] = [];
          for (let i: number = 0; i < reflectionPlan.decisions.length; ++i) {
            const decision = reflectionPlan.decisions[i]!;
            const entry = sceneCandidates[i]!;
            const inFront: boolean =
              entry.worldBounds === null ||
              reflected.isSphereInFront(entry.worldBounds);
            if (!decision.beauty || !inFront) {
              overrides.push({ object: entry.mesh, visible: false });
            } else {
              drawnIds.push(decision.id);
            }
          }

          drawnByMirror.set(mirror.id, drawnIds);
          if (renderer.clippingPlanes !== undefined) {
            renderer.clippingPlanes = [
              ...(priorClipPlanes ?? []),
              reflected.clipPlane,
            ];
          }
          renderer.setRenderTarget(mirror.target);
          withScopedVisibility(overrides, (): void => {
            renderer.render(scene, reflected.reflectedCamera);
          });
          ++renderedViews;
        }
      } finally {
        renderer.setRenderTarget(priorTarget);
        if (priorClipPlanes !== undefined) {
          renderer.clippingPlanes = priorClipPlanes;
        }
      }
    },
  };

  return {
    step,
    get renderedViews(): number {
      return renderedViews;
    },
    get skippedMirrors(): number {
      return skippedMirrors;
    },
    findings,
    drawnByMirror,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const mirror of mirrors) mirror.target.dispose();
      mirrors.length = 0;
      allMirrorMeshes.clear();
      drawnByMirror.clear();
    },
  };
}

function readReflectionSpec(
  mesh: THREE.Mesh,
  overrides?: ReadonlyMap<THREE.Mesh, IAutoMovieMaterial.IReflection>,
): IAutoMovieMaterial.IReflection | undefined {
  const direct = overrides?.get(mesh);
  if (direct !== undefined) return direct;
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const fromMat = mat?.userData?.automovieReflection as
    | IAutoMovieMaterial.IReflection
    | undefined;
  if (fromMat !== undefined) return fromMat;
  return mesh.userData.automovieReflection as
    | IAutoMovieMaterial.IReflection
    | undefined;
}

function readMaterialRoughness(
  material: THREE.Material | readonly THREE.Material[],
): number | null {
  const mat = Array.isArray(material) ? material[0] : material;
  if (mat instanceof THREE.MeshStandardMaterial) return mat.roughness;
  return null;
}

function isEffectivelyVisible(object: THREE.Object3D): boolean {
  let cursor: THREE.Object3D | null = object;
  while (cursor !== null) {
    if (!cursor.visible) return false;
    cursor = cursor.parent;
  }
  return true;
}

function computeWorldSphere(mesh: THREE.Mesh): THREE.Sphere | null {
  const pos = mesh.geometry.getAttribute("position");
  if (!(pos instanceof THREE.BufferAttribute) || pos.count === 0) return null;
  const box: THREE.Box3 = new THREE.Box3().setFromBufferAttribute(pos);
  if (box.isEmpty()) return null;
  const localSphere: THREE.Sphere = box.getBoundingSphere(new THREE.Sphere());
  updateWorldPlacement(mesh);
  const e = mesh.matrixWorld.elements;
  const c0: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  const c1: number = AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!);
  const c2: number = AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!);
  const stretch: number = AutoMovieGeometryMath.hypot(c0, c1, c2);
  // Guard against overflow when scaling local radius by Frobenius matrix stretch.
  if (stretch === Infinity) return null;
  return new THREE.Sphere(
    localSphere.center.clone().applyMatrix4(mesh.matrixWorld),
    localSphere.radius * stretch,
  );
}

function extractPlanarGeometry(mesh: THREE.Mesh): {
  readonly point: THREE.Vector3;
  readonly normal: THREE.Vector3;
  readonly worldBounds: THREE.Sphere;
} | null {
  const pos = mesh.geometry.getAttribute("position");
  if (!(pos instanceof THREE.BufferAttribute) || pos.count < 3) return null;
  updateWorldPlacement(mesh);

  const index = mesh.geometry.getIndex();
  const i0: number = index !== null ? index.getX(0) : 0;
  const i1: number = index !== null ? index.getX(1) : 1;
  const i2: number = index !== null ? index.getX(2) : 2;
  const v0: THREE.Vector3 = new THREE.Vector3()
    .fromBufferAttribute(pos, i0)
    .applyMatrix4(mesh.matrixWorld);
  const v1: THREE.Vector3 = new THREE.Vector3()
    .fromBufferAttribute(pos, i1)
    .applyMatrix4(mesh.matrixWorld);
  const v2: THREE.Vector3 = new THREE.Vector3()
    .fromBufferAttribute(pos, i2)
    .applyMatrix4(mesh.matrixWorld);
  const normal: THREE.Vector3 = new THREE.Vector3()
    .subVectors(v1, v0)
    .cross(new THREE.Vector3().subVectors(v2, v0));
  const len: number = normal.length();
  if (len <= 0) return null;
  normal.divideScalar(len);

  const box: THREE.Box3 = new THREE.Box3();
  const v: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < pos.count; ++i) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    box.expandByPoint(v);
    const dist: number = Math.abs(v.clone().sub(v0).dot(normal));
    if (dist > PLANARITY_TOLERANCE_METRES) return null;
  }
  const worldBounds: THREE.Sphere = box.getBoundingSphere(new THREE.Sphere());
  return { point: worldBounds.center.clone(), normal, worldBounds };
}
