import { FLOW_DEPTH_RATIO } from "./FLOW_DEPTH_RATIO";
import type { IFlowFrame } from "./IFlowFrame";
import type { IPrepareFlowFrameProps } from "./IPrepareFlowFrameProps";

/**
 * Resolve which surface point every pixel centre of a placed second shows.
 *
 * Each CPU-readable triangle is scan converted in 2D homogeneous coordinates
 * (Olano and Greer, "Triangle Scan Conversion using 2D Homogeneous
 * Coordinates", Graphics Hardware 1997): the edge functions are the cross
 * products of the clip-space corners `(x, y, w)`, so a triangle that crosses
 * the eye plane needs no clipping and its weights are perspective-correct.
 * A pixel takes the covering triangle of its drawn winding whose depth is
 * closest to the depth the GPU drew there, and only one that agrees with it
 * within {@link FLOW_DEPTH_RATIO} both ways: a point is in front of the drawn
 * surface when its depth times that ratio still exceeds it, which is the test
 * Kubric applies to tell an occluded point (`estimate_occlusion_by_depth_and_segment`
 * in `challenges/point_tracking/dataset.py`, Apache-2.0, commit
 * 63243f347584f034020a022cbb6258b201940ed4), and behind it in the converse.
 * A cutout's hole therefore shows the surface behind the card, and a pixel the
 * GPU drew from a surface the CPU cannot read shows none.
 *
 * @param props The raster, the shown shot, the depth convention, the
 *   surfaces and the depth the GPU drew, bottom-up RGBA as `readPixels`
 *   returns it: the reciprocal of camera-space depth in red, and alpha zero
 *   where the drawn surface cannot be read on the CPU.
 */
export function prepareFlowFrame(
  props: IPrepareFlowFrameProps,
): IFlowFrame {
  const { width, height, surfaces }: IPrepareFlowFrameProps = props;
  const pixels: number = width * height;
  const depth: Float32Array = new Float32Array(pixels);
  const readable: Uint8Array = new Uint8Array(pixels);
  for (let y: number = 0; y < height; ++y)
    for (let x: number = 0; x < width; ++x) {
      const drawn: number = ((height - 1 - y) * width + x) * 4;
      const inverse: number = props.inverse[drawn]!;
      depth[y * width + x] = inverse > 0 ? 1 / inverse : Infinity;
      readable[y * width + x] = props.inverse[drawn + 3]! > 0 ? 1 : 0;
    }
  const owner: Int32Array = new Int32Array(pixels).fill(-1);
  const triangle: Int32Array = new Int32Array(pixels).fill(-1);
  const weights: Float64Array = new Float64Array(pixels * 3);
  const error: Float64Array = new Float64Array(pixels).fill(Infinity);

  for (let index: number = 0; index < surfaces.length; ++index) {
    const surface = surfaces[index]!;
    const c: Float64Array = surface.corners;
    const windings: Int8Array = surface.windings;
    for (let k: number = 0; k < windings.length; ++k) {
      const o: number = k * 15;
      const x0: number = c[o]!, y0: number = c[o + 1]!, w0: number = c[o + 3]!;
      const x1: number = c[o + 5]!, y1: number = c[o + 6]!, w1: number = c[o + 8]!;
      const x2: number = c[o + 10]!, y2: number = c[o + 11]!, w2: number = c[o + 13]!;
      // Every corner beyond one clip plane: nothing of it is drawn.
      if (
        (w0 <= 0 && w1 <= 0 && w2 <= 0) ||
        (x0 > w0 && x1 > w1 && x2 > w2) ||
        (x0 < -w0 && x1 < -w1 && x2 < -w2) ||
        (y0 > w0 && y1 > w1 && y2 > w2) ||
        (y0 < -w0 && y1 < -w1 && y2 < -w2)
      )
        continue;
      // Edge functions: the cross products of the other two corners.
      const ax: number = y1 * w2 - w1 * y2,
        ay: number = w1 * x2 - x1 * w2,
        aw: number = x1 * y2 - y1 * x2;
      const bx: number = y2 * w0 - w2 * y0,
        by: number = w2 * x0 - x2 * w0,
        bw: number = x2 * y0 - y2 * x0;
      const cx: number = y0 * w1 - w0 * y1,
        cy: number = w0 * x1 - x0 * w1,
        cw: number = x0 * y1 - y0 * x1;
      const det: number = x0 * ax + y0 * ay + w0 * aw;
      const winding: number = windings[k]!;
      if (det === 0 || (winding !== 0 && Math.sign(det) !== winding)) continue;

      // The pixels whose centres the triangle can cover.
      let left: number = 0, right: number = width - 1;
      let top: number = 0, bottom: number = height - 1;
      if (w0 > 0 && w1 > 0 && w2 > 0) {
        const nx0: number = x0 / w0;
        const nx1: number = x1 / w1;
        const nx2: number = x2 / w2;
        const ny0: number = y0 / w0;
        const ny1: number = y1 / w1;
        const ny2: number = y2 / w2;
        const minNx: number = nx0 <= nx1 ? (nx0 <= nx2 ? nx0 : nx2) : (nx1 <= nx2 ? nx1 : nx2);
        const maxNx: number = nx0 >= nx1 ? (nx0 >= nx2 ? nx0 : nx2) : (nx1 >= nx2 ? nx1 : nx2);
        const minNy: number = ny0 <= ny1 ? (ny0 <= ny2 ? ny0 : ny2) : (ny1 <= ny2 ? ny1 : ny2);
        const maxNy: number = ny0 >= ny1 ? (ny0 >= ny2 ? ny0 : ny2) : (ny1 >= ny2 ? ny1 : ny2);
        left = Math.max(left, Math.ceil(((minNx + 1) * width) / 2 - 0.5));
        right = Math.min(right, Math.floor(((maxNx + 1) * width) / 2 - 0.5));
        top = Math.max(top, Math.ceil(((1 - maxNy) * height) / 2 - 0.5));
        bottom = Math.min(bottom, Math.floor(((1 - minNy) * height) / 2 - 0.5));
      }
      const d0: number = c[o + 4]!, d1: number = c[o + 9]!, d2: number = c[o + 14]!;
      for (let py: number = top; py <= bottom; ++py) {
        const Y: number = 1 - (2 * (py + 0.5)) / height;
        const ayY: number = ay * Y;
        const byY: number = by * Y;
        const cyY: number = cy * Y;
        const rowOffset: number = py * width;
        for (let px: number = left; px <= right; ++px) {
          const at: number = rowOffset + px;
          if (readable[at] === 0) continue;
          const X: number = (2 * (px + 0.5)) / width - 1;
          const l0: number = (ax * X + ayY + aw) / det;
          const l1: number = (bx * X + byY + bw) / det;
          const l2: number = (cx * X + cyY + cw) / det;
          if (l0 < 0 || l1 < 0 || l2 < 0) continue;
          const sum: number = l0 + l1 + l2;
          if (sum <= 0) continue;
          const drawn: number = depth[at]!;
          const point: number = (l0 * d0 + l1 * d1 + l2 * d2) / sum;
          if (
            point <= 0 ||
            drawn < point * FLOW_DEPTH_RATIO ||
            point < drawn * FLOW_DEPTH_RATIO
          )
            continue;
          const miss: number = Math.abs(point - drawn);
          if (miss >= error[at]!) continue;
          error[at] = miss;
          owner[at] = index;
          triangle[at] = k;
          const wAt: number = at * 3;
          weights[wAt] = l0 / sum;
          weights[wAt + 1] = l1 / sum;
          weights[wAt + 2] = l2 / sum;
        }
      }
    }
  }
  return {
    width,
    height,
    shot: props.shot,
    floor: props.floor,
    surfaces,
    depth,
    owner,
    triangle,
    weights,
  };
}
