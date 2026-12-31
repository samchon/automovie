import type { ISkinPose } from "./ISkinPose";

/**
 * Forget the pose's cache entirely, as a copied mesh must: the skin, the rest
 * and pose keys, the morphs and the skeleton. The joint table is checked
 * again at the next query.
 */
export function resetSkinPose(pose: ISkinPose): void {
  pose.skin = null;
  pose.restPosition = null;
  pose.posePosition = null;
  pose.rounded = false;
  pose.poseMorphs = [];
  pose.poseSparseMorphLayout = null;
  pose.poseSparseMorphVersion = -1;
  pose.poseSparseMorphWeights = [];
  pose.paletteSkeleton = null;
  pose.palettePending = true;
  pose.enclosure = undefined;
  pose.envelopeMorphMargin = 0;
  pose.sparseMorphRadii = null;
  pose.stockMorphRadii.clear();
}
