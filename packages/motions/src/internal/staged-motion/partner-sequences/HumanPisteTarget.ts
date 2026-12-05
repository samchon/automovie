import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanStagePisteKind } from "./HumanStagePiste";

/**
 * Refuse a bout's target outside the weapon's valid target: the foil's trunk,
 * every region for the epee and every region above the waist for the sabre (FIE
 * Technical Rules), and for kendo a struck region of the opponent's worn armour
 * (FIK, The Regulations of Kendo Shiai and Shinpan, Articles 12 and 14).
 * The authored target is checked against the weapon's list once, where it
 * enters.
 * Parameter kind: The weapon.
 * Parameter axis: The take's input the target came from, named in the refusal.
 * Parameter target: The target.
 * When the target lies outside the weapon's valid
 * target.
 */
export function HumanPisteTarget(
  kind: IHumanStagePisteKind,
  axis: string,
  target: IAutoMovieMotionTarget,
): void {
  const admitted: boolean =
    kind === "kendo"
      ? target.kind === "prop" && struck(target.point)
      : target.kind === "person" &&
        (kind === "epee" ||
          (kind === "foil"
            ? trunk(target.region)
            : !belowWaist(target.region)));
  if (!admitted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "rule",
      axis,
      value: target,
      reason:
        kind === "kendo"
          ? "a kendo strike scores only on a struck region of the opponent's armour"
          : `the target lies outside the ${kind}'s valid target`,
      fix:
        kind === "kendo"
          ? "aim at the men, a kote, either side of the do or the tsuki of the worn armour"
          : kind === "foil"
            ? "aim at a region of the opponent's trunk"
            : "aim at a region of the opponent above the waist",
    });
}

const TRUNK_REGIONS = new Set<AutoMovieHumanoidRegion>([
  "sternum",
  "chestLeft",
  "chestRight",
  "solarPlexus",
  "abdomen",
  "liver",
  "spleen",
  "ribsLeft",
  "ribsRight",
  "upperBack",
  "lowerBack",
  "kidneyLeft",
  "kidneyRight",
  "groin",
]);

/**
 * The foil's valid target: the trunk, without the head, the arms or the legs.
 */
function trunk(region: AutoMovieHumanoidRegion): boolean {
  return TRUNK_REGIONS.has(region);
}

const BELOW_WAIST_REGIONS = new Set<AutoMovieHumanoidRegion>([
  "groin",
  "seat",
  "pocketFrontLeft",
  "pocketFrontRight",
  "hipLeft",
  "hipRight",
  "thighFrontLeft",
  "thighFrontRight",
  "thighOuterLeft",
  "thighOuterRight",
  "thighInnerLeft",
  "thighInnerRight",
  "kneeLeft",
  "kneeRight",
  "shinLeft",
  "shinRight",
  "calfLeft",
  "calfRight",
  "footTopLeft",
  "footTopRight",
  "soleLeft",
  "soleRight",
  "heelLeft",
  "heelRight",
]);

/**
 * The regions below the sabre's valid target, the hips' bend and down.
 */
function belowWaist(region: AutoMovieHumanoidRegion): boolean {
  return BELOW_WAIST_REGIONS.has(region);
}

/**
 * The struck regions of kendo armour, as the worn armour names its points.
 */
function struck(point: string): boolean {
  switch (point) {
    case "men":
    case "kote":
    case "migiDo":
    case "hidariDo":
    case "tsuki":
      return true;
    default:
      return false;
  }
}
