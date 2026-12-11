import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustodyWear,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { createWardrobeRefusal } from "../apparel/hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../apparel/hands/readWardrobeAffordance";
import { wardrobeCollar } from "./wardrobeCollar";

/** Bind the jacket socket to the same collar frame the sleeve command reads. */
export function prepareWardrobeJacketSeat(
  context: IAutoMovieMotionHumanActionContext,
  { prop, hand = "right" }: AutoMovieMotionHumanWardrobe.IJacketOn,
): AutoMovieMotionHumanWardrobe.IPreparedJacketSeat {
  const jacket: IAutoMovieMotionHumanProp = context.prop(prop).prop;
  if (jacket.soft !== undefined)
    throw createWardrobeRefusal(
      "prop", prop, "jacket seating needs rigid staged sleeve apertures",
    );
  readWardrobeAffordance(jacket, "wear", "socket");
  readWardrobeAffordance(jacket, "leftSleeveOpening", "aperture");
  readWardrobeAffordance(jacket, "rightSleeveOpening", "aperture");
  const side: AutoMovieHumanSide = hand;
  const chest: IAutoMovieMotionFrameTargetLink = { type: "link", link: "chest" };
  const collar: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: wardrobeCollar(context),
  };
  const target: IAutoMovieMotionHumanCustodyWear = {
    type: "wear",
    on: chest,
    offset: AutoMovieMotionHumanFrame.prepareRelative(context, {
      target: collar,
      in: chest,
    })(0),
  };
  const reach: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: `${side}Arm`,
    side,
    target: collar,
    effector: { type: "held", prop, site: "wear" },
  })(0).travel;
  return {
    reach,
    place<Instant extends string>(
      phases: IAutoMovieMotionHumanPhases<Instant>,
      start: Instant,
      worn: Instant,
      end: Instant,
    ): IAutoMovieMotionHumanPreparedPart {
      return AutoMovieMotionHumanCustody.place(context, {
        phases,
        prop,
        side,
        target,
        via: "wear",
        setback: 0,
        recourse: [],
        start,
        time: worn,
        end,
      });
    },
  };
}
