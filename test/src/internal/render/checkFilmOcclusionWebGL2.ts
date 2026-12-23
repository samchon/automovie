import { AutoMovieRenderFilmOcclusionShaders } from "@automovie/render";
import * as THREE from "three";

import type { IFilmOcclusionReport } from "./IFilmOcclusionReport";

/** Raster edge, pixels. */
const SIZE: number = 256;

/** The film's occlusion radius, metres. */
const RADIUS: number = 0.4;

/** The falloff, thin-surface, slice and step settings of the search. */
const FALLOFF: number = 0.615;
const THIN: number = 0;
const DIRECTIONS: number = 4;
const STEPS: number = 8;

/** Radius of the cylinder, a fingertip's, metres. */
const CYLINDER: number = 0.008;

/**
 * Draw the film's occlusion shaders over real depth and normals and read the
 * visibility back.
 *
 * A bare plane must stay lit from every angle. Beside an infinite cylinder of
 * radius `r` lying on a plane, the cylinder subtends the angle `2 atan(r / x)`
 * from the plane at a distance `x` from the contact line, so the
 * cosine-weighted visibility is `x² / (x² + r²)`.
 *
 * A corner of two walls is compared with traced rays at three sizes, whose
 * hits count by the same falloff. The camera, the walls and the radius grow
 * together, so the three must agree.
 */
export function checkFilmOcclusionWebGL2(): IFilmOcclusionReport {
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({ antialias: false });
  const gl: WebGLRenderingContext | WebGL2RenderingContext = renderer.getContext();
  function target(depth: boolean): THREE.WebGLRenderTarget {
    return new THREE.WebGLRenderTarget(SIZE, SIZE, {
      type: THREE.FloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: depth,
      ...(depth ? { depthTexture: new THREE.DepthTexture(SIZE, SIZE) } : {}),
    });
  }
  const normal: THREE.WebGLRenderTarget = target(true);
  const raw: THREE.WebGLRenderTarget = target(false);
  const visibility: THREE.WebGLRenderTarget = target(false);
  function pass(fragmentShader: string, uniforms: Record<string, THREE.IUniform>): THREE.RawShaderMaterial {
    return new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERTEX,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDepth: { value: normal.depthTexture },
        tNormal: { value: normal.texture },
        uProjection: { value: new THREE.Matrix4() },
        uInverseProjection: { value: new THREE.Matrix4() },
        uResolution: { value: new THREE.Vector2(SIZE, SIZE) },
        ...uniforms,
      },
    });
  }
  const occlusion: THREE.RawShaderMaterial = pass(AutoMovieRenderFilmOcclusionShaders.occlusion, {
    uRadius: { value: RADIUS },
    uFalloff: { value: FALLOFF },
    uThin: { value: THIN },
    uDirections: { value: DIRECTIONS },
    uSteps: { value: STEPS },
    uSample: { value: 0 },
  });
  const blur: THREE.RawShaderMaterial = pass(AutoMovieRenderFilmOcclusionShaders.blur, {
    tVisibility: { value: raw.texture },
  });
  const quad: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), occlusion);
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene();
  frame.add(quad);
  const screen: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera): Float32Array {
    camera.updateMatrixWorld(true);
    scene.overrideMaterial = normals;
    renderer.setRenderTarget(normal);
    renderer.render(scene, camera);
    occlusion.uniforms.uProjection!.value.copy(camera.projectionMatrix);
    occlusion.uniforms.uInverseProjection!.value.copy(camera.projectionMatrixInverse);
    blur.uniforms.uProjection!.value.copy(camera.projectionMatrix);
    blur.uniforms.uInverseProjection!.value.copy(camera.projectionMatrixInverse);
    for (const [material, into] of [[occlusion, raw], [blur, visibility]] as const) {
      quad.material = material;
      renderer.setRenderTarget(into);
      renderer.render(frame, screen);
    }
    const out: Float32Array = new Float32Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(visibility, 0, 0, SIZE, SIZE, out);
    return out;
  }

  const normals: THREE.MeshNormalMaterial = new THREE.MeshNormalMaterial();
  const floor: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40));
  const cylinder: THREE.Mesh = new THREE.Mesh(new THREE.CylinderGeometry(CYLINDER, CYLINDER, 4, 64));
  cylinder.position.z = CYLINDER;
  const bare: THREE.Scene = new THREE.Scene();
  const laid: THREE.Scene = new THREE.Scene();
  try {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    bare.add(floor);
    const planes: IFilmOcclusionReport.IPlane[] = [];
    for (const tilt of [0, 40, 70])
      for (const distance of [1, 3]) {
        const angle: number = (tilt * Math.PI) / 180;
        camera.position.set(0, -distance * Math.sin(angle), distance * Math.cos(angle));
        camera.up.set(0, 1, 0);
        camera.lookAt(0, 0, 0);
        const drawn: Float32Array = draw(bare, camera);
        let least: number = 1;
        for (let i: number = 0; i < drawn.length; i += 4) least = Math.min(least, drawn[i]!);
        planes.push({ tilt, distance, least });
      }

    // Straight above the contact line, so each column of pixels lies at one
    // distance from it.
    laid.add(floor, cylinder);
    camera.position.set(0, 0, 1);
    camera.lookAt(0, 0, 0);
    const drawn: Float32Array = draw(laid, camera);
    const metres: number = (2 * Math.tan((15 * Math.PI) / 180)) / SIZE;
    const contact: IFilmOcclusionReport.IContact[] = [];
    for (let column: number = SIZE / 2; column < SIZE; ++column) {
      const distance: number = (column + 0.5 - SIZE / 2) * metres;
      // The cylinder hides the plane below it and the blur's block beside it.
      if (distance < CYLINDER + 2 * metres) continue;
      let sum: number = 0;
      for (let row: number = 0; row < SIZE; ++row) sum += drawn[4 * (row * SIZE + column)]!;
      contact.push({
        distance,
        drawn: sum / SIZE,
        law: distance ** 2 / (distance ** 2 + CYLINDER ** 2),
      });
    }
    const corners: IFilmOcclusionReport.ICorner[] = [];
    for (const size of [0.01, 1, 100]) {
      const corner: THREE.Scene = new THREE.Scene();
      const ground: THREE.Mesh = new THREE.Mesh(floor.geometry);
      const wall: THREE.Mesh = new THREE.Mesh(floor.geometry);
      wall.rotation.x = Math.PI / 2;
      ground.scale.setScalar(size);
      wall.scale.setScalar(size);
      corner.add(ground, wall);
      const eye: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(30, 1, 0.1 * size, 20 * size);
      eye.position.set(0, -1.4 * size, 1.4 * size);
      eye.lookAt(0, 0, 0);
      occlusion.uniforms.uRadius!.value = RADIUS * size;
      const drawn: Float32Array = draw(corner, eye);
      const ray: THREE.Vector3 = new THREE.Vector3();
      let sum: number = 0;
      let count: number = 0;
      for (let row: number = 8; row < SIZE - 8; row += 8) {
        ray.set(1 / SIZE, (2 * row + 1) / SIZE - 1, 0.5).unproject(eye).sub(eye.position);
        // The ray meets the ground at z = 0 or the wall at y = 0 first.
        const down: number = ray.z < 0 ? -eye.position.z / ray.z : Infinity;
        const ahead: number = ray.y > 0 ? -eye.position.y / ray.y : Infinity;
        const other: number = down < ahead
          ? -(eye.position.y + down * ray.y)
          : eye.position.z + ahead * ray.z;
        sum += Math.abs(drawn[4 * (row * SIZE + SIZE / 2)]! - traceCorner(other, RADIUS * size));
        ++count;
      }
      corners.push({ distance: size * Math.hypot(1.4, 1.4), error: sum / count });
    }
    let glErrors: number = 0;
    while (gl.getError() !== gl.NO_ERROR) ++glErrors;
    return { glErrors, planes, contact, corners };
  } finally {
    for (const resource of [normal, raw, visibility, occlusion, blur, normals,
      floor.geometry, cylinder.geometry, quad.geometry]) resource.dispose();
    renderer.dispose();
  }
}

/**
 * The cosine-weighted visibility on one wall of a corner, `other` metres from
 * the second wall: 4,096 stratified rays whose hits count by the falloff.
 */
function traceCorner(other: number, radius: number): number {
  const edge: number = 64;
  let hidden: number = 0;
  for (let i: number = 0; i < edge; ++i)
    for (let j: number = 0; j < edge; ++j) {
      const across: number =
        Math.sqrt((i + 0.5) / edge) * Math.cos((2 * Math.PI * (j + 0.5)) / edge);
      if (across <= 0) continue;
      const left: number = (radius - other / across) / (radius * FALLOFF);
      hidden += Math.min(1, Math.max(0, left));
    }
  return 1 - hidden / edge ** 2;
}

/** A full-frame quad. */
const VERTEX: string = `precision highp float;
in vec3 position;
in vec2 uv;
out vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4( position.xy, 0.0, 1.0 );
}
`;
