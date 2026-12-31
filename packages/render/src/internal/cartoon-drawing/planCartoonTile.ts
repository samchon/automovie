import * as THREE from "three";

import type { startSurfaceDrawing } from "../draw-faults/startSurfaceDrawing";
import { CARTOON_LINE_RULES } from "./CARTOON_LINE_RULES";

/**
 * Draw a window with the neighbouring samples its line filters read. Only
 * auxiliary targets grow. Clip coordinates are scaled and shifted over the
 * added margins so that lens shifts and sub-frame offsets stay in the lens.
 *
 * @param viewport Device pixels, from the lower left.
 * @param widest Widest line before thinning with depth, in device pixels.
 * @param limit Maximum texture side on this device, in pixels.
 * @param report Report a reduced border on the drawing camera.
 * @returns The larger body and mark viewport, or null for a whole gate.
 */
export function planCartoonTile(
  camera: THREE.Camera & Partial<Pick<THREE.PerspectiveCamera, "view">>,
  viewport: THREE.Vector4,
  widest: number,
  limit: number,
  report: ReturnType<typeof startSurfaceDrawing>,
): ITile | null {
  const { view } = camera;
  if (!view?.enabled) return null;
  const { x, y, z: width, w: height } = viewport;
  const dx: number = width / view.width;
  const dy: number = height / view.height;
  const radius: number = reach(widest);
  let limited: boolean = false;
  const [left, right] = margins(
    view.offsetX * dx,
    (view.fullWidth - view.offsetX - view.width) * dx,
    width,
  );
  const [bottom, top] = margins(
    (view.fullHeight - view.offsetY - view.height) * dy,
    view.offsetY * dy,
    height,
  );
  if (limited)
    report(camera, {
      code: "cartoon-tile-limited",
      category: "warning",
      message: `Outline samples beyond the ${limit}-pixel texture limit are clamped at the crop boundary.`,
    });
  if (left + right + bottom + top === 0) return null;
  const across: number = width + left + right;
  const high: number = height + bottom + top;
  return {
    viewport: new THREE.Vector4(0, 0, across, high),
    offset: new THREE.Vector2(left - x, bottom - y),
    projection: new THREE.Matrix4()
      .makeScale(width / across, height / high, 1)
      .setPosition((left - right) / across, (bottom - top) / high, 0)
      .multiply(camera.projectionMatrix),
  };

  function margins(
    before: number,
    after: number,
    side: number,
  ): [number, number] {
    // Match the full gate's two-pixel derivative quads at the lower left.
    const start: number = Math.max(0, Math.round(before));
    const first: number = Math.min(start, radius + (start - radius) % 2);
    const last: number = Math.min(radius, Math.max(0, Math.round(after)));
    const room: number = Math.max(0, limit - side);
    if (first + last <= room) return [first, last];
    limited = true;
    const kept: number = Math.round(room * first / (first + last));
    return [kept, room - kept];
  }
}

interface ITile {
  readonly viewport: THREE.Vector4;
  readonly offset: THREE.Vector2;
  readonly projection: THREE.Matrix4;
}

/**
 * Support of CARTOON_LINE_SHADERS in pixels per axis. An edge reads up
 * to three neighbouring depths or a gap one width across. A walk advances
 * at most one pixel per coordinate each step. The two Gaussian passes run
 * on perpendicular axes. The rim disc reads bodies directly.
 */
function reach(widest: number): number {
  const width: number = Math.max(CARTOON_LINE_RULES.finest, Math.fround(widest));
  const edge: number = Math.max(3, Math.floor(width));
  const hold: number = Math.max(
    2,
    Math.min(CARTOON_LINE_RULES.walk, Math.ceil(CARTOON_LINE_RULES.hold * width)),
    Math.ceil(CARTOON_LINE_RULES.bridge * width),
    Math.ceil(CARTOON_LINE_RULES.beside * width),
  );
  const bell: number = Math.ceil(CARTOON_LINE_RULES.span * Math.max(CARTOON_LINE_RULES.sigma, width / 2));
  const disc: number = Math.ceil(
    CARTOON_LINE_RULES.wide * Math.max(CARTOON_LINE_RULES.disc, CARTOON_LINE_RULES.rim * width),
  );
  return Math.max(edge + hold + bell, disc);
}
