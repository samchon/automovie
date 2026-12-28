import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieLandmarkSet } from "@automovie/interface";
import * as THREE from "three";

import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import type { ILandmarkFigure } from "./ILandmarkFigure";
import type { ILandmarkFrame } from "./ILandmarkFrame";
import type { ILandmarkPixel } from "./ILandmarkPixel";
import type { ILandmarkScratch } from "./ILandmarkScratch";
import type { IPrimaryFailure } from "./IPrimaryFailure";
import { restoreRenderModeState } from "./restoreRenderModeState";

/** Triangles per ellipse. */
const ELLIPSE_SEGMENTS: number = 48;
/** Triangles per circle. */
const CIRCLE_SEGMENTS: number = 24;
/** Vertex capacity the scratch's attributes have at the first draw. */
const INITIAL_CAPACITY: number = 1 << 16;

/** Most vertices of each kind of shape. */
const VERTICES: Readonly<Record<Shape["type"], number>> = {
  disc: CIRCLE_SEGMENTS * 3,
  line: 6,
  ellipse: ELLIPSE_SEGMENTS * 3,
};

/** The unit circle at each segment's end. */
const ELLIPSE: readonly IUnit[] = divideCircle(ELLIPSE_SEGMENTS);
const CIRCLE: readonly IUnit[] = divideCircle(CIRCLE_SEGMENTS);

/**
 * Render the applied scene and rasterize the shapes of every figure over it, each
 * layer for every figure before the next layer begins.
 *
 * `place` is asked once the scene is rendered, when its matrices are those of
 * the frame. A shape with an absent point is left out. The triangles are
 * written in clip space, so the overlay is exact at any raster size and
 * independent of the scene's GL state. The renderer's framebuffer selection,
 * raster rectangle and clear state are captured before and restored after.
 */
export function drawLandmarks(
  scratch: ILandmarkScratch,
  frame: ILandmarkFrame,
  place: () => readonly ILandmarkFigure[],
): void {
  if (scratch.disposed)
    throw new Error("The keypoint overlay scratch was disposed.");
  const { renderer, scene, camera, width, height }: ILandmarkFrame = frame;
  open(scratch);
  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const autoClear: boolean = renderer.autoClear;
  let primary: IPrimaryFailure | undefined;
  try {
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    renderer.autoClear = true;
    renderer.render(scene, camera);

    const figures: readonly ILandmarkFigure[] = place();
    // Capacity before writing, because growing replaces the arrays.
    grow(
      scratch,
      figures
        .flatMap(({ set }): readonly Shape[] => set.layers.flat())
        .reduce(
          (sum: number, { type }: Shape): number => sum + VERTICES[type],
          0,
        ),
    );
    const builder: IBuilder = {
      xy: scratch.xy!.array as Float32Array,
      rgb: scratch.rgb!.array as Float32Array,
      count: 0,
      width,
      height,
    };
    const depth: number = Math.max(
      0,
      ...figures.map(({ set }): number => set.layers.length),
    );
    for (let layer: number = 0; layer < depth; ++layer)
      for (const { set, points } of figures) {
        const scale: number = set.height === undefined
          ? 1
          : height / set.height;
        for (const shape of set.layers[layer] ?? [])
          write(builder, points, shape, scale);
      }

    scratch.geometry!.setDrawRange(0, builder.count);
    if (builder.count > 0) {
      scratch.xy!.clearUpdateRanges();
      scratch.xy!.addUpdateRange(0, builder.count * 2);
      scratch.xy!.needsUpdate = true;
      scratch.rgb!.clearUpdateRanges();
      scratch.rgb!.addUpdateRange(0, builder.count * 3);
      scratch.rgb!.needsUpdate = true;
      renderer.autoClear = false;
      renderer.render(scratch.scene!, scratch.camera!);
    }
  } catch (error) {
    primary = { error };
  }
  const operations: (() => void)[] = [
    (): void => {
      renderer.autoClear = autoClear;
    },
    restoreFramebuffer,
  ];
  if (primary !== undefined) restoreRenderModeState(operations, primary);
  else restoreRenderModeState(operations);
}

type Shape = IAutoMovieLandmarkSet.IShape;
type Color = IAutoMovieLandmarkSet.IColor;
type Pixel = ILandmarkPixel;

interface IUnit {
  readonly cos: number;
  readonly sin: number;
}

interface IBuilder {
  readonly xy: Float32Array;
  readonly rgb: Float32Array;
  count: number;
  readonly width: number;
  readonly height: number;
}

function divideCircle(segments: number): IUnit[] {
  return Array.from(
    { length: segments },
    (_: unknown, index: number): IUnit => {
      const angle: number = ((index + 1) / segments) * Math.PI * 2;
      return {
        cos: AutoMovieGeometryMath.cos(angle),
        sin: AutoMovieGeometryMath.sin(angle),
      };
    },
  );
}

/** Append one shape of one figure, unless a point of it is absent. */
function write(
  builder: IBuilder,
  figure: ILandmarkFigure["points"],
  shape: Shape,
  scale: number,
): void {
  if (shape.type === "disc") {
    const at: Pixel | undefined = figure.get(shape.at);
    if (at !== undefined) disc(builder, at, shape.radius * scale, shape.color);
    return;
  }
  const from: Pixel | undefined = figure.get(shape.from);
  const to: Pixel | undefined = figure.get(shape.to);
  if (from === undefined || to === undefined) return;
  const half: number = (shape.width * scale) / 2;
  if (shape.type === "line") line(builder, from, to, half, shape.color);
  else ellipse(builder, from, to, half, shape.color);
}

/** Append one clip-space triangle, its corners given in pixels. */
function triangle(
  builder: IBuilder,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  color: Color,
): void {
  const { xy, rgb, width, height, count }: IBuilder = builder;
  const o: number = count * 2;
  xy[o] = (ax / width) * 2 - 1;
  xy[o + 1] = 1 - (ay / height) * 2;
  xy[o + 2] = (bx / width) * 2 - 1;
  xy[o + 3] = 1 - (by / height) * 2;
  xy[o + 4] = (cx / width) * 2 - 1;
  xy[o + 5] = 1 - (cy / height) * 2;
  const [r, g, b]: Color = color;
  for (let i: number = count * 3; i < (count + 3) * 3; i += 3) {
    rgb[i] = r;
    rgb[i + 1] = g;
    rgb[i + 2] = b;
  }
  builder.count = count + 3;
}

/** A filled ellipse from one point to the other. */
function ellipse(
  builder: IBuilder,
  a: Pixel,
  b: Pixel,
  semi: number,
  color: Color,
): void {
  const mx: number = (a.x + b.x) / 2;
  const my: number = (a.y + b.y) / 2;
  const dx: number = a.x - b.x;
  const dy: number = a.y - b.y;
  const half: number = Math.sqrt(dx * dx + dy * dy) / 2;
  if (half === 0) return;
  const ux: number = dx / (half * 2);
  const uy: number = dy / (half * 2);
  let px: number = mx + ux * half;
  let py: number = my + uy * half;
  for (const { cos, sin } of ELLIPSE) {
    const qx: number = mx + ux * cos * half - uy * sin * semi;
    const qy: number = my + uy * cos * half + ux * sin * semi;
    triangle(builder, mx, my, px, py, qx, qy, color);
    px = qx;
    py = qy;
  }
}

/** A filled circle. */
function disc(
  builder: IBuilder,
  center: Pixel,
  radius: number,
  color: Color,
): void {
  let px: number = center.x + radius;
  let py: number = center.y;
  for (const { cos, sin } of CIRCLE) {
    const qx: number = center.x + cos * radius;
    const qy: number = center.y + sin * radius;
    triangle(builder, center.x, center.y, px, py, qx, qy, color);
    px = qx;
    py = qy;
  }
}

/** A bar with flat ends. */
function line(
  builder: IBuilder,
  a: Pixel,
  b: Pixel,
  half: number,
  color: Color,
): void {
  const dx: number = b.x - a.x;
  const dy: number = b.y - a.y;
  const length: number = Math.sqrt(dx * dx + dy * dy);
  if (length === 0) return;
  const nx: number = (-dy / length) * half;
  const ny: number = (dx / length) * half;
  triangle(
    builder,
    ...[a.x + nx, a.y + ny, b.x + nx, b.y + ny] as const,
    ...[b.x - nx, b.y - ny] as const,
    color,
  );
  triangle(
    builder,
    ...[a.x + nx, a.y + ny, b.x - nx, b.y - ny] as const,
    ...[a.x - nx, a.y - ny] as const,
    color,
  );
}

/** Make the GPU objects at the first draw. */
function open(scratch: ILandmarkScratch): void {
  if (scratch.geometry !== undefined) return;
  scratch.geometry = new THREE.BufferGeometry();
  allocate(scratch, INITIAL_CAPACITY);
  scratch.geometry.setDrawRange(0, 0);
  scratch.material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.NoBlending,
  });
  scratch.scene = new THREE.Scene();
  scratch.scene.add(new THREE.Mesh(scratch.geometry, scratch.material));
  scratch.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}

/** Double the attributes' capacity until the frame's vertices fit. */
function grow(scratch: ILandmarkScratch, needed: number): void {
  const capacity: number = scratch.xy!.count;
  if (needed <= capacity) return;
  let next: number = capacity;
  while (next < needed) next *= 2;
  allocate(scratch, next);
}

function allocate(scratch: ILandmarkScratch, capacity: number): void {
  function attribute(size: number): THREE.BufferAttribute {
    const attr: THREE.BufferAttribute = new THREE.BufferAttribute(
      new Float32Array(capacity * size),
      size,
    ).setUsage(THREE.DynamicDrawUsage);
    attr.onUpload((): void => {
      attr.clearUpdateRanges();
    });
    return attr;
  }
  scratch.xy = attribute(2);
  scratch.rgb = attribute(3);
  scratch.geometry!.setAttribute("xy", scratch.xy);
  scratch.geometry!.setAttribute("rgb", scratch.rgb);
}

const VERTEX_SHADER: string = `precision highp float;
in vec2 xy;
in vec3 rgb;
out vec3 vertexColor;
void main() {
  vertexColor = rgb;
  gl_Position = vec4(xy, 0.0, 1.0);
}`;

const FRAGMENT_SHADER: string = `precision highp float;
in vec3 vertexColor;
out vec4 fragColor;
void main() {
  fragColor = vec4(vertexColor, 1.0);
}`;
