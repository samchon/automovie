import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { prepareHumanAheadDemands } from "../../../../../packages/motions/src/internal/action-placement/prepareHumanAheadDemands";
import { readHumanAheadCut } from "../../../../../packages/motions/src/internal/action-placement/readHumanAheadCut";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";

/**
 * The first later playing that names a prop owns its grip demands. A cut at
 * the current action's own event or share can publish the next playing's plant.
 *
 * Scenarios:
 *
 * 1. Select the sword demand of the first playing naming it and prepare it
 *    once for both right-hand candidates. Pass each candidate through intact.
 * 2. Ask nothing for the other side, an unnamed prop or a prop first named by
 *    a playing with no demands.
 * 3. Read an own event with the next playing's plant and a share without one.
 *    An absent, external or proximity cut gives no own cut.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names first-match demand ownership, hand selection and own versus external cut cues.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the former action's grip demand and own cut from typed playings in the actor's intended sequence.
 * @evidence contracts/development/testing.md#independent-expectations Wave names neither prop, draw names sword and shield and asks only the right hand, and sheathe's later demand cannot override it. The event carries draw's tip plant and the half-share cut gives ratio 0.5.
 */
export async function test_motions_perform_ahead(): Promise<void> {
  const { state, context } = await standingPerformanceState();
  const stand = state.people[0]!.intended[0]!.parameters!
    .playing as IAutoMovieMotionHumanPlaying;
  const preparedAt: number[] = [];
  const candidates: IAutoMovieMotionHumanActionLaw.IGrip[] = [];
  const plant: IAutoMovieMotionHumanActionContext.IPlant = {
    prop: "sword",
    end: "tip",
    lean: 0.2,
  };
  const draw: IAutoMovieMotionHumanPlaying = {
    ...stand,
    name: "draw",
    params: { weapon: "sword", carried: "shield" },
    plant,
    demands: [
      {
        prop: "sword",
        side: "right",
        prepare: (earlier) => {
          preparedAt.push(earlier.offset);
          return (grip) => {
            candidates.push(grip);
            return [];
          };
        },
      },
    ],
  };
  const sheathe: IAutoMovieMotionHumanPlaying = {
    ...stand,
    name: "sheathe",
    params: { weapon: "sword", carried: "shield" },
    demands: ["sword", "shield"].map(
      (prop): IAutoMovieMotionHumanPlaying.IDemand => ({
        prop,
        side: "right",
        prepare: () => {
          throw new Error("the first naming action owns the demand");
        },
      }),
    ),
  };
  function intent(playing: IAutoMovieMotionHumanPlaying): IAutoMovieIntent {
    return {
      subject: "actor",
      capability: playing.name,
      parameters: { playing },
    };
  }
  const wave: IAutoMovieIntent = intent({ ...stand, name: "wave" });
  const self: IAutoMovieMotionHumanPerformanceState = {
    ...state,
    people: [
      {
        ...state.people[0]!,
        intended: [intent(stand), wave, intent(draw), intent(sheathe)],
      },
    ],
  };
  function grip(x: number): IAutoMovieMotionHumanActionLaw.IGrip {
    return {
      prop: "sword",
      side: "right",
      posture: { ...context.entry.posture, root: { x, y: 0, z: 0 } },
      tool: () => {
        throw new Error("the tool is not read ahead");
      },
    };
  }

  const demands = prepareHumanAheadDemands(self, context, 0);
  const read = demands("sword", "right")!;
  const first = grip(0);
  const second = grip(2);
  TestValidator.predicate(
    "one preparation serves both candidate grips",
    read(first).length === 0 &&
      read(second).length === 0 &&
      preparedAt.length === 1 &&
      preparedAt[0] === context.offset &&
      candidates.length === 2 &&
      candidates[0] === first &&
      candidates[1] === second,
  );
  TestValidator.predicate(
    "a different hand, an unnamed prop and a first match without a demand read nothing",
    demands("sword", "left") === undefined &&
      demands("lamp", "right") === undefined &&
      demands("shield", "right") === undefined &&
      preparedAt.length === 1,
  );

  function cut(until: IAutoMovieIntent["until"], ordinal: number = 1) {
    return readHumanAheadCut(
      self,
      { ...wave, ...(until === undefined ? {} : { until }) },
      ordinal,
    );
  }
  TestValidator.equals(
    "a cut at its own event",
    cut({ type: "event", event: "peak" }),
    { event: "peak", plant },
  );
  TestValidator.equals(
    "a cut at a share",
    cut({ type: "share", ratio: 0.5 }, 2),
    { ratio: 0.5 },
  );
  TestValidator.predicate(
    "no cut of its own",
    cut(undefined) === undefined &&
      cut({ type: "anchor-event", of: "bell", event: "ring" }) === undefined &&
      cut({
        type: "proximity",
        proximity: {
          effector: "palmRight",
          target: { kind: "point", frame: "world", at: { x: 0, y: 0, z: 0 } },
          distance: 0,
        },
      }) === undefined,
  );
}
