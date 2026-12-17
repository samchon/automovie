import { AutoMovieRenderFilmOcclusionShaders } from "@automovie/render";
import * as THREE from "three";

import type { IFilmOcclusionReport } from "./IFilmOcclusionReport";

/** Raster edge, pixels. */
const SIZE: number = 256;

/** The film's occlusion radius, metres. */
const RADIUS: number = 0.4;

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
        uInverseProjection: { value: new THREE.Matrix4() },
        uResolution: { value: new THREE.Vector2(SIZE, SIZE) },
        ...uniforms,
      },
    });
  }
  const occlusion: THREE.RawShaderMaterial = pass(AutoMovieRenderFilmOcclusionShaders.occlusion, {
    tNormal: { value: normal.texture },
    uProjection: { value: new THREE.Matrix4() },
    uRadius: { value: RADIUS },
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
    let glErrors: number = 0;
    while (gl.getError() !== gl.NO_ERROR) ++glErrors;
    return { glErrors, planes, contact };
  } finally {
    for (const resource of [normal, raw, visibility, occlusion, blur, normals,
      floor.geometry, cylinder.geometry, quad.geometry]) resource.dispose();
    renderer.dispose();
  }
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
