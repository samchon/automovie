/**
 * The depth ratio within which two depths at one pixel are taken for the same
 * surface: a point is hidden when a drawn depth is below its own times this.
 *
 * Kubric's point-track occlusion uses the same factor
 * (`estimate_occlusion_by_depth_and_segment` in
 * `challenges/point_tracking/dataset.py`, Apache-2.0, commit
 * 63243f347584f034020a022cbb6258b201940ed4).
 *
 * @reference [Kubric](https://github.com/google-research/kubric): the depth ratio of
 * its occlusion
 */
export const FLOW_DEPTH_RATIO: number = 0.99;
