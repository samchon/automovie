import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { held } from "../reach-placement/prepare-human-reach-trajectory-arm/held";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";

/** Read the material impact frame on the fitted posture carried underneath. */
export function prepareCustodyImpactFrame(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanCustody.StrikeEffector,
  time: number,
  hand?: AutoMovieHumanSide,
): IAutoMovieRigidTransform {
  const before = prepareHumanBeneath(context);
  const side: "Left" | "Right" =
    "side" in effector && effector.side === "right" ? "Right" : "Left";
  return prepareHumanFrame(context, target())(before).at(time);

  function target(): IAutoMovieMotionFrameTarget {
    switch (effector.type) {
      case "segment":
        return effector;
      case "hand":
        return { type: "site", site: `${effector.surface ?? "palm"}${side}` };
      case "foot":
        return { type: "site", site: `${effector.point ?? "sole"}${side}` };
      case "elbow":
      case "forearm":
      case "knee":
      case "shin":
        return { type: "site", site: `${effector.type}${side}` };
      case "pelvis":
        return { type: "site", site: effector.point === "leftHip"
          ? "hipLeft" : effector.point === "rightHip" ? "hipRight" : "seat" };
      case "head":
        return { type: "site", site: effector.point === "back"
          ? "headBack" : (effector.point ?? "forehead") };
      case "back":
        return { type: "site", site: "upperBack" };
      case "chest":
        return { type: "site", site: "sternum" };
      case "held": {
        const lead: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
          prop: effector.prop,
          ...(hand === undefined ? {} : { side: hand }),
          axis: "effector.prop",
        });
        return {
          type: "offset",
          of: { type: "link", link: `${lead}Hand` },
          transform: held(context, lead, effector),
        };
      }
      case "worn":
        return { type: "worn", prop: effector.prop, site: effector.site };
    }
  }
}
