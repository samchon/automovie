import { TestValidator } from "@nestia/e2e";

import { motionPrepared } from "../../../../../packages/motions/src/compose/internal/motionPrepared";
import { HUMAN_LEXICON } from "../../../../../packages/motions/src/lexicon/internal/HUMAN_LEXICON";
import { canTraceHumanPreparation } from "../../../../../packages/motions/src/perform/internal/canTraceHumanPreparation";
import { humanPreparationReads } from "../../../../../packages/motions/src/perform/internal/humanPreparationReads";
import { prepareHumanPerformancePlans } from "../../../../../packages/motions/src/perform/internal/prepareHumanPerformancePlans";

interface ITestPlan {
  entryTime: number;
  context: object;
  plan: { prepare(): void };
}

interface ITestPerson {
  performer: { subject: string };
  segments: ITestPlan[];
  overlays: ITestPlan[];
  ready?: (seconds: number) => void;
}

/**
 * Reprepare native readers of a changed performer and refresh their reads.
 *
 * Scenarios:
 *
 * 1. Initial preparation visits every plan in cast order.
 * 2. A stop on the target reprepares the direct and transitive readers only.
 * 3. The reader switches targets, then follows the new target's flight change.
 * 4. An action can retain its anchor across preparation calls.
 * 5. Opaque callbacks use a complete pass even with an empty change set.
 * 6. A shipped registered row is traceable, and a new law of the same name stays
 *    on full preparation.
 * 7. Closing the operation releases anchor reads and ignores playback reads.
 * 8. A reader of an anchor whose performer is solved after it, and a reader of an
 *    action still being solved, join the next pass even when nothing changed. A
 *    settled reader leaves it.
 * 9. A plan's own preparation releases the provisional values its reader built
 *    before it.
 * 10. The reuse switch alone decides whether a pass shares a completed provisional
 *     value, and the trace switch alone decides whether an unchanged call
 *     solves again.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies initial, selective, changed-source, retained-anchor and opaque preparation.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the selective preparation owner on typed in-memory actors and records the prepare callbacks it invokes.
 * @evidence contracts/development/testing.md#independent-expectations Derives each sequence from the fixture's declared reads, transitive reach and original cast order.
 */
export function test_motions_perform_preparation_dependencies(): void {
  const state: { people: Map<string, ITestPerson> } = { people: new Map() };
  const observed: string[] = [];
  let target: string = "lead";
  function person(subject: string, read?: () => string): ITestPlan {
    const action: ITestPlan = {
      context: {},
      entryTime: 0,
      plan: {
        prepare(): void {
          observed.push(subject);
          if (read !== undefined)
            humanPreparationReads.performer(state, read());
        },
      },
    };
    state.people.set(subject, {
      performer: { subject },
      segments: [action],
      overlays: [],
    });
    return action;
  }
  person("lead");
  person("follow", (): string => target);
  person("third", (): string => "follow");
  person("other");
  const anchored: ITestPlan = person("anchor-reader");
  humanPreparationReads.begin(state);
  humanPreparationReads.retain(state, anchored.context, "other");

  const prepare: ReturnType<typeof prepareHumanPerformancePlans> =
    prepareHumanPerformancePlans(state, true, true);
  const whole: string[] = ["lead", "follow", "third", "other", "anchor-reader"];
  prepare();
  TestValidator.equals("initial cast", observed.splice(0), whole);

  target = "other";
  prepare(new Set(["lead"]));
  TestValidator.equals("following a stop", observed.splice(0), [
    "lead",
    "follow",
    "third",
  ]);
  prepare(new Set(["lead"]));
  TestValidator.equals("withdrawal after a changed read", observed.splice(0), [
    "lead",
  ]);
  prepare(new Set(["other"]));
  TestValidator.equals(
    "following a flight and a retained anchor",
    observed.splice(0),
    ["follow", "third", "other", "anchor-reader"],
  );

  prepareHumanPerformancePlans(state, false, false)(new Set());
  TestValidator.equals(
    "opaque callbacks use the original pass",
    observed,
    whole,
  );

  const jab = Object.values(HUMAN_LEXICON)
    .flat()
    .find((law) => law.name === "jab")!;
  TestValidator.predicate(
    "registered shipped row",
    canTraceHumanPreparation({ laws: [jab] }),
  );
  TestValidator.predicate(
    "a same-name registration can use a different callback",
    !canTraceHumanPreparation({ laws: [{ ...jab }] }),
  );

  humanPreparationReads.end(state);
  humanPreparationReads.retain(state, anchored.context, "other");
  TestValidator.predicate(
    "playback cannot retain preparation anchors",
    humanPreparationReads.anchors(state, anchored.context) === undefined,
  );

  // 8. Unsettled reads.
  const loose: { people: Map<string, ITestPerson> } = { people: new Map() };
  const solved: string[] = [];
  function cast(
    subject: string,
    prepare: () => void = (): void => {},
  ): ITestPlan {
    const action: ITestPlan = {
      context: {},
      entryTime: 0,
      plan: {
        prepare(): void {
          solved.push(subject);
          prepare();
        },
      },
    };
    loose.people.set(subject, {
      performer: { subject },
      segments: [action],
      overlays: [],
    });
    return action;
  }
  const early: ITestPlan = cast("early");
  cast("late");
  cast("loop", (): void => loose.people.get("loop")!.ready!(1));
  cast("still");
  humanPreparationReads.begin(loose);
  humanPreparationReads.retain(loose, early.context, "late");
  const settle: ReturnType<typeof prepareHumanPerformancePlans> =
    prepareHumanPerformancePlans(loose, true, true);
  settle();
  TestValidator.equals("unsettled initial pass", solved.splice(0), [
    "early",
    "late",
    "loop",
    "still",
  ]);
  settle(new Set());
  TestValidator.equals(
    "unsettled readers solve again without a change",
    solved.splice(0),
    ["early", "loop"],
  );
  settle(new Set());
  TestValidator.equals("a settled anchor reader is reused", solved.splice(0), [
    "loop",
  ]);
  humanPreparationReads.end(loose);

  // 9. Provisional values after a custom preparation.
  const custom: { people: Map<string, ITestPerson> } = { people: new Map() };
  let external: string = "cold";
  const value: motionPrepared.IValue<string> = motionPrepared(
    (): string => external,
  );
  const seen: string[] = [];
  function plan(subject: string, prepare: () => void): void {
    custom.people.set(subject, {
      performer: { subject },
      segments: [{ context: {}, entryTime: 0, plan: { prepare } }],
      overlays: [],
    });
  }
  plan("reader", (): void => {
    seen.push(value.read());
    custom.people.get("writer")!.ready!(0);
    seen.push(value.read());
  });
  plan("writer", (): void => {
    external = "prepared";
  });
  humanPreparationReads.begin(custom);
  prepareHumanPerformancePlans(custom, true, true)();
  humanPreparationReads.end(custom);
  TestValidator.equals(
    "a custom preparation changes provisional values",
    seen,
    ["cold", "prepared"],
  );

  // 10. Independent switches.
  const twice: { people: Map<string, ITestPerson> } = { people: new Map() };
  const shared: motionPrepared.IValue<number> = motionPrepared((): number => 1);
  let solves: number = 0;
  twice.people.set("reader", {
    performer: { subject: "reader" },
    segments: [
      {
        context: {},
        entryTime: 0,
        plan: {
          prepare(): void {
            ++solves;
            shared.read();
            shared.read();
          },
        },
      },
    ],
    overlays: [],
  });
  function hits(trace: boolean, reuse: boolean): [number, number] {
    solves = 0;
    motionPrepared.resetCounters();
    if (trace) humanPreparationReads.begin(twice);
    const pass: ReturnType<typeof prepareHumanPerformancePlans> =
      prepareHumanPerformancePlans(twice, trace, reuse);
    pass();
    pass(new Set());
    if (trace) humanPreparationReads.end(twice);
    return [motionPrepared.counters().hits, solves];
  }
  TestValidator.equals("reuse and trace", hits(true, true), [1, 1]);
  TestValidator.equals("reuse alone", hits(false, true), [2, 2]);
  TestValidator.equals("trace alone", hits(true, false), [0, 1]);
  TestValidator.equals("neither", hits(false, false), [0, 2]);
}
