import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { editShader } from "../shader-program/editShader";
import type { IConservativeVisibilityPlan } from "../visibility/IConservativeVisibilityPlan";
import { planConservativeVisibility } from "../visibility/planConservativeVisibility";
import { withScopedVisibility } from "../visibility/withScopedVisibility";
import type { IPlanarMirrorSurface } from "./IPlanarMirrorSurface";
import { reflectCameraAcrossPlane } from "./reflectCameraAcrossPlane";

const PLANARITY_TOLERANCE_METRES: number = 1e-3;
const DEFAULT_MIRROR_RESOLUTION: number = 512;
const TEXTURE_BIAS_MATRIX: THREE.Matrix4 = new THREE.Matrix4().set(
  0.5, 0, 0, 0.5,
  0, 0.5, 0, 0.5,
  0, 0, 0.5, 0.5,
  0, 0, 0, 1,
);

interface IMirrorUniforms {
  readonly map: THREE.IUniform<THREE.Texture | null>;
  readonly matrix: THREE.IUniform<THREE.Matrix4>;
  readonly share: THREE.IUniform<number>;
  readonly active: THREE.IUniform<number>;
}

interface IMirrorDescriptor {
  readonly id: string;
  readonly mesh: THREE.Mesh;
  readonly reflection: IAutoMovieMaterial.IReflection;
  readonly planePoint: THREE.Vector3;
  readonly planeNormal: THREE.Vector3;
  readonly worldBounds: THREE.Sphere;
  readonly target: THREE.WebGLRenderTarget;
  readonly uniforms: IMirrorUniforms;
  readonly boundMaterials: readonly THREE.Material[];
}

/**
 * Prepare a `placedSteps` step that draws planar reflective surfaces (mirrors
 * and still water) from their reflected cameras clipped at each mirror plane
 * (#8800 G1).
 *
 * - Reports curved reflective surfaces (e.g. curved shop windows) or surfaces
 *   whose roughness exceeds `maxRoughness` in `findings` and as draw faults on
 *   their meshes, and never draws them flat.
 * - Skips mirrors outside the main camera picture with zero draw work.
 * - Asks `planConservativeVisibility(..., "reflection", ...)` what to draw
 *   (writing no second planner), keeping objects behind the main camera that
 *   stand in front of the mirror while excluding objects strictly behind the mirror.
 * - Enforces single-level reflection by disabling planar reflection sampling on
 *   all mirror materials during reflection passes and hiding the active mirror,
 *   so a mirror inside a mirror shows its base background.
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

  function bindMirrorMaterial(
    mesh: THREE.Mesh,
    target: THREE.WebGLRenderTarget,
    initialShare: number,
  ): { readonly uniforms: IMirrorUniforms; readonly materials: THREE.Material[] } {
    const uniforms: IMirrorUniforms = {
      map: { value: target.texture },
      matrix: { value: new THREE.Matrix4() },
      share: { value: initialShare },
      active: { value: 0 },
    };
    const list: THREE.Material[] = Array.isArray(mesh.material)
      ? [...mesh.material]
      : [mesh.material];
    const patch = {
      key: "automovie-planar-reflection",
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
        shader.uniforms.automoviePlanarReflectionMap = uniforms.map;
        shader.uniforms.automoviePlanarReflectionMatrix = uniforms.matrix;
        shader.uniforms.automoviePlanarReflectionShare = uniforms.share;
        shader.uniforms.automoviePlanarReflectionActive = uniforms.active;
        shader.vertexShader = editShader(shader.vertexShader, [
          {
            place: "common",
            after: [
              "uniform mat4 automoviePlanarReflectionMatrix;",
              "varying vec4 vAutomoviePlanarReflectionCoord;",
            ].join("\n"),
          },
          {
            place: "project_vertex",
            after:
              "vAutomoviePlanarReflectionCoord = automoviePlanarReflectionMatrix * modelMatrix * vec4( transformed, 1.0 );",
          },
        ]);
        shader.fragmentShader = editShader(shader.fragmentShader, [
          {
            place: "common",
            after: [
              "uniform sampler2D automoviePlanarReflectionMap;",
              "uniform float automoviePlanarReflectionShare;",
              "uniform float automoviePlanarReflectionActive;",
              "varying vec4 vAutomoviePlanarReflectionCoord;",
            ].join("\n"),
          },
          {
            place: "dithering_fragment",
            before: [
              "if ( automoviePlanarReflectionActive > 0.5 && vAutomoviePlanarReflectionCoord.w > 0.0 ) {",
              "  vec2 amReflUv = vAutomoviePlanarReflectionCoord.xy / vAutomoviePlanarReflectionCoord.w;",
              "  vec3 amReflSample = texture2D( automoviePlanarReflectionMap, clamp( amReflUv, vec2( 0.0 ), vec2( 1.0 ) ) ).rgb;",
              "  gl_FragColor.rgb = mix( gl_FragColor.rgb, amReflSample, clamp( automoviePlanarReflectionShare, 0.0, 1.0 ) );",
              "}",
            ].join("\n"),
          },
        ]);
      },
    };
    for (const mat of list) {
      addReadableVertexPatch(mat, patch);
      mat.userData.automovieReflectionTarget = target.texture;
      mat.userData.automovieReflectionShare = initialShare;
    }
    return { uniforms, materials: list };
  }

  function registerMesh(object: THREE.Mesh): void {
    if (allMirrorMeshes.has(object)) return;
    const spec: IAutoMovieMaterial.IReflection | undefined = readReflectionSpec(
      object,
      props.reflections,
    );
    if (spec === undefined) return;
    allMirrorMeshes.add(object);
    const id: string = object.name || `mirror:${mirrors.length}`;

    if (spec.reflectance <= 0) return;
    clearDrawFaults(object, "reflection-roughness");
    clearDrawFaults(object, "reflection-non-planar");

    const matRoughness: number | null = readMaterialRoughness(object.material);
    if (matRoughness !== null && matRoughness > spec.maxRoughness) {
      const reason: string = `Surface roughness ${matRoughness} exceeds reflection maxRoughness ${spec.maxRoughness}.`;
      findings.push({ mirrorId: id, reason });
      setDrawFault(object, {
        code: "reflection-roughness",
        about: id,
        message: reason,
        category: "warning",
      });
      return;
    }

    const plane = extractPlanarGeometry(object);
    if (plane === null) {
      const reason: string =
        "Curved or non-planar reflective surface requires a non-planar method and was not drawn flat.";
      findings.push({ mirrorId: id, reason });
      setDrawFault(object, {
        code: "reflection-non-planar",
        about: id,
        message: reason,
        category: "error",
      });
      return;
    }

    const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(
      resolution,
      resolution,
    );
    const bound = bindMirrorMaterial(object, target, spec.reflectance);
    mirrors.push({
      id,
      mesh: object,
      reflection: spec,
      planePoint: plane.point,
      planeNormal: plane.normal,
      worldBounds: plane.worldBounds,
      target,
      uniforms: bound.uniforms,
      boundMaterials: bound.materials,
    });
  }

  function scanScene(): void {
    scene.traverse((object: THREE.Object3D): void => {
      if (object instanceof THREE.Mesh) registerMesh(object);
    });
  }

  scanScene();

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
        if (!isEffectivelyVisible(mirror.mesh)) {
          mirror.uniforms.active.value = 0;
          continue;
        }
        const livePlane = extractPlanarGeometry(mirror.mesh);
        if (livePlane === null) {
          mirror.uniforms.active.value = 0;
          continue;
        }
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

      // One level deep: disable planar reflection sampling on EVERY mirror during
      // reflection draws so a mirror seen in another mirror shows its base background.
      for (const mirror of mirrors) mirror.uniforms.active.value = 0;
      const renderedThisPass: IMirrorDescriptor[] = [];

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

          const share: number = reflected.fresnelReflectance(
            mirror.reflection.reflectance,
            mirror.reflection.fresnel === true,
          );
          mirror.uniforms.share.value = share;
          mirror.uniforms.matrix.value
            .copy(TEXTURE_BIAS_MATRIX)
            .multiply(reflected.reflectedCamera.projectionMatrix)
            .multiply(reflected.reflectedCamera.matrixWorldInverse);
          for (const mat of mirror.boundMaterials) {
            mat.userData.automovieReflectionShare = share;
          }
          renderedThisPass.push(mirror);
          ++renderedViews;
        }
      } finally {
        renderer.setRenderTarget(priorTarget);
        if (priorClipPlanes !== undefined) {
          renderer.clippingPlanes = priorClipPlanes;
        }
        for (const mirror of renderedThisPass) {
          mirror.uniforms.active.value = 1;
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
    sync(): void {
      if (!disposed) scanScene();
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const mirror of mirrors) {
        mirror.uniforms.active.value = 0;
        mirror.uniforms.map.value = null;
        for (const mat of mirror.boundMaterials) {
          delete mat.userData.automovieReflectionTarget;
          delete mat.userData.automovieReflectionShare;
        }
        mirror.target.dispose();
      }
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
  if (mesh.geometry.boundingSphere === null) {
    mesh.geometry.computeBoundingSphere();
  }
  const localSphere: THREE.Sphere | null = mesh.geometry.boundingSphere;
  if (localSphere === null) return null;
  updateWorldPlacement(mesh);
  const e = mesh.matrixWorld.elements;
  const c0: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  const c1: number = AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!);
  const c2: number = AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!);
  const stretch: number = AutoMovieGeometryMath.hypot(c0, c1, c2);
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
  const isOverflowed = (p: THREE.Vector3): boolean =>
    Math.abs(p.x) === Infinity ||
    Math.abs(p.y) === Infinity ||
    Math.abs(p.z) === Infinity;
  if (isOverflowed(v0) || isOverflowed(v1) || isOverflowed(v2)) return null;
  const edge1: THREE.Vector3 = new THREE.Vector3().subVectors(v1, v0);
  const edge2: THREE.Vector3 = new THREE.Vector3().subVectors(v2, v0);
  const e1Len: number = AutoMovieGeometryMath.hypot(edge1.x, edge1.y, edge1.z);
  const e2Len: number = AutoMovieGeometryMath.hypot(edge2.x, edge2.y, edge2.z);
  if (e1Len <= 0 || e1Len === Infinity || e2Len <= 0 || e2Len === Infinity) {
    return null;
  }
  edge1.divideScalar(e1Len);
  edge2.divideScalar(e2Len);
  const normal: THREE.Vector3 = new THREE.Vector3().crossVectors(edge1, edge2);
  const len: number = AutoMovieGeometryMath.hypot(normal.x, normal.y, normal.z);
  if (len <= 0 || len === Infinity) return null;
  normal.divideScalar(len);

  const box: THREE.Box3 = new THREE.Box3();
  const v: THREE.Vector3 = new THREE.Vector3();
  for (let i: number = 0; i < pos.count; ++i) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (isOverflowed(v)) return null;
    box.expandByPoint(v);
    const dx: number = v.x - v0.x;
    const dy: number = v.y - v0.y;
    const dz: number = v.z - v0.z;
    if (
      Math.abs(dx) === Infinity ||
      Math.abs(dy) === Infinity ||
      Math.abs(dz) === Infinity
    ) {
      return null;
    }
    const dist: number = Math.abs(
      dx * normal.x + dy * normal.y + dz * normal.z,
    );
    if (dist === Infinity || dist > PLANARITY_TOLERANCE_METRES) return null;
  }
  const worldBounds: THREE.Sphere = box.getBoundingSphere(new THREE.Sphere());
  return { point: worldBounds.center.clone(), normal, worldBounds };
}
