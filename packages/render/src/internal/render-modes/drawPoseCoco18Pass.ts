import type { IAutoMovieWholeBodyLandmarkState } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderFramebufferRenderer } from "../../scene/viewer/IAutoMovieRenderFramebufferRenderer";
import { captureFramebufferRestore } from "../raster-processing/captureFramebufferRestore";
import type { IPoseCoco18Pose } from "./IPoseCoco18Pose";
import type { IPoseCoco18Scratch } from "./IPoseCoco18Scratch";
import type { IPoseFigure } from "./IPoseFigure";
import type { IPoseLandmarks } from "./IPoseLandmarks";
import type { IPrimaryFailure } from "./IPrimaryFailure";
import { POSE_COCO18_COLORS } from "./POSE_COCO18_COLORS";
import { POSE_COCO18_HAND_EDGES } from "./POSE_COCO18_HAND_EDGES";
import { POSE_COCO18_HAND_WIDTH } from "./POSE_COCO18_HAND_WIDTH";
import { POSE_COCO18_KEYPOINT_RADIUS } from "./POSE_COCO18_KEYPOINT_RADIUS";
import { POSE_COCO18_LIMBS } from "./POSE_COCO18_LIMBS";
import { POSE_COCO18_STICK_WIDTH } from "./POSE_COCO18_STICK_WIDTH";
import { POSE_WHOLEBODY_FACE_RADIUS } from "./POSE_WHOLEBODY_FACE_RADIUS";
import { POSE_WHOLEBODY_TOES } from "./POSE_WHOLEBODY_TOES";
import { collectPoseCoco18Skeletons } from "./collectPoseCoco18Skeletons";
import { derivePoseCoco18Pose } from "./derivePoseCoco18Pose";
import { placePoseLandmarks } from "./placePoseLandmarks";
import { reportPoseLandmarks } from "./reportPoseLandmarks";
import { restoreRenderModeState } from "./restoreRenderModeState";

/** Triangles per ellipse stick. */
const STICK_SEGMENTS: number = 48;
/** Triangles per keypoint circle. */
const CIRCLE_SEGMENTS: number = 24;
/** Vertex capacity the scratch's attributes are grown to at the first draw. */
const INITIAL_CAPACITY: number = 1 << 16;

/** Precomputed unit-circle tables for constant-segment sticks and circles. */
const STICK_COS: Float64Array = new Float64Array(STICK_SEGMENTS);
const STICK_SIN: Float64Array = new Float64Array(STICK_SEGMENTS);
for (let i: number = 0; i < STICK_SEGMENTS; ++i) {
  const angle: number = ((i + 1) / STICK_SEGMENTS) * Math.PI * 2;
  STICK_COS[i] = Math.cos(angle);
  STICK_SIN[i] = Math.sin(angle);
}
const CIRCLE_COS: Float64Array = new Float64Array(CIRCLE_SEGMENTS);
const CIRCLE_SIN: Float64Array = new Float64Array(CIRCLE_SEGMENTS);
for (let i: number = 0; i < CIRCLE_SEGMENTS; ++i) {
  const angle: number = ((i + 1) / CIRCLE_SEGMENTS) * Math.PI * 2;
  CIRCLE_COS[i] = Math.cos(angle);
  CIRCLE_SIN[i] = Math.sin(angle);
}
const HAND_EDGE_COLORS: readonly (readonly [number, number, number])[] =
  POSE_COCO18_HAND_EDGES.map(
    (
      _: readonly [number, number],
      edge: number,
    ): readonly [number, number, number] => handEdgeColor(edge),
  );

/** The most vertices one posed skeleton's overlay can emit. */
const VERTICES_PER_POSE: number =
  (POSE_COCO18_LIMBS.length + POSE_WHOLEBODY_TOES.length) *
    STICK_SEGMENTS *
    3 +
  (18 + POSE_WHOLEBODY_TOES.length) * CIRCLE_SEGMENTS * 3 +
  2 * (POSE_COCO18_HAND_EDGES.length * 6 + 21 * CIRCLE_SEGMENTS * 3);

/**
 * Rasterize the pose pass's `coco18` overlay over the black pass render, as
 * DWPose draws it: every limb a filled ellipse stick of semi-width 4 px in
 * the limb's palette colour, every keypoint a filled circle of radius 4 px in
 * the joint's palette colour, hand edges stroked 2 px wide in the edge's hue
 * `i / 20` and hand keypoints circled red. Limbs draw before the keypoints
 * that cap them, bodies before hands.
 *
 * `landmarks`, placed only for `coco-wholebody`, add each bound figure's toe
 * keypoints with their ankle limbs, as Wan2.2-Animate draws them, and its
 * visible face points as white circles of radius 3 px after the hands, as
 * DWPose draws them. Without landmarks the overlay is exactly `coco18`'s.
 * Returns what was drawn of each landmark, in their order; none without them.
 *
 * Joints are projected with the drawing camera; a joint behind it is dropped
 * with the segments touching it, as a detector's missed keypoint drops them.
 * The triangles are written in clip space, so the overlay is exact at any
 * raster size and independent of the scene's GL state. The renderer's
 * framebuffer selection, raster rectangle and clear state are captured before
 * and restored after.
 */
export function drawPoseCoco18Pass(
  scratch: IPoseCoco18Scratch,
  renderer: IPoseCoco18Renderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  landmarks: readonly AutoMovieRenderInspection.IPlacedLandmark[] = [],
): IAutoMovieWholeBodyLandmarkState[] {
  if (scratch.disposed)
    throw new Error("The pose overlay scratch was disposed.");

  if (
    scratch.geometry === undefined ||
    scratch.xy === undefined ||
    scratch.rgb === undefined ||
    scratch.material === undefined ||
    scratch.scene === undefined ||
    scratch.camera === undefined
  ) {
    scratch.xy = new THREE.BufferAttribute(
      new Float32Array(INITIAL_CAPACITY * 2),
      2,
    );
    scratch.xy.setUsage(THREE.DynamicDrawUsage);
    scratch.rgb = new THREE.BufferAttribute(
      new Float32Array(INITIAL_CAPACITY * 3),
      3,
    );
    scratch.rgb.setUsage(THREE.DynamicDrawUsage);
    scratch.geometry = new THREE.BufferGeometry();
    scratch.geometry.setAttribute("xy", scratch.xy);
    scratch.geometry.setAttribute("rgb", scratch.rgb);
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
    scratch.geometry.setDrawRange(0, 0);
  }

  // The scene's black pass render, then the overlay over it.
  const restoreFramebuffer: () => void = captureFramebufferRestore(renderer);
  const autoClear: boolean = renderer.autoClear;
  let primary: IPrimaryFailure | undefined;
  let states: IAutoMovieWholeBodyLandmarkState[] = [];
  try {
    renderer.setRenderTarget(null);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, width, height);
    renderer.autoClear = true;
    renderer.render(scene, camera);

    const figures: IPoseFigure[] = collectPoseCoco18Skeletons(
      scene,
      landmarks.length !== 0,
    );
    const poses: IPoseCoco18Pose[] = figures.map(derivePoseCoco18Pose);
    const placed: (IPoseLandmarks | null)[] = figures.map(
      (figure: IPoseFigure): IPoseLandmarks | null =>
        placePoseLandmarks(figure, landmarks),
    );
    if (landmarks.length !== 0)
      states = reportPoseLandmarks(landmarks, figures, placed);
    // Capacity before writing: a triangle beyond capacity cannot be appended.
    grow(
      scratch,
      poses.length * VERTICES_PER_POSE +
        landmarks.length * CIRCLE_SEGMENTS * 3,
    );
    const builder: IBuilder = {
      xy: scratch.xy.array as Float32Array,
      rgb: scratch.rgb.array as Float32Array,
      count: 0,
      width,
      height,
      clip: new THREE.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
      ndc: new THREE.Vector4(),
    };
    const projectedBodies: (IPixel | null)[][] = poses.map(
      (pose: IPoseCoco18Pose): (IPixel | null)[] => {
        const body: (IPixel | null)[] = new Array<IPixel | null>(
          pose.body.length,
        );
        for (let joint: number = 0; joint < pose.body.length; ++joint)
          body[joint] = project(pose.body[joint] ?? null, builder);
        return body;
      },
    );
    for (let figure: number = 0; figure < poses.length; ++figure) {
      const body: (IPixel | null)[] = projectedBodies[figure]!;
      for (let limb: number = 0; limb < POSE_COCO18_LIMBS.length; ++limb) {
        const pair: readonly [number, number] = POSE_COCO18_LIMBS[limb]!;
        const pa: IPixel | null = body[pair[0]] ?? null;
        const pb: IPixel | null = body[pair[1]] ?? null;
        if (pa !== null && pb !== null)
          stick(builder, pa, pb, POSE_COCO18_COLORS[limb]!);
      }
      // Wan2.2-Animate appends the ankle-to-toe limbs after BODY_18's.
      const figurePlaced: IPoseLandmarks | null = placed[figure] ?? null;
      if (figurePlaced !== null) {
        for (let foot: number = 0; foot < POSE_WHOLEBODY_TOES.length; ++foot) {
          const entry = POSE_WHOLEBODY_TOES[foot]!;
          const toe: IPixel | null = figurePlaced.toes[foot] ?? null;
          const pa: IPixel | null = body[entry.ankle] ?? null;
          if (toe !== null && pa !== null) stick(builder, pa, toe, entry.limb);
        }
      }
    }
    for (let figure: number = 0; figure < poses.length; ++figure) {
      const body: (IPixel | null)[] = projectedBodies[figure]!;
      for (let joint: number = 0; joint < body.length; ++joint) {
        const p: IPixel | null = body[joint]!;
        if (p !== null)
          circle(
            builder,
            p,
            POSE_COCO18_KEYPOINT_RADIUS,
            POSE_COCO18_COLORS[joint]!,
          );
      }
      const figurePlaced: IPoseLandmarks | null = placed[figure] ?? null;
      if (figurePlaced !== null) {
        for (let foot: number = 0; foot < POSE_WHOLEBODY_TOES.length; ++foot) {
          const toe: IPixel | null = figurePlaced.toes[foot] ?? null;
          if (toe !== null)
            circle(
              builder,
              toe,
              POSE_COCO18_KEYPOINT_RADIUS,
              POSE_WHOLEBODY_TOES[foot]!.keypoint,
            );
        }
      }
    }
    for (const pose of poses)
      for (const hand of [pose.leftHand, pose.rightHand]) {
        if (hand === null) continue;
        const pixels: (IPixel | null)[] = new Array<IPixel | null>(hand.length);
        for (let i: number = 0; i < hand.length; ++i)
          pixels[i] = project(hand[i]!, builder);
        for (let edge: number = 0; edge < POSE_COCO18_HAND_EDGES.length; ++edge) {
          const pair: readonly [number, number] = POSE_COCO18_HAND_EDGES[edge]!;
          const pa: IPixel | null = pixels[pair[0]]!;
          const pb: IPixel | null = pixels[pair[1]]!;
          if (pa !== null && pb !== null)
            stroke(builder, pa, pb, HAND_EDGE_COLORS[edge]!);
        }
        for (let i: number = 0; i < pixels.length; ++i) {
          const p: IPixel | null = pixels[i]!;
          if (p !== null) circle(builder, p, POSE_COCO18_KEYPOINT_RADIUS, RED);
        }
      }
    // DWPose draws the face after the body and hands.
    for (const landmark of placed)
      for (const p of landmark?.face ?? [])
        circle(builder, p, POSE_WHOLEBODY_FACE_RADIUS, WHITE);

    scratch.xy.needsUpdate = true;
    scratch.rgb.needsUpdate = true;
    scratch.geometry.setDrawRange(0, builder.count);
    renderer.autoClear = false;
    renderer.render(scratch.scene, scratch.camera);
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
  return states;
}

interface IPixel {
  x: number;
  y: number;
}

interface IBuilder {
  xy: Float32Array;
  rgb: Float32Array;
  count: number;
  width: number;
  height: number;
  clip: THREE.Matrix4;
  ndc: THREE.Vector4;
}

/** Project a world joint into pixel coordinates; null behind the camera. */
function project(
  point: THREE.Vector3 | null,
  builder: IBuilder,
): IPixel | null {
  if (point === null) return null;
  const v: THREE.Vector4 = builder.ndc
    .set(point.x, point.y, point.z, 1)
    .applyMatrix4(builder.clip);
  if (v.w <= 1e-9) return null;
  return {
    x: ((v.x / v.w + 1) / 2) * builder.width,
    y: ((1 - v.y / v.w) / 2) * builder.height,
  };
}

/** Append one clip-space triangle, dropping it when capacity runs out. */
function triangle(
  builder: IBuilder,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  color: readonly [number, number, number],
): void {
  const xy: Float32Array = builder.xy;
  const capacity: number = xy.length / 2;
  const base: number = builder.count;
  if (base + 3 > capacity) return;
  const rgb: Float32Array = builder.rgb;
  const { width, height } = builder;
  const o2: number = base * 2;
  const o3: number = base * 3;
  const r: number = color[0];
  const g: number = color[1];
  const b: number = color[2];
  xy[o2] = (ax / width) * 2 - 1;
  xy[o2 + 1] = 1 - (ay / height) * 2;
  xy[o2 + 2] = (bx / width) * 2 - 1;
  xy[o2 + 3] = 1 - (by / height) * 2;
  xy[o2 + 4] = (cx / width) * 2 - 1;
  xy[o2 + 5] = 1 - (cy / height) * 2;
  rgb[o3] = r;
  rgb[o3 + 1] = g;
  rgb[o3 + 2] = b;
  rgb[o3 + 3] = r;
  rgb[o3 + 4] = g;
  rgb[o3 + 5] = b;
  rgb[o3 + 6] = r;
  rgb[o3 + 7] = g;
  rgb[o3 + 8] = b;
  builder.count = base + 3;
}

/** The limb stick: the filled ellipse DWPose's `ellipse2Poly` approximates. */
function stick(
  builder: IBuilder,
  a: IPixel,
  b: IPixel,
  color: readonly [number, number, number],
): void {
  const mx: number = (a.x + b.x) / 2;
  const my: number = (a.y + b.y) / 2;
  const dx: number = a.x - b.x;
  const dy: number = a.y - b.y;
  const half: number = Math.sqrt(dx * dx + dy * dy) / 2;
  if (half === 0) return;
  const ux: number = dx / (half * 2);
  const uy: number = dy / (half * 2);
  const vx: number = -uy;
  const vy: number = ux;
  let px: number = mx + ux * half;
  let py: number = my + uy * half;
  for (let i: number = 0; i < STICK_SEGMENTS; ++i) {
    const cos: number = STICK_COS[i]!;
    const sin: number = STICK_SIN[i]!;
    const qx: number = mx +
      ux * cos * half +
      vx * sin * POSE_COCO18_STICK_WIDTH;
    const qy: number = my +
      uy * cos * half +
      vy * sin * POSE_COCO18_STICK_WIDTH;
    triangle(builder, mx, my, px, py, qx, qy, color);
    px = qx;
    py = qy;
  }
}

/** A keypoint's filled circle, radius in pixels. */
function circle(
  builder: IBuilder,
  center: IPixel,
  radius: number,
  color: readonly [number, number, number],
): void {
  let px: number = center.x + radius;
  let py: number = center.y;
  for (let i: number = 0; i < CIRCLE_SEGMENTS; ++i) {
    const qx: number = center.x + CIRCLE_COS[i]! * radius;
    const qy: number = center.y + CIRCLE_SIN[i]! * radius;
    triangle(builder, center.x, center.y, px, py, qx, qy, color);
    px = qx;
    py = qy;
  }
}

/** A hand edge: a flat rectangle stroke of the pass's hand width. */
function stroke(
  builder: IBuilder,
  a: IPixel,
  b: IPixel,
  color: readonly [number, number, number],
): void {
  const dx: number = b.x - a.x;
  const dy: number = b.y - a.y;
  const length: number = Math.sqrt(dx * dx + dy * dy);
  if (length === 0) return;
  const nx: number = (-dy / length) * (POSE_COCO18_HAND_WIDTH / 2);
  const ny: number = (dx / length) * (POSE_COCO18_HAND_WIDTH / 2);
  triangle(
    builder,
    a.x + nx,
    a.y + ny,
    b.x + nx,
    b.y + ny,
    b.x - nx,
    b.y - ny,
    color,
  );
  triangle(
    builder,
    a.x + nx,
    a.y + ny,
    b.x - nx,
    b.y - ny,
    a.x - nx,
    a.y - ny,
    color,
  );
}

/** matplotlib `hsv_to_rgb([i / 20, 1, 1])`: the hue wheel over edge index. */
function handEdgeColor(edge: number): readonly [number, number, number] {
  const h: number = (edge / POSE_COCO18_HAND_EDGES.length) * 6;
  const i: number = Math.floor(h);
  const f: number = h - i;
  switch (i % 6) {
    case 0:
      return [1, f, 0];
    case 1:
      return [1 - f, 1, 0];
    case 2:
      return [0, 1, f];
    case 3:
      return [0, 1 - f, 1];
    case 4:
      return [f, 0, 1];
    default:
      return [1, 0, 1 - f];
  }
}

/** Hand keypoints are red circles in DWPose. */
const RED: readonly [number, number, number] = [1, 0, 0];

/** Face keypoints are white circles in DWPose. */
const WHITE: readonly [number, number, number] = [1, 1, 1];

/** Double attribute capacity until the frame's vertices fit. */
function grow(scratch: IPoseCoco18Scratch, needed: number): void {
  const capacity: number = scratch.xy!.array.length / 2;
  if (needed <= capacity) return;
  let next: number = capacity;
  while (next < needed) next *= 2;
  const xy: THREE.BufferAttribute = new THREE.BufferAttribute(
    new Float32Array(next * 2),
    2,
  );
  xy.setUsage(THREE.DynamicDrawUsage);
  xy.array.set(scratch.xy!.array);
  const rgb: THREE.BufferAttribute = new THREE.BufferAttribute(
    new Float32Array(next * 3),
    3,
  );
  rgb.setUsage(THREE.DynamicDrawUsage);
  rgb.array.set(scratch.rgb!.array);
  scratch.geometry!.setAttribute("xy", xy);
  scratch.geometry!.setAttribute("rgb", rgb);
  scratch.xy = xy;
  scratch.rgb = rgb;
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

type IPoseCoco18Renderer = IAutoMovieRenderFramebufferRenderer &
  Pick<THREE.WebGLRenderer, "autoClear" | "render">;
