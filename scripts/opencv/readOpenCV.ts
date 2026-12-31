import type { OpenCV } from "./captureTypes.ts";

const operations = [
  "Mat", "MatVector", "connectedComponentsWithStats", "findContours", "distanceTransform",
] as const;
const constants = [
  "CV_8UC1", "CV_32S", "CV_32F", "CC_STAT_LEFT", "CC_STAT_TOP", "CC_STAT_WIDTH",
  "CC_STAT_HEIGHT", "CC_STAT_AREA", "RETR_CCOMP", "CHAIN_APPROX_NONE", "DIST_L2",
  "DIST_MASK_PRECISE",
] as const;

let loading: Promise<OpenCV> | undefined;

/** Share one initialization across all requested views. */
export function readOpenCV(): Promise<OpenCV> {
  return loading ??= initialize();
}

/**
 * The pinned OpenCV.js module resolves its own thenable with itself. Signal
 * readiness separately and expose only the operations the inspector needs.
 */
async function initialize(): Promise<OpenCV> {
  const { default: cv } = await import("@techstark/opencv-js");
  if (!cv.Mat) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("OpenCV.js initialization timed out.")), 30000);
      const finish = (): void => {
        clearTimeout(timer);
        resolve();
      };
      Object.assign(cv, {
        onRuntimeInitialized: finish,
        onAbort(reason: unknown): void {
          clearTimeout(timer);
          reject(new Error(`OpenCV.js initialization aborted. ${String(reason)}`));
        },
      });
    });
  }
  for (const key of operations)
    if (typeof cv[key] !== "function") throw new Error(`OpenCV.js lacks ${key}().`);
  for (const key of constants)
    if (!Number.isInteger(cv[key])) throw new Error(`OpenCV.js lacks ${key}.`);
  return Object.fromEntries(
    [...operations, ...constants].map((key) => [key, cv[key]]),
  ) as OpenCV;
}
