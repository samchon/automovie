import type { IRecoverySettingRule } from "./IRecoverySettingRule";

/** A cap on what is held or visited. One without a meaning caps nothing that a 32-bit index can address. */
const COUNT = { least: 1, assumed: 0x7fffffff } as const;

/** A cap that may be absent, and then caps nothing. */
const OPTIONAL_COUNT = { least: 1, assumed: null } as const;

/** A share above 0 and below 1. */
const SHARE = { above: 0, below: 1 } as const;

/** A share above 0, up to the whole. */
const PART = { above: 0, most: 1 } as const;

/** Below this ratio of singular values, a solve in binary64 keeps fewer than half of its digits. */
const CONDITION: number = 1e-8;

/**
 * What a setting without a meaning is taken as, by its name. An operation in which
 * the same name means something else states its own rule beside these.
 *
 * Caps on populations are lifted, since the input itself bounds them. Caps on
 * repeated work take a common number of repetitions. Tolerances are a millimetre, or
 * a pixel, and the thresholds of a camera are those that OpenCV takes by default
 * where it has one: a confidence of 0.99, 2000 trials and 3 pixels.
 *
 * @reference [OpenCV](https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html): findHomography, findFundamentalMat
 */
export const RECOVERY_SETTINGS = {
  // Lengths and angles.
  toleranceMm: { above: 0, assumed: 1 },
  chordToleranceMm: { above: 0, assumed: 1 },
  stepMm: { above: 0, assumed: 10 },
  /** In metres. */
  tolerance: { above: 0, assumed: 0.001 },
  cornerDegrees: { above: 0, below: 180, assumed: 45 },
  physicalGradientLengthMm: { least: 0, assumed: null },

  // Pixels.
  maximumResidualPx: { above: 0, assumed: 1 },
  maximumSampsonErrorPx: { above: 0, assumed: 3 },
  maximumMedianErrorPx: { above: 0, assumed: 3 },
  maximumP90ErrorPx: { above: 0, assumed: 3 },
  maximumHomographyTransferPx: { above: 0, assumed: 3 },
  maximumReprojectionErrorPx: { above: 0, assumed: 3 },
  supportPx: { above: 0, assumed: 3 },
  refinementLossScalePx: { above: 0, assumed: 1 },
  lossScalePx: { above: 0, assumed: 1 },
  lossPx: { above: 0, assumed: 1 },
  tolerancePx: { above: 0, assumed: 1 },
  /** Far below what a pixel can show. */
  gradientPx: { above: 0, assumed: 1e-6 },

  // Conditions of a solve.
  minimumSplineRatio: { ...SHARE, assumed: CONDITION },
  minimumDirectionRatio: { ...SHARE, assumed: 0.01 },
  minimumDirectionSine: { ...SHARE, assumed: 0.01 },
  minimumDesignSingularRatio: { ...SHARE, assumed: CONDITION },
  minimumDesignRatio: { ...SHARE, assumed: CONDITION },
  minimumRatio: { ...SHARE, assumed: CONDITION },
  minimumRankRatio: { ...SHARE, assumed: CONDITION },
  maximumNullRatio: { least: 0, below: 1, assumed: 0.5 },
  maximumDltNullRatio: { least: 0, below: 1, assumed: 0.5 },
  gradientTolerance: { above: 0, assumed: null },

  // Evidence of a camera.
  samplingConfidence: { ...SHARE, assumed: 0.99 },
  suppressionRobustness: { ...SHARE, assumed: 0.9 },
  descriptorDistanceRatio: { ...SHARE, assumed: 0.8 },
  minimumFeatureContrast: { above: 0, assumed: null },
  maximumFeatureEdgeRatio: { least: 1, assumed: null },
  minimumInliers: { least: 6, assumed: 6 },
  minimumResectionInliers: { least: 4, assumed: 4 },
  minimumInlierFraction: { ...PART, assumed: 0.5 },
  minimumResectionInlierFraction: { ...PART, assumed: 0.5 },
  minimumPositiveDepthFraction: { ...PART, assumed: 0.5 },
  maximumHomographyOverlapFraction: { ...PART, assumed: 0.9 },
  minimumSupport: { ...PART, assumed: 0.5 },
  /** One degree. */
  minimumParallaxRadians: { above: 0, assumed: Math.PI / 180 },
  minimumPointParallaxRadians: { above: 0, below: Math.PI / 2, assumed: Math.PI / 180 },
  samplingSeed: { whole: true, least: 0, most: 0xffffffff, assumed: 0 },
  seed: { whole: true, least: 0, most: 0xffffffff, assumed: 0 },

  // Subdivision of a curve. Binary64 holds 52 halvings of an interval.
  maximumArcs: { whole: true, least: 1, assumed: 1024 },
  maximumPieces: { whole: true, least: 1, assumed: 1024 },
  maximumDepth: { whole: true, least: 1, most: 52, assumed: 20 },
  maximumQueries: { whole: true, least: 1, assumed: 1_000_000 },

  // Repeated work.
  maxIterations: { least: 1, assumed: 128 },
  maxRefinementIterations: { least: 1, assumed: 128 },
  maxLocalRefinements: { least: 1, assumed: 8 },
  maxSingularSweeps: { least: 1, assumed: 64 },
  maxSweeps: { least: 1, assumed: 64 },
  maxFaceSolves: { least: 1, assumed: 1024 },
  maxRansacTrials: { least: 1, assumed: 2000 },
  maxResectionTrials: { least: 1, assumed: 2000 },
  minimumRansacTrials: { least: 1, assumed: 1 },
  minimumResectionTrials: { least: 1, assumed: 1 },
  maxRefinements: { least: 0, assumed: null },
  maxRefinementsPerChart: { least: 0, assumed: null },

  // Populations.
  /** The spans of a spline fit, which are set and not capped. */
  spans: { whole: true, least: 1, assumed: 1 },
  /** One triangle of a chart gives 49 rows. */
  maxObservationRows: { least: 49, assumed: null },
  maxObservationRowsPerChart: { least: 49, assumed: null },
  maxSpans: COUNT,
  maxSections: { least: 2, assumed: COUNT.assumed },
  maxPatches: COUNT,
  maxPatchesPerChart: COUNT,
  maxTotalPatches: COUNT,
  maxCharts: COUNT,
  maxIntervals: COUNT,
  maxNativeOwners: COUNT,
  maxControls: COUNT,
  maxLeaves: COUNT,
  maxCells: COUNT,
  maxVertices: { least: 3, assumed: COUNT.assumed },
  maxPlanes: { least: 3, assumed: COUNT.assumed },
  maxEvents: { least: 0, assumed: COUNT.assumed },
  maxViews: COUNT,
  maxPixels: COUNT,
  maxRows: COUNT,
  maxCandidates: COUNT,
  maxFeatures: COUNT,
  maxDescriptorPairs: COUNT,
  maxTracks: COUNT,
  maxObservations: COUNT,
  maxEntries: COUNT,
  maxLinearEntries: OPTIONAL_COUNT,
  maxResidentLinearEntries: OPTIONAL_COUNT,
  maxCameraAttempts: OPTIONAL_COUNT,
  maxTotalResectionTrials: OPTIONAL_COUNT,
  maxTriangulations: OPTIONAL_COUNT,
  maxJointFits: OPTIONAL_COUNT,
  maxSeedPairs: OPTIONAL_COUNT,
} as const satisfies Readonly<Record<string, IRecoverySettingRule>>;
