import type { ICaptureRaster, OpenCV } from "./captureTypes.ts";

type Mat = InstanceType<OpenCV["Mat"]>;

interface IPixel {
  x: number;
  y: number;
}

interface IRegion extends IPixel {
  width: number;
  height: number;
  area: number;
  touchesEdge: boolean;
}

interface ISilhouette {
  pixels: number;
  boundaryPixels: number;
  components: IRegion[];
  islands: IRegion[];
  holes: IRegion[];
}

interface IDistance {
  samples: number;
  meanPx: number | null;
  maxPx: number | null;
  at: IPixel | null;
  nearest: IPixel | null;
}

interface IMeasurements {
  before: ISilhouette;
  after: ISilhouette;
  beforeToAfter: IDistance;
  afterToBefore: IDistance;
  addedPixels: number;
  removedPixels: number;
}

/**
 * Compare isolated masks after the caller matches the capture records. A visible,
 * nonblack pixel belongs to the subject. Coordinates start at the top left.
 * Islands and enclosed gaps are inspection candidates, with no quality verdict.
 */
export function measureCapturePair(
  cv: OpenCV,
  before: ICaptureRaster,
  after: ICaptureRaster,
): IMeasurements {
  const { width, height } = before;
  if (before.pass !== "mask" || after.pass !== "mask")
    throw new RangeError("Contour measurement requires two mask passes.");
  if (
    width !== after.width ||
    height !== after.height ||
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0
  )
    throw new RangeError("Masks must have the same positive integer dimensions.");
  const size = width * height;
  if (before.rgba.length !== 4 * size || after.rgba.length !== 4 * size)
    throw new RangeError("Expected four bytes per mask pixel.");
  // The precise transform uses unsigned 32-bit squared distances. Labels are signed.
  if (
    (width - 1) * (width - 1) + (height - 1) * (height - 1) >= 0xffffffff ||
    size > 0x7fffffff
  )
    throw new RangeError("Mask exceeds the OpenCV distance or component range.");

  const first = new Uint8Array(size);
  const second = new Uint8Array(size);
  let addedPixels = 0;
  let removedPixels = 0;
  for (let i = 0; i < size; ++i) {
    first[i] = foreground(before.rgba, 4 * i);
    second[i] = foreground(after.rgba, 4 * i);
    if (first[i] !== second[i]) {
      if (first[i]) ++removedPixels;
      else ++addedPixels;
    }
  }
  // Each silhouette replaces its input with a distance-transform seed image.
  const a = silhouette(cv, width, height, first);
  const b = silhouette(cv, width, height, second);
  return {
    before: a,
    after: b,
    addedPixels,
    removedPixels,
    beforeToAfter: distances(
      cv, width, height, first, second, a.boundaryPixels, b.boundaryPixels,
    ),
    afterToBefore: distances(
      cv, width, height, second, first, b.boundaryPixels, a.boundaryPixels,
    ),
  };
}

function foreground(rgba: Uint8Array, i: number): number {
  return rgba[i + 3] && (rgba[i] || rgba[i + 1] || rgba[i + 2]) ? 255 : 0;
}

/**
 * A two-level hierarchy puts every foreground contour at the top, including
 * islands inside holes. Retain the foreground rim of each hole. Thin strokes
 * and single-pixel walls can visit the same pixel more than once.
 *
 * [OpenCV contour extraction](https://github.com/opencv/opencv/blob/4.x/modules/imgproc/src/contours_new.cpp)
 */
function silhouette(
  cv: OpenCV,
  width: number,
  height: number,
  mask: Uint8Array,
): ISilhouette {
  const image = new cv.Mat(height, width, cv.CV_8UC1);
  try {
    image.data.set(mask);
    const components = regions(cv, image, 8);
    let pixels = 0;
    for (const component of components) pixels += component.area;
    mask.fill(255);
    if (!pixels)
      return { pixels, boundaryPixels: 0, components, islands: [], holes: [] };
    let boundaryPixels = 0;
    let enclosed = false;
    const contours = new cv.MatVector();
    try {
      const hierarchy = new cv.Mat();
      try {
        cv.findContours(
          image, contours, hierarchy, cv.RETR_CCOMP, cv.CHAIN_APPROX_NONE,
        );
        const count = contours.size();
        for (let i = 0; i < count; ++i) {
          if (hierarchy.data32S[4 * i + 3]! >= 0) enclosed = true;
          const contour = contours.get(i);
          try {
            const points = contour.data32S;
            for (let j = 0; j < points.length; j += 2) {
              const index = points[j + 1]! * width + points[j]!;
              if (mask[index] === 0) continue;
              mask[index] = 0;
              ++boundaryPixels;
            }
          } finally {
            contour.delete();
          }
        }
      } finally {
        hierarchy.delete();
      }
    } finally {
      contours.delete();
    }
    // Count background pixels directly. Contour polygon area includes the
    // surrounding rim and would overstate a one-pixel hole.
    let holes: IRegion[] = [];
    if (enclosed) {
      const data = image.data;
      for (let i = 0; i < data.length; ++i) data[i] = data[i] ? 0 : 255;
      holes = regions(cv, image, 4).filter((region) => !region.touchesEdge);
    }
    return {
      pixels,
      boundaryPixels,
      components,
      islands: components.slice(1),
      holes,
    };
  } finally {
    image.delete();
  }
}

/**
 * Order by decreasing pixel area, then first occupied pixel in raster order.
 * Label numbers can vary with the connected-component algorithm.
 *
 * [OpenCV component statistics](https://github.com/opencv/opencv/blob/4.x/modules/imgproc/src/connectedcomponents.cpp)
 */
function regions(cv: OpenCV, image: Mat, connectivity: 4 | 8): IRegion[] {
  const allocated: Mat[] = [];
  try {
    const labels = new cv.Mat();
    allocated.push(labels);
    const stats = new cv.Mat();
    allocated.push(stats);
    const centroids = new cv.Mat();
    allocated.push(centroids);
    const count = cv.connectedComponentsWithStats(
      image, labels, stats, centroids, connectivity, cv.CV_32S,
    );
    const seen = new Uint8Array(count);
    seen[0] = 1;
    const result: IRegion[] = [];
    const values = stats.data32S;
    const stride = stats.cols;
    for (const label of labels.data32S) {
      if (seen[label]) continue;
      seen[label] = 1;
      const offset = label * stride;
      const x = values[offset + cv.CC_STAT_LEFT]!;
      const y = values[offset + cv.CC_STAT_TOP]!;
      const width = values[offset + cv.CC_STAT_WIDTH]!;
      const height = values[offset + cv.CC_STAT_HEIGHT]!;
      result.push({
        x,
        y,
        width,
        height,
        area: values[offset + cv.CC_STAT_AREA]!,
        touchesEdge:
          x === 0 ||
          y === 0 ||
          x + width === image.cols ||
          y + height === image.rows,
      });
      if (result.length === count - 1) break;
    }
    return result.sort((a, b) => b.area - a.area);
  } finally {
    for (const mat of allocated) mat.delete();
  }
}

/**
 * Sample the precise Euclidean distance to the target boundary at each source
 * boundary pixel. The labelled transform uses a chamfer approximation, so find
 * the nearest witness for the maximum separately. Ties keep raster order.
 *
 * [OpenCV precise distance transform](https://github.com/opencv/opencv/blob/4.x/modules/imgproc/src/distransform.cpp)
 */
function distances(
  cv: OpenCV,
  width: number,
  height: number,
  source: Uint8Array,
  target: Uint8Array,
  samples: number,
  targetCount: number,
): IDistance {
  if (!samples || !targetCount)
    return { samples, meanPx: null, maxPx: null, at: null, nearest: null };
  const seed = new cv.Mat(height, width, cv.CV_8UC1);
  let sum = 0;
  let maxPx = -1;
  let index = 0;
  try {
    seed.data.set(target);
    const output = new cv.Mat();
    try {
      cv.distanceTransform(
        seed, output, cv.DIST_L2, cv.DIST_MASK_PRECISE, cv.CV_32F,
      );
      const values = output.data32F;
      for (let i = 0; i < source.length; ++i) {
        if (source[i]) continue;
        const distance = values[i]!;
        sum += distance;
        if (distance > maxPx) {
          maxPx = distance;
          index = i;
        }
      }
    } finally {
      output.delete();
    }
  } finally {
    seed.delete();
  }
  const at = { x: index % width, y: Math.floor(index / width) };
  let best = Infinity;
  let nearest: IPixel | null = null;
  for (let i = 0; i < target.length; ++i) {
    if (target[i]) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    const dx = x - at.x;
    const dy = y - at.y;
    const squared = dx * dx + dy * dy;
    if (squared < best) {
      best = squared;
      nearest = { x, y };
    }
  }
  return { samples, meanPx: sum / samples, maxPx, at, nearest };
}
