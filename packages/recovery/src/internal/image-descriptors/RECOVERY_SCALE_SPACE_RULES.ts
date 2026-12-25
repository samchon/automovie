/**
 * The constants of the scale-invariant feature transform.
 *
 * They are the published ones: Lowe gives the scale sampling, the orientation
 * and the descriptor with the experiments behind them, and OpenCV states the
 * contrast, the number of moves and the window sizes as numbers.
 *
 * @reference [OpenCV](https://github.com/opencv/opencv): the figures of its SIFT
 * @see https://doi.org/10.1023/B:VISI.0000029664.99615.94
 * @see https://github.com/opencv/opencv/blob/0d7b24b1762e8aab85fc750e668dede0e7625003/modules/features/src/sift.simd.hpp
 */
export const RECOVERY_SCALE_SPACE_RULES = {
  /** Name of the method, which its features carry. */
  id: "sift",
  /** Blur that a camera picture is assumed to have, in its pixels. */
  pictureSigma: 0.5,
  /** Blur of the first layer of an octave, in samples of that octave. */
  firstSigma: 1.6,
  /** Scales measured in one octave. */
  intervals: 3,
  /** Least change of grey between two neighbouring scales. */
  contrast: 0.04 / 3,
  /** Largest ratio of the two principal curvatures. */
  edgeRatio: 10,
  /**
   * Offset from its sample, in samples, at which an extremum moves to a
   * neighbouring one. At exactly half, two samples can each point to the other
   * and a blob between them would be lost; VLFeat leaves this margin.
   *
   * @reference [VLFeat](https://github.com/vlfeat/vlfeat): the margin of an extremum's
   * shift
   * @see https://github.com/vlfeat/vlfeat/blob/1b9075fc42fe54b42f0e937f8b9a230d8e2c7701/vl/sift.c
   */
  offset: 0.6,
  /** Moves of an extremum to a neighbouring sample. */
  moves: 5,
  /** Directions of the orientation histogram. */
  orientationBins: 36,
  /** Blur of the orientation window, in blurs of the feature. */
  orientationSigma: 1.5,
  /** Radius of the orientation window, in blurs of that window. */
  orientationReach: 3,
  /** Least height of a further orientation, relative to the highest. */
  orientationPeak: 0.8,
  /** Cells along one side of the descriptor. */
  cells: 4,
  /** Directions in one cell. */
  directions: 8,
  /** Side of a cell, in blurs of the feature. */
  cellSigmas: 3,
  /** Largest component of a normalized descriptor before it is normalized again. */
  largestComponent: 0.2,
} as const;
