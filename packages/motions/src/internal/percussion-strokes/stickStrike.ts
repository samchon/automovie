import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHeldPercussionStroke } from "./IHeldPercussionStroke";
import { createPercussionStrokeHeight } from "./createPercussionStrokeHeight";
import { prepareStruckSurface } from "./prepareStruckSurface";

/**
 * Time a raised stroke, impact and rebound against a fixed upward surface.
 *
 * Vic Firth's Drumset Lessons 1-2 supplies the full stroke. Bril et al. (2010)
 * supplies the direction of the skill-dependent amplitude scatter.
 */
export function stickStrike(
  context: IAutoMovieMotionHumanActionContext,
  props: IHeldPercussionStroke,
): IAutoMovieMotionHumanPrepared {
  const { hand, stick, struck } = props;
  if (stick.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stick",
      value: stick,
      reason: "the stroke requires a drumstick subject",
      fix: "name the held drumstick",
    });
  if (struck.subject.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: struck.axis,
      value: struck.subject,
      reason: `the stroke requires a ${struck.axis} subject`,
      fix: `name the fixed ${struck.axis}`,
    });
  if (
    prepareStruckSurface(context.prop(struck.subject), struck.site)(
      context.offset,
    ) === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: struck.axis,
      value: struck.subject,
      reason: `the stroke requires a fixed, still, upward-facing ${struck.site} surface`,
      fix: `stage an upright ${struck.axis} as a fixed prop`,
    });
  const face: IAutoMovieMotionHumanEffector = {
    type: "held",
    prop: stick,
    site: "face",
  };
  const surface: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: struck.subject,
    site: struck.site,
  };
  // Bind the raised point in the admitted upright frame for the travel
  // measure, the throw and the rebound.
  const height: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: HEIGHT });
  const raised: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: AutoMovieMotionHumanFrame.prepareAt(context, {
      target: {
        type: "offset",
        of: surface,
        transform: {
          position: { x: 0, y: height.value, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    })(0),
  };
  const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: hand === "left" ? "leftArm" : "rightArm",
    side: hand,
    target: raised,
    effector: face,
  })(0).travel;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "raise",
          length: { type: "transport", reach: travel },
          event: false,
        },
        // The throw down and the rebound, each a free-space move of the
        // stroke's height.
        {
          name: "ready",
          length: { type: "transport", reach: height.value },
        },
        {
          name: "contact1",
          length: { type: "transport", reach: height.value },
        },
        { name: "recover", length: { type: "transport", reach: travel } },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: hand,
        stages: [
          {
            type: "goal",
            goal: { effector: face, target: raised },
            start: "ready",
          },
          {
            type: "goal",
            goal: { effector: face, target: surface },
            start: "contact1",
          },
          {
            type: "goal",
            goal: { effector: face, target: raised },
            start: "recover",
          },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: stick,
        sides: [hand],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanCustody.tool(context, {
        prop: stick,
        side: hand,
        tip: "face",
        from: "grip",
      }),
      prepareHumanPart({ variations: [height.use] }),
    ],
    decisive: "contact1",
  });
}

const HEIGHT: ReturnType<typeof createPercussionStrokeHeight> =
  createPercussionStrokeHeight();
