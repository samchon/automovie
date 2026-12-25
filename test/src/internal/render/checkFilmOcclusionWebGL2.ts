import { AutoMovieRenderFilmOcclusionShaders } from "@automovie/render";
import * as THREE from "three";

import type { IFilmOcclusionReport } from "./IFilmOcclusionReport";

/** Raster edge, pixels. */
const SIZE: number = 256;

/** The occlusion radius that the drawn film asks for, metres. */
const RADIUS: number = 0.4;

/** The settings of a film that states only its radius. */
const {
  falloff: FALLOFF,
  thin: THIN,
  directions: DIRECTIONS,
  steps: STEPS,
}: typeof AutoMovieRenderFilmOcclusionShaders.DEFAULTS =
  AutoMovieRenderFilmOcclusionShaders.DEFAULTS;

/**
 * Radii of the cylinders lying on the floor, metres: from a wire and a
 * fingertip over a chair leg and a post to a wheel.
 */
const CYLINDERS: readonly number[] = [0.002, 0.008, 0.03, 0.12, 0.5];

/** Depths of the hole drilled into a plate, as shares of its radius: from a dimple to a canal. */
const HOLES: readonly number[] = [0.5, 1, 2, 4];

/** Radius of that hole, metres. Its deepest rim still lies where every hit counts in full. */
const HOLE: number = 0.03;

/** Step counts of the search, each twice the one before. */
const REFINEMENT: readonly number[] = [4, 8, 16, 32, 64];

/**
 * Draw the film's occlusion shaders over real depth and normals and read the
 * visibility back.
 *
 * A bare plane must stay lit from every angle.
 *
 * Cylinders of every size lie on the floor and are drawn at the same size in
 * the picture. The whole scene grows with them, so that a triangle has one size in
 * pixels too: a wire of 40 metres seen from 8 centimetres has facets a fifth of a
 * pixel wide and some hundred thousand pixels long, whose depth a rasterizer cannot
 * hold. Each pixel of the floor beside them is compared with traced
 * rays whose hits count by the same falloff. Closer to the contact than the
 * cylinder's radius the cylinder hangs over the floor, where a search for the
 * highest horizon has no answer, so the comparison starts beside it.
 *
 * A corner of two walls is compared with traced rays at three sizes. The
 * camera, the walls and the radius grow together, so the three must agree.
 *
 * The floor of a hole drilled into a plate is seen from in front, as an
 * opening of a body or a barrel is, and compared with traced rays at every
 * depth. A film that shows one from near states the most steps, so the hole is
 * drawn with them, and once with the film's own.
 */
export function checkFilmOcclusionWebGL2(): IFilmOcclusionReport {
  const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({
    antialias: false,
  });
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
  function pass(
    fragmentShader: string,
    uniforms: Record<string, THREE.IUniform>,
  ): THREE.RawShaderMaterial {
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
  const occlusion: THREE.RawShaderMaterial = pass(
    AutoMovieRenderFilmOcclusionShaders.occlusion,
    {
      uRadius: { value: RADIUS },
      uFalloff: { value: FALLOFF },
      uThin: { value: THIN },
      uDirections: { value: DIRECTIONS },
      uSteps: { value: STEPS },
      uSample: { value: 0 },
    },
  );
  const blur: THREE.RawShaderMaterial = pass(
    AutoMovieRenderFilmOcclusionShaders.blur,
    {
      tVisibility: { value: raw.texture },
    },
  );
  const quad: THREE.Mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    occlusion,
  );
  quad.frustumCulled = false;
  const frame: THREE.Scene = new THREE.Scene();
  frame.add(quad);
  const screen: THREE.OrthographicCamera = new THREE.OrthographicCamera(
    -1,
    1,
    1,
    -1,
    0,
    1,
  );

  function draw(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
  ): Float32Array {
    camera.updateMatrixWorld(true);
    scene.overrideMaterial = normals;
    renderer.setRenderTarget(normal);
    renderer.render(scene, camera);
    occlusion.uniforms.uProjection!.value.copy(camera.projectionMatrix);
    occlusion.uniforms.uInverseProjection!.value.copy(
      camera.projectionMatrixInverse,
    );
    blur.uniforms.uProjection!.value.copy(camera.projectionMatrix);
    blur.uniforms.uInverseProjection!.value.copy(
      camera.projectionMatrixInverse,
    );
    for (
      const [material, into] of
      [
        [occlusion, raw],
        [blur, visibility],
      ] as const
    ) {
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
  const cylinder: THREE.Mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 40, 256),
  );
  const bare: THREE.Scene = new THREE.Scene();
  const laid: THREE.Scene = new THREE.Scene();
  try {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      30,
      1,
      0.1,
      20,
    );
    bare.add(floor);
    const planes: IFilmOcclusionReport.IPlane[] = [];
    for (const tilt of [0, 40, 70])
      for (const distance of [1, 3]) {
        const angle: number = (tilt * Math.PI) / 180;
        camera.position.set(
          0,
          -distance * Math.sin(angle),
          distance * Math.cos(angle),
        );
        camera.up.set(0, 1, 0);
        camera.lookAt(0, 0, 0);
        const drawn: Float32Array = draw(bare, camera);
        let least: number = 1;
        for (let i: number = 0; i < drawn.length; i += 4)
          least = Math.min(least, drawn[i]!);
        planes.push({ tilt, distance, least });
      }

    laid.add(floor, cylinder);
    const contact: IFilmOcclusionReport.IContact[] = [];
    for (const radius of CYLINDERS) {
      // Both reach past every edge of the picture.
      cylinder.scale.setScalar(radius);
      floor.scale.setScalar(2 * radius);
      cylinder.position.z = radius;
      // From the side at 45 degrees, so that the cylinder's side is seen. The
      // columns run along the cylinder, each at one distance from it.
      const away: number = 40 * radius;
      const eye: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
        30,
        1,
        away / 10,
        away * 10,
      );
      eye.position.set(
        1.5 * radius + away * Math.SQRT1_2,
        0,
        away * Math.SQRT1_2,
      );
      eye.lookAt(1.5 * radius, 0, 0);
      eye.updateMatrixWorld(true);
      const ray: THREE.Vector3 = new THREE.Vector3();
      const columns: { column: number; distance: number; law: number; mixed: number }[] = [];
      function distanceOf(column: number): number {
        ray.set((2 * column + 1) / SIZE - 1, 0, 0.5).unproject(eye).sub(
          eye.position,
        );
        return eye.position.x - (eye.position.z / ray.z) * ray.x;
      }
      for (let column: number = BLUR; column < SIZE - BLUR; ++column) {
        const distance: number = distanceOf(column);
        if (distance < radius) continue;
        const law: number = traceCylinder(distance, radius);
        // The blur mixes neighbours, over which the law itself changes.
        const mixed: number = Math.max(...[-BLUR, BLUR].map((
          side: number,
        ): number =>
          Math.abs(traceCylinder(Math.max(distanceOf(column + side), 0), radius) - law)));
        columns.push({ column, distance, law, mixed });
      }
      for (const steps of REFINEMENT) {
        occlusion.uniforms.uSteps!.value = steps;
        const drawn: Float32Array = draw(laid, eye);
        const pixels: IFilmOcclusionReport.IPixel[] = [];
        const crease: number[] = [];
        const open: number[] = [];
        for (const { column, distance, law, mixed } of columns)
          for (let row: number = SIZE / 2 -
            BLUR; row < SIZE / 2 + BLUR; ++row) {
            const visible: number = drawn[4 * (row * SIZE + column)]!;
            const error: number = visible - law;
            pixels.push({
              column,
              row,
              distance: distance / radius,
              drawn: visible,
              law,
              mixed,
            });
            if (distance < 4 * radius) crease.push(error);
            else if (distance > 12 * radius) open.push(error);
          }
        const worst: IFilmOcclusionReport.IPixel = pixels.reduce((one, other) =>
          excessOf(other) > excessOf(one) ? other : one,
        );
        contact.push({
          radius,
          steps,
          film: steps === STEPS,
          excess: Math.max(0, excessOf(worst)),
          worst,
          crease: mean(crease),
          open: mean(open),
        });
      }
    }
    occlusion.uniforms.uSteps!.value = STEPS;
    const corners: IFilmOcclusionReport.ICorner[] = [];
    for (const size of [0.01, 1, 100]) {
      const corner: THREE.Scene = new THREE.Scene();
      const ground: THREE.Mesh = new THREE.Mesh(floor.geometry);
      const wall: THREE.Mesh = new THREE.Mesh(floor.geometry);
      wall.rotation.x = Math.PI / 2;
      ground.scale.setScalar(size);
      wall.scale.setScalar(size);
      corner.add(ground, wall);
      const eye: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
        30,
        1,
        0.1 * size,
        20 * size,
      );
      eye.position.set(0, -1.4 * size, 1.4 * size);
      eye.lookAt(0, 0, 0);
      occlusion.uniforms.uRadius!.value = RADIUS * size;
      const drawn: Float32Array = draw(corner, eye);
      const ray: THREE.Vector3 = new THREE.Vector3();
      let sum: number = 0;
      let count: number = 0;
      for (let row: number = 8; row < SIZE - 8; row += 8) {
        ray.set(1 / SIZE, (2 * row + 1) / SIZE - 1, 0.5).unproject(eye).sub(
          eye.position,
        );
        // The ray meets the ground at z = 0 or the wall at y = 0 first.
        const down: number = ray.z < 0 ? -eye.position.z / ray.z : Infinity;
        const ahead: number = ray.y > 0 ? -eye.position.y / ray.y : Infinity;
        const other: number = down < ahead
          ? -(eye.position.y + down * ray.y)
          : eye.position.z + ahead * ray.z;
        sum +=
          Math.abs(drawn[4 * (row * SIZE + SIZE / 2)]! - traceCorner(other, RADIUS * size));
        ++count;
      }
      corners.push({
        distance: size * Math.hypot(1.4, 1.4),
        error: sum / count,
      });
    }
    occlusion.uniforms.uRadius!.value = RADIUS;
    const holes: IFilmOcclusionReport.IHole[] = HOLES.map((share: number): IFilmOcclusionReport.IHole => {
      const depth: number = share * HOLE;
      const outline: THREE.Shape = new THREE.Shape().moveTo(-1, -1).lineTo(1, -1).lineTo(1, 1).lineTo(-1, 1);
      outline.holes.push(new THREE.Path().absarc(0, 0, HOLE, 0, 2 * Math.PI, true));
      const plate: THREE.ExtrudeGeometry = new THREE.ExtrudeGeometry(outline, {
        depth,
        bevelEnabled: false,
        curveSegments: 128,
      });
      const drilled: THREE.Scene = new THREE.Scene();
      drilled.add(new THREE.Mesh(floor.geometry), new THREE.Mesh(plate));
      // Along the axis, from a height at which the hole fills most of the picture.
      const height: number = 5 * HOLE + depth;
      const eye: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
        30,
        1,
        HOLE,
        10 * height,
      );
      eye.position.set(0, 0, height);
      eye.lookAt(0, 0, 0);
      const [own, drawn] = [STEPS, REFINEMENT.at(-1)!].map((steps: number): Float32Array => {
        occlusion.uniforms.uSteps!.value = steps;
        return draw(drilled, eye);
      }) as [Float32Array, Float32Array];
      plate.dispose();
      const half: number = height * Math.tan(Math.PI / 12);
      const errors: number[] = [];
      const visible: number[] = [];
      const film: number[] = [];
      for (let column: number = 0; column < SIZE; ++column) {
        const offset: number = Math.abs(((2 * column + 1) / SIZE - 1) * half);
        // The blur mixes the last pixels of the floor with the wall.
        if (offset > HOLE - (2 * BLUR * 2 * half) / SIZE) continue;
        const value: number = drawn[4 * ((SIZE / 2) * SIZE + column)]!;
        visible.push(value);
        film.push(own[4 * ((SIZE / 2) * SIZE + column)]!);
        errors.push(Math.abs(value - traceHole(offset, HOLE, depth)));
      }
      return { depth: share, film: mean(film), visible: mean(visible), error: mean(errors) };
    });
    let glErrors: number = 0;
    while (gl.getError() !== gl.NO_ERROR) ++glErrors;
    return { glErrors, planes, contact, corners, holes };
  } finally {
    for (const resource of [normal, raw, visibility, occlusion, blur, normals,
      floor.geometry, cylinder.geometry, quad.geometry]) resource.dispose();
    renderer.dispose();
  }
}

/** Half the side of the block over which the blur mixes pixels. */
const BLUR: number = 2;

/** How far a pixel is off its rays beyond what the blur may mix. */
function excessOf({ drawn, law, mixed }: IFilmOcclusionReport.IPixel): number {
  return Math.abs(drawn - law) - mixed;
}

function mean(values: readonly number[]): number {
  return values.reduce((sum: number, value: number): number => sum + value, 0) /
    values.length;
}

/**
 * The cosine-weighted visibility on a floor, `distance` metres from the line
 * where a cylinder touches it: 4,096 stratified rays whose hits count by the
 * falloff.
 */
function traceCylinder(distance: number, radius: number): number {
  const edge: number = 64;
  let hidden: number = 0;
  for (let i: number = 0; i < edge; ++i)
    for (let j: number = 0; j < edge; ++j) {
      const out: number = Math.sqrt((i + 0.5) / edge);
      const across: number = out * Math.cos((2 * Math.PI * (j + 0.5)) / edge);
      if (across >= 0) continue;
      const up: number = Math.sqrt(1 - out * out);
      // Meet the circle in the plane across the cylinder.
      const a: number = across * across + up * up;
      const b: number = distance * across - radius * up;
      const root: number = b * b - a * distance * distance;
      if (root < 0) continue;
      const reach: number = (-b - Math.sqrt(root)) / a;
      hidden += Math.min(1, Math.max(0, (RADIUS - reach) / (RADIUS * FALLOFF)));
    }
  return 1 - hidden / edge ** 2;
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
        Math.sqrt((i + 0.5) / edge) *
          Math.cos((2 * Math.PI * (j + 0.5)) / edge);
      if (across <= 0) continue;
      const left: number = (radius - other / across) / (radius * FALLOFF);
      hidden += Math.min(1, Math.max(0, left));
    }
  return 1 - hidden / edge ** 2;
}

/**
 * The cosine-weighted visibility on the floor of a round hole, `offset` metres
 * from its axis: 4,096 stratified rays whose hits on the wall count by the
 * falloff.
 */
function traceHole(offset: number, radius: number, depth: number): number {
  const edge: number = 64;
  let hidden: number = 0;
  for (let i: number = 0; i < edge; ++i)
    for (let j: number = 0; j < edge; ++j) {
      const out: number = Math.sqrt((i + 0.5) / edge);
      const along: number = offset * Math.cos((2 * Math.PI * (j + 0.5)) / edge);
      // The way over the floor to the wall, and there the height of the ray.
      const way: number = Math.sqrt(along * along + radius * radius - offset * offset) - along;
      if ((way * Math.sqrt(1 - out * out)) / out > depth) continue;
      hidden += Math.min(1, Math.max(0, (RADIUS - way / out) / (RADIUS * FALLOFF)));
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
