import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustodyWear,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanWardrobe } from "../../dressing/AutoMovieMotionHumanWardrobe";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { readWardrobeHoldingHand } from "./readWardrobeHoldingHand";
import { wardrobeCollar } from "./wardrobeCollar";

/** Bind the jacket socket to the same collar frame the sleeve command reads. */
export function prepareWardrobeJacketSeat(
  context: IAutoMovieMotionHumanActionContext,
  { prop, hand = "right" }: AutoMovieMotionHumanWardrobe.IJacketOn,
): IAutoMovieResult<AutoMovieMotionHumanWardrobe.IPreparedJacketSeat, IAutoMovieMotionError, null> {
  const jacket: IAutoMovieMotionHumanProp = context.prop(prop).prop;
  if (jacket.soft !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "prop",
      value: prop,
      reason: "jacket seating needs rigid staged sleeve apertures",
      fix: "use a correctly sized rigid stage jacket",
    }, context.offset);
  const missing: IAutoMovieMotionError[] = [];
  for (const site of ["wear", "leftSleeveOpening", "rightSleeveOpening"]) {
    const kind = site === "wear" ? "socket" : "aperture";
    if (!jacket.affordances?.some((point) => point.id === site && point.kind === kind))
      missing.push(toHumanMotionError({
        kind: "affordance",
        axis: "opening",
        value: site,
        reason: "the wearable does not declare a compatible contact",
        fix: `give the rigid jacket the ${site} ${kind}`,
      }, context.offset));
  }
  if (missing.length !== 0) return { success: false, value: null, errors: missing };
  const held = readWardrobeHoldingHand(context, { prop, side: hand, axis: "prop" });
  if (!held.success) return held;
  const side: AutoMovieHumanSide = held.value;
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
  return { success: true, value: {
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
  } };
}
