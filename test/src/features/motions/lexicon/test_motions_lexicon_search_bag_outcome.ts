import {
  AutoMovieArchetypeBag,
  AutoMovieArchetypeFeedingBottle,
} from "@automovie/archetypes";
import type {
  IAutoMovieIntent,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropHold,
  IAutoMovieRigidTransform,
  IAutoMovieScheduleCue,
  IAutoMovieScheduleEntry,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanSearch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { compositionIntents } from "../../internal/compositionIntents";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A declared no-find searches without taking custody of an item.
 *
 * Scenarios:
 *
 * 1. An authored miss appends one touch of its bag and no pickup.
 * 2. A found search keeps its touch and pickup, right-handed by default.
 * 3. A retry after the miss touches a second bag and alone picks up.
 * 4. Staged with two totes, the played miss leaves the bottle on its support and
 *    the hand empty, and the retry lifts it to the bag's opening.
 * 5. The same seed replays the lift second and final frame, and another seed keeps
 *    the authored outcome and phases.
 */
export async function test_motions_lexicon_search_bag_outcome(): Promise<void> {
  const entry: AutoMovieMotionHumanChain =
    AutoMovieMotionHumanChain.subject("actor");
  const miss: AutoMovieMotionHumanChain = AutoMovieMotionHumanSearch.searchBag(
    entry,
    { type: "no-find", bag: "first", hand: "left" },
  );
  const found: AutoMovieMotionHumanChain = AutoMovieMotionHumanSearch.searchBag(
    entry,
    { bag: "second", item: "token", handle: "grip", depth: 0.18 },
  );
  const retry: AutoMovieMotionHumanChain = AutoMovieMotionHumanSearch.searchBag(
    miss,
    {
      type: "find",
      bag: "second",
      item: "token",
      handle: "grip",
      depth: 0.18,
      hand: "left",
    },
  );
  TestValidator.equals("an empty attempt only touches", intents(miss), [
    touch("first", "left"),
  ]);
  TestValidator.equals(
    "a found item still uses the right hand by default",
    intents(found),
    [touch("second", "right"), pickup("right")],
  );
  TestValidator.equals("the retry alone picks up the item", intents(retry), [
    touch("first", "left"),
    touch("second", "left"),
    pickup("left"),
  ]);
  await verifyPlacedSearch();
}

interface IOutcome {
  lift: number;
  final: IAutoMovieRigidTransform;
}

const HEIGHT: number = 0.27;
const BASE: number = 0.98;

function intents(chain: AutoMovieMotionHumanChain): unknown[] {
  return compositionIntents(chain.node).map(
    (intent: IAutoMovieIntent): unknown => [
      intent.capability,
      intent.parameters?.params,
    ],
  );
}

function touch(subject: string, hand: string): unknown {
  return [
    "touch",
    {
      target: { kind: "prop", subject, point: "inside" },
      hand,
      kind: "rub",
      effector: "fingertips",
      count: AutoMovieMotionHumanSearch.RUMMAGE,
    },
  ];
}

function pickup(hand: string): unknown {
  return ["pickUp", { prop: "token", handle: "grip", hand, lift: 0.18 }];
}

/** Place two tote bags and follow the bottle through an empty attempt and retry. */
async function verifyPlacedSearch(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const tote: ReturnType<typeof AutoMovieArchetypeBag.create> =
    AutoMovieArchetypeBag.create({
      kind: "tote",
      width: 0.3,
      height: HEIGHT,
      depth: 0.15,
    });
  const at: IAutoMovieVector3 = {
    x: 0.19,
    y: BASE + AutoMovieArchetypeBag.WALL,
    z: 0.34,
  };
  const bottle: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "bottle",
    AutoMovieArchetypeFeedingBottle.create(),
    { at, yaw: 0 },
  );
  const miss: AutoMovieMotionHumanChain = AutoMovieMotionHumanSearch.searchBag(
    AutoMovieMotionHumanChain.subject("actor").stand({ hold: 0.4 }),
    { type: "no-find", bag: "empty" },
  );
  const retry: AutoMovieMotionHumanChain = AutoMovieMotionHumanSearch.searchBag(
    miss,
    {
      bag: "second",
      item: "bottle",
      handle: "grip",
      hand: "left",
      depth: HEIGHT,
    },
  );

  function bag(subject: string, x: number): IAutoMovieMotionHumanProp {
    return AutoMovieMotionHumanObject.prop(subject, tote, {
      at: { x, y: BASE, z: 0.34 },
      yaw: 0,
    });
  }

  function outcome(seed: string): IOutcome {
    const scene: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed,
        performers: [
          {
            subject: "actor",
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            body,
            proficiency: { level: "trained" },
          },
        ],
        props: [bag("empty", -0.17), bag("second", at.x), bottle],
        composition: retry.stand({ hold: 0.25 }).node,
      });
    const played: readonly IAutoMovieMotionHumanSegment[] =
      scene.segments("actor");
    TestValidator.equals(
      "one pickup follows both touches",
      played.map(
        (segment: IAutoMovieMotionHumanSegment): string => segment.name,
      ),
      ["stand", "touch", "touch", "pickUp", "stand"],
    );
    const attempt: IAutoMovieMotionHumanSegment = played[1]!;
    const taking: IAutoMovieMotionHumanSegment = played[3]!;
    TestValidator.predicate(
      "after the played miss the bottle still rests on the second floor",
      vclose(scene.prop("bottle", attempt.end).position, at),
    );
    TestValidator.predicate(
      "the miss plays no pickup or transfer event",
      attempt.plan.events.every(
        (event: IAutoMovieMotionEvent): boolean =>
          event.name !== "gripClosed" && event.name !== "lifted",
      ),
    );
    TestValidator.predicate(
      "only the retry leaves a bottle in the hand",
      (attempt.plan.holds ?? []).length === 0 &&
        taking.plan.holds?.some(
          (hold: IAutoMovieMotionPropHold): boolean =>
            hold.prop === "bottle" && hold.side === "left",
        ) === true,
    );
    const lift: number = scene.schedule.entries
      .find(
        (scheduled: IAutoMovieScheduleEntry): boolean =>
          scheduled.index === taking.entry,
      )!
      .events!.find(
        (event: IAutoMovieScheduleCue): boolean => event.name === "lifted",
      )!.seconds;
    TestValidator.predicate(
      "the lift cue is within the placed pickup",
      taking.entryTime <= lift && lift <= taking.end,
    );
    TestValidator.predicate(
      "the played lift carries the bottle origin to the bag opening",
      vclose(
        scene.prop("bottle", lift).position,
        { ...at, y: at.y + HEIGHT },
        0.01,
      ),
    );
    return { lift, final: scene.prop("bottle", scene.duration) };
  }

  const first: IOutcome = outcome("search");
  const again: IOutcome = outcome("search");
  TestValidator.predicate(
    "same cue and carry with the same seed",
    nclose(first.lift, again.lift) &&
      vclose(first.final.position, again.final.position),
  );
  outcome("search-variant");
}
