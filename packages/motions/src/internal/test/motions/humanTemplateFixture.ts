import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionTargetPoint,
} from "@automovie/interface";

import { humanFixtureBody } from "./humanFixtureBody";
import { motionActionContext } from "./motionActionContext";
import { syntheticHumanPlan } from "./synthetic/syntheticHumanPlan";

/** A point in front of the standing performer at waist-to-chest height. */
export const TEMPLATE_TARGET: IAutoMovieMotionTargetPoint = {
  kind: "point",
  at: { x: 0, y: 1.05, z: 0.55 },
  frame: "world",
};

/**
 * An average performer context with a standing partner 0.52 m ahead.
 *
 * @returns The body, the context factory, and the partner context options.
 */
export async function humanTemplateFixture(): Promise<{
  body: IAutoMovieMotionHumanBody;
  context<P extends object>(
    params: P,
    options?: motionActionContext.IOptions,
  ): IAutoMovieMotionHumanActionContext<P>;
  partner: motionActionContext.IOptions;
}> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const partnerContext = motionActionContext(
    body,
    {},
    { subject: "b", at: { x: 0, y: 0, z: 0.52 }, yaw: 180 },
  );
  const partner: motionActionContext.IOptions = {
    partners: [{
      subject: "b",
      body,
      plan: syntheticHumanPlan({ duration: 6, posture: partnerContext.entry.posture }),
    }],
  };
  return {
    body,
    partner,
    context<P extends object>(
      params: P,
      options: motionActionContext.IOptions = {},
    ): IAutoMovieMotionHumanActionContext<P> {
      return motionActionContext(body, params, {
        partners: partner.partners,
        ...options,
      });
    },
  };
}
