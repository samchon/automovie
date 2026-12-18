/**
 * The two toe keypoints Wan2.2-Animate adds to BODY_18, in its order, from
 * `split_pose2d_kps_to_aa` and `draw_aapose` in
 * `wan/modules/animate/preprocess/human_visualization.py` (Apache-2.0, commit
 * 1ea34ff48f87168174e12956e200b1d908b1c5ff).
 *
 * Each keypoint is the mean of two COCO-WholeBody toe points and joins a
 * BODY_18 ankle. Its limb is `[14, 19]` or `[11, 20]` in the file's one-based
 * numbering, the 18th and 19th limbs, which `zip` pairs with the 18th and
 * 19th palette colours; its circle takes the 19th and 20th, as RGB in 0-1.
 */
export const POSE_WHOLEBODY_TOES: readonly {
  /** The two COCO-WholeBody indices averaged: big toe, then small toe. */
  readonly toes: readonly [number, number];
  /** The BODY_18 ankle joint the limb starts at. */
  readonly ankle: number;
  /** The limb's fill colour. */
  readonly limb: readonly [number, number, number];
  /** The keypoint circle's colour. */
  readonly keypoint: readonly [number, number, number];
}[] = [
  {
    toes: [17, 18],
    ankle: 13,
    limb: [1, 0, 85 / 255],
    keypoint: [200 / 255, 200 / 255, 0],
  },
  {
    toes: [20, 21],
    ankle: 10,
    limb: [200 / 255, 200 / 255, 0],
    keypoint: [100 / 255, 100 / 255, 0],
  },
];
