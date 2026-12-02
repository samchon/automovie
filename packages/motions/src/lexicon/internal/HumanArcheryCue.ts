import { AutoMovieEngineAffordanceArticulation, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanLexiconArcheryParams,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropDrive,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionClock } from "../../compose/internal/motionClock";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareMotionClockEnvelope } from "../../compose/internal/prepareMotionClockEnvelope";
import { HUMAN_TIMING_PAUSES } from "../../compose/internal/HUMAN_TIMING_PAUSES";

/*
 * Hand the staged arrow or bolt to a scene-authored animation carrier on the
 * same cue that returns the visible string to its rest pose. The carrier
 * supplies all post-cue prop movement. The performer keeps the carrier's pose.
 */
export function prepareHumanArcheryCue(
  context: IAutoMovieMotionHumanActionContext,
  continuation: IAutoMovieMotionHumanLexiconArcheryParams.IContinuation,
  crossbow: boolean,
): IAutoMovieMotionHumanActionPlan {
  const { source, prop, onto, point } = continuation;
  if (source === prop || source === onto || prop === onto)
    throw refusal(
      prop,
      "the source, transferable prop and animation carrier must be distinct",
    );
  const carrier: IAutoMovieMotionHumanPropReader = context.prop(onto);
  if (
    !carrier.prop.affordances?.some(
      (a: IAutoMovieAffordance): boolean =>
        a.id === point && a.kind === "socket",
    )
  )
    throw refusal(
      `${onto}.${point}`,
      "the animation carrier must declare the selected socket",
    );

  const beat: number = HUMAN_TIMING_PAUSES.brief;
  const cue: string = crossbow ? "strokeStart" : "open";
  const clock: IAutoMovieMotionClock = motionClock(3 * beat, [
    { name: cue, time: beat },
    { name: "relax", time: 2 * beat },
  ]);
  const time: number = context.offset + clock.time(cue);
  const fixture: IAutoMovieMotionHumanPropReader = context.prop(source);
  const moved: IAutoMovieMotionHumanPropReader = context.prop(prop);
  if (
    moved.prop.motion !== undefined ||
    moved.prop.fixed === true ||
    moved.prop.soft !== undefined
  )
    throw refusal(
      prop,
      "the transferable prop must allow a rigid socket mount",
    );
  if (moved.launchAt?.(time) !== undefined)
    throw refusal(prop, "this prop already has an active continuation");
  const sites: readonly IAutoMovieAffordance[] =
    fixture.prop.affordances ?? [];
  const state: Readonly<Record<string, number>> = fixture.state?.(time) ?? {};
  const articulation: string | null = AutoMovieEngineAffordanceArticulation.leader(
    sites,
    "string",
  );
  const start: number | null =
    articulation === null
      ? null
      : AutoMovieEngineAffordanceArticulation.travel(sites, state, articulation);
  if (
    articulation === null ||
    start === null ||
    start <= 0 ||
    fixture.prop.articulate === undefined
  )
    throw refusal(
      source,
      "the staged string must already be held away from its rest pose",
    );

  const nock: IAutoMovieAffordance | undefined = fixture.prop
    .articulate(state)
    .affordances.find(
      (a: IAutoMovieAffordance): boolean =>
        a.id === "nock" && a.kind === "socket",
    );
  const tail: IAutoMovieVector3 | undefined = moved.prop.points.nock?.point;
  if (
    nock === undefined ||
    tail === undefined ||
    AutoMovieEngineVector3.distance(
      worldPoint(fixture.frame(time), nock.frame.translation),
      worldPoint(moved.frame(time), tail),
    ) > SEATING_TOLERANCE
  )
    throw refusal(
      prop,
      `the prop must be seated at ${source}.nock when the cue occurs`,
    );

  const ratio: number = clock.time(cue) / clock.end;
  const released: (t: number) => number = clock.ratio(cue, "relax");
  const drives: IAutoMovieMotionPropDrive[] = [
    {
      prop: source,
      articulation,
      start: ratio,
      end: clock.time("relax") / clock.end,
      travel: (t: number): number => start * (1 - released(t)),
    },
  ];
  if (crossbow) {
    const trigger: IAutoMovieAffordance | undefined = [...sites].reverse().find(
      ({ id }: IAutoMovieAffordance): boolean => id === "trigger",
    );
    if (trigger?.kind !== "trigger" || trigger.travel === undefined)
      throw refusal(
        source,
        "the depicted crossbow must declare a trigger articulation",
      );
    const travel: number = trigger.travel;
    const press: (t: number) => number =
      prepareMotionClockEnvelope(
        clock,
        ["start", cue],
        ["relax", "end"],
      );
    drives.push({
      prop: source,
      articulation: trigger.id,
      start: 0,
      end: 1,
      travel: (t: number): number => travel * press(t),
    });
  }

  return {
    ...composeMotionHumanAction({
      base: humanBaseUnder(context, clock.end),
      clock,
      contact: cue,
      primitives: [],
    }),
    drives,
    mounts: [{ prop, onto, point, start: ratio }],
  };
}

/*
 * Provisional screen-continuity allowance between the two displayed contact
 * points, in metres.
 */
const SEATING_TOLERANCE: number = 0.002;

/*
 * Place an authored local mark on a displayed prop frame.
 */
function worldPoint(
  frame: IAutoMovieRigidTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
  );
}

/*
 * Report a missing or inconsistent subject in the staged transfer.
 */
function refusal(value: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "continuation",
    value,
    reason,
    fix: "stage the named prop on the source socket and give its continuation a separate animation carrier",
  });
}
