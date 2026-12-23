import type { IAutoMovieRecoveryCameraMapInput } from "@automovie/interface";

/** Build three calibrated blank input views with fixed numerical fit policies. */
export function createRecoveryMapInput(
  width: number = 640,
  height: number = 480,
): IAutoMovieRecoveryCameraMapInput {
  return {
    schema: "automovie-recovery-camera-map-input-v1",
    objectId: "independent-analytic-triad",
    rigidity: "asserted-fixed-scene",
    cohort: "analytic",
    views: [0, 1, 2].map(
      (at: number): IAutoMovieRecoveryCameraMapInput["views"][number] => ({
        id: `view-${at}`,
        sourceSha256: String(at).repeat(64),
        pixelProvenance:
          "Analytic integer-centre pinhole charts; zero RGB only for admission, artificial features only for numerical seam tests",
        width,
        height,
        rgb8: new Uint8Array(width * height * 3),
        camera: {
          type: "pinhole",
          calibration: "supplied-intrinsics",
          distortion: "caller-corrected",
          focalPx: [700 + 30 * at, 760 - 20 * at],
          skewPx: 7 - 9 * at,
          principalPointPx: [310 + 5 * at, 235 - 3 * at],
          uncertaintyPx: null,
        },
      }),
    ),
    seedPolicy: {
      suppressionRobustness: 0.9,
      descriptorDistanceRatio: 0.7,
      maximumSampsonErrorPx: 2,
      samplingConfidence: 0.999,
      samplingSeed: 17,
      minimumInliers: 16,
      minimumInlierFraction: 0.35,
      maximumMedianErrorPx: 1.5,
      maximumP90ErrorPx: 3,
      minimumPositiveDepthFraction: 0.9,
      minimumParallaxRadians: Math.PI / 180,
      maximumHomographyOverlapFraction: 0.9,
      maximumHomographyTransferPx: 2,
      minimumDesignSingularRatio: 1e-8,
      refinementLossScalePx: 1,
    },
    seedBudget: {
      maxPixels: 640 * 480 * 2,
      maxCandidates: 5000,
      maxFeatures: 64,
      maxDescriptorPairs: 4096,
      maxRansacTrials: 256,
      minimumRansacTrials: 32,
      maxLocalRefinements: 4,
      maxRefinementIterations: 100,
      maxSingularSweeps: 64,
    },
    policy: {
      maximumReprojectionErrorPx: 2,
      minimumPointParallaxRadians: Math.PI / 180,
      minimumResectionInliers: 16,
      minimumResectionInlierFraction: 0.35,
      samplingConfidence: 0.999,
      samplingSeed: 19,
      minimumDesignSingularRatio: 1e-8,
      maximumDltNullRatio: 0.5,
      lossScalePx: 1,
    },
    budget: {
      maxPixels: 640 * 480 * 3,
      maxDescriptorPairs: 24576,
      maxTracks: 192,
      maxObservations: 192,
      maxResectionTrials: 512,
      minimumResectionTrials: 32,
      maxLocalRefinements: 8,
      maxRefinementIterations: 100,
      maxSingularSweeps: 64,
    },
  };
}
