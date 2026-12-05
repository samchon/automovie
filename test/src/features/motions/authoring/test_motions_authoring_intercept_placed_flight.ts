import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanIntercept,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanPerformancePlaceProp } from "../../../../../packages/motions/src/internal/human-performance-reading/HumanPerformancePlaceProp";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { observeThrownValue } from "../../internal/observeThrownValue";
import { vclose } from "../../internal/vclose";
import { prepareSweep as humanPropFlightPrepareSweep } from "../../../../../packages/motions/src/internal/human-performance-reading/human-prop-flight/prepareSweep";

/**
 * An intercept's ownership probes share one bounded admission.
 *
 * Scenarios:
 *
 * 1. A later grip ends the original launch. Admission stops at that boundary,
 *    before a malformed launch later in the requested search range. The
 *    reserved approach still uses the admitted flight.
 * 2. The same command refuses a malformed release inside the window.
 */
export async function test_motions_authoring_intercept_placed_flight(): Promise<void> {
  const origin: IAutoMovieMotionPropLaunch["point"] = {
    x: 0.25,
    y: 1.3,
    z: 8,
  };
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
  };
  const { state, context } = await standingPerformanceState([ball]);
  const actor: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
  const release: IAutoMovieMotionPropLaunch = {
    prop: ball.subject,
    time: 0,
    point: origin,
    velocity: { x: 0, y: 3.92266, z: -10 },
    sphere: { radius: 0.12, centre: { x: 0, y: 0, z: 0 } },
  };
  const invalid: IAutoMovieMotionPropLaunch = {
    ...release,
    aim: { point: origin, duration: 0 },
  };
  const grip: number = 0.875;
  const sweptThrough: number[] = [];
  function placed(
    launch: IAutoMovieMotionPropLaunch,
  ): IAutoMovieMotionHumanActionContext {
    const launcher: IAutoMovieMotionHumanSegment.IPerson = {
      ...actor,
      performer: { ...actor.performer, subject: "launcher" },
      segments: actor.segments.map(
        (
          segment: IAutoMovieMotionHumanSegment,
          index: number,
        ): IAutoMovieMotionHumanSegment => ({
          ...segment,
          motion: {
            ...segment.motion,
            launches: [index === 0 ? launch : invalid],
          },
        }),
      ),
    };
    const ballState: IAutoMovieMotionHumanPerformanceState.IPropState = {
      ...state.props[0]!,
      grips: [{ subject: "launcher", side: "right", start: grip, end: 1 }],
    };
    delete ballState.activeFlight;
    const self: IAutoMovieMotionHumanPerformanceState = {
      ...state,
      people: [launcher],
      props: [ballState],
      resolving: true,
    };
    const sweep: ReturnType<typeof humanPropFlightPrepareSweep> =
      humanPropFlightPrepareSweep(self, ballState);
    ballState.flights = (
      through: number = Infinity,
    ): readonly IAutoMovieMotionHumanPropFlight.IFlight[] => {
      if (ballState.flying === undefined) sweptThrough.push(through);
      return sweep(through);
    };
    const source: IAutoMovieMotionHumanSegment = launcher.segments[0]!;
    return {
      ...context,
      action: () => ({
        ...source,
        subject: launcher.performer.subject,
        family: source.motion.family ?? source.name,
      }),
      prop: HumanPerformancePlaceProp(
        self,
        context.subject,
        undefined,
        (_: string, otherwise: string): string => otherwise,
        { prop: ball.subject, hands: ["right"] },
      ),
    };
  }
  const window: IAutoMovieMotionHumanIntercept.ISolve = {
    prop: ball.subject,
    anchor: "release",
    start: 0,
    end: 1.2,
  };
  const contact: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(placed(release), window);
  TestValidator.equals("ordinary sweep horizons", sweptThrough, [grip]);
  TestValidator.predicate(
    "the displayed contact lies on the original ballistic flight",
    vclose(
      contact.point,
      {
        x: origin.x,
        y:
          origin.y +
          release.velocity.y * contact.time -
          4.903325 * contact.time ** 2,
        z: origin.z + release.velocity.z * contact.time,
      },
      1e-9,
    ),
  );
  const { error: failure }: ReturnType<typeof observeThrownValue> = observeThrownValue(
    () => AutoMovieMotionHumanIntercept.solve(placed(invalid), window),
  );
  TestValidator.predicate(
    "an invalid visible release still refuses at admission",
    failure instanceof AutoMovieMotionHumanRefusal &&
      failure.kind === "parameter" &&
      failure.axis === "aim",
  );
}
