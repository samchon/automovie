import type { IAutoMovieRecoveryImageInput } from "@automovie/interface";

/**
 * Rasterize analytic opaque sections independently of recovery and atlas code.
 * Cubic half-axes and translating centres have closed-form support under the
 * supplied orthographic chart; an optional independent interval formula
 * supplies other analytic sections. Box support is a distinct ellipse-family
 * negative.
 */
export function recoveryImageFixture(
  input: RecoveryImageFixtureInput = {},
): IAutoMovieRecoveryImageInput {
  const pitch: number = input.pitchMm ?? 0.25;
  const width: number = 256,
    height: number = 480;
  const pixelX: Float64Array = Float64Array.from(
    { length: width },
    (_: unknown, column: number): number => (column + 0.5 - 128) * pitch,
  );
  const foreground: Uint8Array = new Uint8Array(3 * width);
  for (let column: number = 0; column < width; column++) {
    foreground[3 * column] = 30;
    foreground[3 * column + 1] = 80;
    foreground[3 * column + 2] = 130;
  }
  return {
    objectId: "analytic-section-family",
    frame: "analytic-millimetres",
    rigidity: "asserted-fixed",
    cohort: "analytic",
    background: { rgb: [240, 240, 240], threshold: 20 },
    budget: { maxPixels: 2_000_000, maxViews: 8, maxRows: 4000 },
    views: (input.angles ?? [0, 45, 90]).map(
      (
        degrees: number,
        index: number,
      ): IAutoMovieRecoveryImageInput["views"][number] => {
        const angle: number = (degrees * Math.PI) / 180;
        const c: number = Math.cos(angle),
          s: number = Math.sin(angle);
        const pixels: Uint8Array = new Uint8Array(3 * width * height).fill(240);
        for (let row: number = 0; row < height; row++) {
          const y: number = (440 - row - 0.5) * pitch;
          const t: number = y / 100;
          if (t < 0 || t > 1) continue;
          const interval: [number, number] | undefined = input.support?.(
            t,
            angle,
          );
          let centre: number = 0,
            support: number = 0;
          if (interval === undefined) {
            const profile: [number, number, number, number] = input.profile?.(
              t,
            ) ?? [
              18 + 8 * t - 12 * t * t + 5 * t * t * t,
              10 + 7 * t + 4 * t * t - 3 * t * t * t,
              2 - 4 * t + 2 * t * t,
              -1 + 3 * t - 2 * t * t,
            ];
            centre = c * profile[2] + s * profile[3];
            support =
              input.kind === "box"
                ? Math.abs(c) * profile[0] + Math.abs(s) * profile[1]
                : Math.hypot(c * profile[0], s * profile[1]);
          }
          let first: number = 0,
            end: number = width;
          if (interval !== undefined && pitch > 0) {
            let lower: number = 0,
              upper: number = width;
            while (lower < upper) {
              const middle: number = Math.floor((lower + upper) / 2);
              if (pixelX[middle] >= interval[0]) upper = middle;
              else lower = middle + 1;
            }
            first = lower;
            lower = 0;
            upper = width;
            while (lower < upper) {
              const middle: number = Math.floor((lower + upper) / 2);
              if (pixelX[middle] <= interval[1]) lower = middle + 1;
              else upper = middle;
            }
            end = lower;
            if (first < end)
              pixels.set(
                foreground.subarray(0, 3 * (end - first)),
                3 * (row * width + first),
              );
            continue;
          }
          for (let column: number = first; column < end; column++)
            if (
              interval
                ? pixelX[column] >= interval[0] && pixelX[column] <= interval[1]
                : Math.abs(pixelX[column] - centre) <= support
            ) {
              const at: number = 3 * (row * width + column);
              pixels[at] = 30;
              pixels[at + 1] = 80;
              pixels[at + 2] = 130;
            }
        }
        return {
          id: `view.${index}`,
          sourceSha256: "a".repeat(64),
          pixelProvenance: "analytic-pixel-centre-raster-v1",
          width,
          height,
          rgb8: pixels,
          camera: {
            type: "horizontal-orthographic",
            calibration: "supplied",
            azimuthRadians: angle,
            pixelPitchMm: pitch,
            principalPointPx: [128, 440],
          },
        };
      },
    ),
  };
}

/** Analytic section parameters supplied independently of the recovery fitter. */
interface RecoveryImageFixtureInput {
  kind?: "ellipse" | "box";
  angles?: number[];
  pitchMm?: number;
  profile?: (t: number) => [number, number, number, number];
  support?: (t: number, azimuth: number) => [number, number];
}
