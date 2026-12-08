import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWardrobe,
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
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanWardrobe = context.params;
  const side: AutoMovieHumanSide =
    params.kind === "jacketOn" ? (params.hand ?? "right") : params.side;
  let plan: IAutoMovieMotionHumanActionPlan;
  switch (params.kind) {
    case "jacketOn":
      plan = jacket(context, side);
      break;
    case "sleeveIn":
    case "sleeveOut":
      plan = thread(
        context,
        side,
        params.kind === "sleeveOut",
        params.held === true,
      );
      break;
    case "closeZip":
    case "openZip":
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        ...wardrobeZip(context, side, params.kind === "openZip"),
        ...METADATA,
      });
    case "footwearOn":
    case "footwearOff": {
      const hand: AutoMovieHumanSide = params.hand ?? opposite(side);
      plan = wardrobeFoot(context, side, hand, params.kind === "footwearOff");
      break;
    }
  }
  const motion = planHumanAction(plan, context);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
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
}
