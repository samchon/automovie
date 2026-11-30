import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRoll,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A floor roll uses one phase clock for a full turn and its contact changes.
 *
 * Scenarios:
 *
 * 1. The root travels in the requested direction and is inverted at the middle of
 *    the turn, between the two foot-bearing windows.
 * 2. A different seed changes the timing without changing the arrival. The same
 *    seed replays, and the native sampler follows the ordinary plan across the
 *    turn.
 * 3. An unplanted foot is refused before the crouch.
 */
export async function test_motions_floor_roll(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(
    seed: string,
    direction: "forward" | "backward",
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanFloor.roll.plan(
      motionActionContext<IAutoMovieMotionHumanRoll.IParams>(
        body,
        { direction },
        { seed },
      ),
    );
  }
  const forward: IAutoMovieMotionHumanActionPlan = plan("a", "forward");
  const backward: IAutoMovieMotionHumanActionPlan = plan("a", "backward");
  for (const [sign, roll] of [
    [1, forward],
    [-1, backward],
  ] as const) {
    const tuck: number = roll.events.find((e) => e.name === "tucked")!.share;
    const middle: number = roll.events.find((e) => e.name === "over")!.share;
    const rolled: number = roll.events.find((e) => e.name === "rolled")!.share;
    const pitch: number =
      roll.posture(middle * roll.duration).pitch - roll.posture(0).pitch;
    TestValidator.predicate(
      "both foot contacts bracket the turn and the midpoint is inverted",
      nclose(middle, (tuck + rolled) / 2) &&
        nclose(pitch, sign * 180) &&
        roll.contacts
          .filter((contact) => contact.kind === "plant")
          .every(
            (contact) =>
              nclose(contact.to, tuck) || nclose(contact.from, rolled),
          ) &&
        sign * (roll.posture(roll.duration).root.z - roll.posture(0).root.z) >
          0,
    );
    const time: number = middle * roll.duration;
    roll.playback?.source.prepare?.();
    const sample = roll.playback?.source.phases
      .find((phase) => phase.from <= time && time <= phase.to)
      ?.sample(time);
    TestValidator.predicate(
      "the authored roll retains its native phase and it agrees with the raw reader",
      sample !== undefined &&
        roll.playback?.original === roll.posture &&
        vclose(sample.posture.root, roll.posture(time).root) &&
        nclose(sample.posture.pitch, roll.posture(time).pitch),
    );
  }
  const another: IAutoMovieMotionHumanActionPlan = plan("b", "forward");
  const replay: IAutoMovieMotionHumanActionPlan = plan("a", "forward");
  TestValidator.predicate(
    "the seed varies phase timing and preserves the same standing arrival",
    !nclose(forward.duration, another.duration) &&
      nclose(forward.duration, replay.duration) &&
      forward.base?.kind === "standing" &&
      vclose(
        forward.posture(forward.duration).root,
        another.posture(another.duration).root,
      ),
  );
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRoll.IParams> =
    motionActionContext(body, {});
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanFloor.roll.plan({
        ...context,
        entry: {
          ...context.entry,
          feet: {
            ...context.entry.feet,
            left: { ...context.entry.feet.left, planted: false },
          },
        },
      }),
  );
  TestValidator.predicate(
    "the entry must bear on both feet",
    refusal?.kind === "base" && refusal.axis === "base",
  );
}
