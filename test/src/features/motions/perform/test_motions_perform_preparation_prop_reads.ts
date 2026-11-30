import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_LEXICON } from "../../../../../packages/motions/src/lexicon/internal/HUMAN_LEXICON";
import { HumanPerformanceGrips } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceGrips";
import { HumanPerformanceObject } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceObject";
import { canTraceHumanPreparation } from "../../../../../packages/motions/src/perform/internal/canTraceHumanPreparation";
import { humanPreparationReads } from "../../../../../packages/motions/src/perform/internal/humanPreparationReads";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { testAffordance } from "../../internal/fixtures/testAffordance";

/** A point. */
function P(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

/**
 * A performance with props is prepared with read tracing and provisional
 * reuse, as one without: a prop's frame reads its holder through the tracked
 * person read, and each scan of what the placed actions do to a prop reports
 * the performer whose action it takes a span or a writer from.
 *
 * The standing actor of `standingPerformanceState` holds a cup from 0.5 s with
 * the right hand, and its first action drives a box's lid; a rack nobody holds
 * or drives stands beside them.
 *
 * Scenarios:
 *
 * 1. A performance of shipped laws with a prop is traceable; the same with a
 *    same-name copy of a shipped law is not.
 * 2. Assembling the cup's spans while a preparation watches the performance
 *    reports the actor once per scan; assembling the rack's reports nobody.
 * 3. Collecting the box's writers reports the actor; collecting the rack's
 *    reports nobody.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States why props are traced: the frame's person read and the scans' reports.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the admission on typed inputs and the span and writer scans on a stored performance under `humanPreparationReads.watch`, recording what each reports.
 * @evidence contracts/development/testing.md#independent-expectations The reports follow from the fixture alone: the actor holds the cup and drives the lid, nobody touches the rack.
 */
export async function test_motions_perform_preparation_prop_reads(): Promise<void> {
  const cup: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "cup",
    { affordances: [testAffordance("rim", "socket", P(0, 0.1, 0))] },
    { at: P(0, 0, 0.4), yaw: 0 },
  );
  const rack: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "rack",
    { affordances: [testAffordance("peg", "hook", P(0, 1, 0))] },
    { at: P(3, 0, 0), yaw: 0 },
  );
  const box: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "box",
    { affordances: [] },
    { at: P(-1, 0, 0), yaw: 0 },
  );

  // 1. Admission.
  const jab = Object.values(HUMAN_LEXICON)
    .flat()
    .find((law) => law.name === "jab")!;
  const shipped: Pick<IAutoMovieMotionHumanPerformance.IInput, "laws" | "props"> =
    { laws: [jab], props: [cup] };
  const copied: Pick<IAutoMovieMotionHumanPerformance.IInput, "laws" | "props"> =
    { laws: [{ ...jab }], props: [cup] };
  TestValidator.predicate(
    "shipped laws with a prop are traced",
    canTraceHumanPreparation(shipped),
  );
  TestValidator.predicate(
    "a same-name copy stays on full preparation",
    !canTraceHumanPreparation(copied),
  );

  // The actor holds the cup from 0.5 s and its first action drives the lid.
  const { state } = await standingPerformanceState([cup, rack, box]);
  const actor: IAutoMovieMotionHumanSegment.IPerson = state.people.get("actor")!;
  const first: IAutoMovieMotionHumanSegment = actor.segments[0]!;
  actor.segments[0] = {
    ...first,
    plan: {
      ...first.plan,
      drives: [
        {
          prop: "box",
          articulation: "lid",
          from: 0,
          to: 1,
          travel: (seconds: number): number => seconds,
        },
      ],
    },
  };
  actor.holds.push({
    side: "right",
    prop: "cup",
    fingers: {},
    source: first,
    from: 0.5,
    until: Infinity,
  });
  function reported(read: () => void): string[] {
    const seen: string[] = [];
    humanPreparationReads.watch(
      state,
      (subject: string): void => void seen.push(subject),
      read,
    );
    return seen;
  }

  // 2. Spans.
  let spans: IAutoMovieMotionHumanPerformanceState.IGrip[] = [];
  TestValidator.equals(
    "the cup's spans report its holder",
    reported((): void => void (spans = HumanPerformanceGrips.assemble(state, "cup"))),
    ["actor"],
  );
  TestValidator.equals("the hold is a span", spans.length, 1);
  TestValidator.equals(
    "the rack's spans report nobody",
    reported((): void => void HumanPerformanceGrips.assemble(state, "rack")),
    [],
  );

  // 3. Writers.
  let writers: readonly IAutoMovieMotionHumanPerformanceState.IWriter[] = [];
  TestValidator.equals(
    "the box's writers report its driver",
    reported((): void => void (writers = HumanPerformanceObject.collect(state, box))),
    ["actor"],
  );
  TestValidator.equals("the drive is a writer", writers.length, 1);
  TestValidator.equals(
    "the rack's writers report nobody",
    reported((): void => void HumanPerformanceObject.collect(state, rack)),
    [],
  );
}
