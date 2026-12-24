import type {
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import { createRecoveryMapInput } from "./createRecoveryMapInput";
import { createRecoveryMapPoses } from "./createRecoveryMapPoses";

/**
 * Independently prescribed nonplanar coordinates, scalar pinhole projections
 * and artificial uniquely separated feature identities for numerical seams, not
 * detector or photographic truth. A `depth` puts the points on a surface
 * instead.
 */
export function createRecoveryMapNumericalFixture(depth?: (x: number, y: number) => number): {
  input: IAutoMovieRecoveryCameraMapInput;
  points: [number, number, number][];
  poses: IAutoMovieRecoveryMapPose[];
  pixels: [number, number][][];
  features: IAutoMovieRecoveryImageFeaturesExtraction.IResult[];
} {
  const input: IAutoMovieRecoveryCameraMapInput = createRecoveryMapInput();
  const poses: IAutoMovieRecoveryMapPose[] = createRecoveryMapPoses();
  const points: [number, number, number][] = Array.from(
    { length: 40 },
    (_: unknown, at: number): [number, number, number] => {
      const x: number = (((at * 7) % 23) - 11) / 10,
        y: number = (((at * 11) % 29) - 14) / 13;
      return [x, y, depth?.(x, y) ?? 8.5 + ((at * 13) % 31) / 9];
    },
  );
  const pixels: [number, number][][] = input.views.map(
    (view: (typeof input.views)[number], index: number): [number, number][] =>
      points.map((point: [number, number, number]): [number, number] => {
        const pose: IAutoMovieRecoveryMapPose = poses[index]!;
        const x: number =
          pose.rotation[0]! * point[0] +
          pose.rotation[1]! * point[1] +
          pose.rotation[2]! * point[2] +
          pose.translation[0];
        const y: number =
          pose.rotation[3]! * point[0] +
          pose.rotation[4]! * point[1] +
          pose.rotation[5]! * point[2] +
          pose.translation[1];
        const z: number =
          pose.rotation[6]! * point[0] +
          pose.rotation[7]! * point[1] +
          pose.rotation[8]! * point[2] +
          pose.translation[2];
        return [
          (view.camera.focalPx[0] * x + view.camera.skewPx * y) / z +
            view.camera.principalPointPx[0],
          (view.camera.focalPx[1] * y) / z + view.camera.principalPointPx[1],
        ];
      }),
  );
  const features: IAutoMovieRecoveryImageFeaturesExtraction.IResult[] =
    pixels.map(
      (
        image: [number, number][],
      ): IAutoMovieRecoveryImageFeaturesExtraction.IResult => ({
        extractor: "analytic-identities",
        rawResponses: 40,
        validCandidates: 40,
        selectedBeforeDescriptor: 40,
        zeroDescriptors: 0,
        points: image.map(
          (
            point: [number, number],
            at: number,
          ): IAutoMovieRecoveryImageFeaturesExtraction.IResult["points"][number] => {
            const descriptor: Float64Array = new Float64Array(128);
            descriptor[at] = 1;
            return {
              point: [...point],
              descriptor,
              scale: 1,
              orientationRadians: 0,
              response: 1,
            };
          },
        ),
      }),
    );
  return { input, points, poses, pixels, features };
}
