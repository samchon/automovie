import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWardrobe,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { wardrobeFoot } from "../footwear/wardrobeFoot";
import { METADATA } from "./wardrobe/METADATA";
import { jacket } from "./wardrobe/jacket";
import { opposite } from "./wardrobe/opposite";
import { thread } from "./wardrobe/thread";
import { wardrobeZip } from "./wardrobeZip";

/**
 * Put coarse stage wearables onto or take them off a real performer.
 *
 * A previously held open-front jacket is carried into position while the other
 * hand passes into its named sleeve. It transfers from the grasping hand to the
 * chest. The remaining sleeve can be threaded, and either sleeve can be
 * cleared, with the pose on that same jacket. The zip moves with the hand on
 * its actual slider. Its travel is retained by the native prop drive. The
 * seated footwear modes reuse a chair and an opposite foot plant while
 * transferring the shell onto or out of the raised foot.
 *
 * Clegg et al. describe independent alignment and sleeve passage phases in
 * Animating Human Dressing (2015),
 * https://sites.cc.gatech.edu/gvu/people/faculty/greg.turk/paper_pages/2015_animating_human_dressing/index.html.
 * The jacket here uses explicit short openings and imposes staged rigid poses.
 */
export function wardrobe(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWardrobe>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const params: IAutoMovieMotionHumanWardrobe = context.params;
  const side: AutoMovieHumanSide =
    params.kind === "jacketOn" ? (params.hand ?? "right") : params.side;
  let planned: IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null>;
  switch (params.kind) {
    case "jacketOn":
      planned = jacket(context, side);
      break;
    case "sleeveIn":
    case "sleeveOut":
      planned = thread(
        context,
        side,
        params.kind === "sleeveOut",
        params.held === true,
      );
      break;
    case "closeZip":
    case "openZip": {
      const zipped = wardrobeZip(context, side, params.kind === "openZip");
      if (!zipped.success) return zipped;
      const value = AutoMovieMotionHumanAuthoring.prepare(context, {
        ...zipped.value,
        ...METADATA,
      });
      return { ...zipped, value };
    }
    case "footwearOn":
    case "footwearOff": {
      const hand: AutoMovieHumanSide = params.hand ?? opposite(side);
      planned = wardrobeFoot(context, side, hand, params.kind === "footwearOff");
      break;
    }
  }
  if (!planned.success) return planned;
  const plan = planned.value;
  const motion = planHumanAction(plan, context);
  const value = AutoMovieMotionHumanAuthoring.prepare(context, {
    ...METADATA,
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "wardrobe", length: motion.end, fixed: true, event: false },
      ],
    }),
    base: prepareHumanPlan(motion),
    parts: [],
    ...(plan.contact === undefined ? {} : { decisive: plan.contact }),
  });
  return { ...planned, value };
}
