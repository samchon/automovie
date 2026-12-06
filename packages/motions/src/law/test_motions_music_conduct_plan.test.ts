import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanProp,
  IAutoMovieScheduleCue,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanMusic,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Keep the conductor's score, trace keys and grip on the same action clock.
 *
 * Scenarios:
 *
 * 1. One 2/4 bar at 120 bpm puts the ictuses at 0.5 s and 1 s and
 *    returns the held baton over one further beat period.
 * 2. One 3/4 bar keeps uneven film cues in exact mode and evens them in
 *    regularized mode. Both modes attach a key to every ictus.
 * 3. Two 4/4 bars retain all eight ictuses and the final recovery.
 * 4. The declared hand and bar count must admit the baton stroke.
 */
export async function test_motions_music_conduct_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanConduct.IParams = {
    baton: "baton",
    meter: "2/4",
    bars: 1,
  };
  const baton: IAutoMovieMotionHumanProp = {
    subject: params.baton,
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {
      tip: { point: { x: 0, y: 0, z: 0.1 }, normal: { x: 0, y: 1, z: 0 } },
    },
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConduct.IParams> =
    motionActionContext(body, params, {
      holds: { right: baton.subject },
      carried: { right: baton.frame },
      props: [baton],
      offset: 10,
    });
  checkPhrase(AutoMovieMotionHumanMusic.conduct(context), [0.5, 1], 1.5);

  const cues: readonly IAutoMovieScheduleCue[] = [
    { name: "tap", time: 9.75 },
    { name: "tap", time: 10.5 },
    { name: "other", time: 10.625 },
    { name: "tap", time: 10.75 },
    { name: "tap", time: 11.5 },
  ];
  for (const [mode, beats, end] of [
    ["exact", [0.5, 0.75, 1.5], 2.25],
    ["regularized", [0.5, 1, 1.5], 2],
  ] as const)
    checkPhrase(
      AutoMovieMotionHumanMusic.conduct({
        ...context,
        params: { ...params, meter: "3/4", lock: { of: "score", event: "tap", mode } },
        cue: (entity: string): readonly IAutoMovieScheduleCue[] =>
          entity === "score" ? cues : [],
      }),
      beats,
      end,
    );

  checkPhrase(
    AutoMovieMotionHumanMusic.conduct({
      ...context,
      params: { ...params, meter: "4/4", bars: 2 },
    }),
    [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4],
    4.5,
  );

  for (const [changes, axis] of [
    [{ hand: "left" }, "baton"],
    [{ bars: 0 }, "bars"],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanMusic.conduct({
          ...context,
          params: { ...params, ...changes },
        }),
    );
    TestValidator.equals(`refusal for ${axis}`, refusal?.axis, axis);
  }
}

/** Read the authored times and custody from the public plan. */
function checkPhrase(
  plan: IAutoMovieMotionHumanPrepared,
  beats: readonly number[],
  end: number,
): void {
  const eps: number = 1e-9;
  const frame: IAutoMovieMotionHumanPreparedInput | undefined = plan.inputs.find(
    ({ target }) => target.type === "root" && target.entity === undefined,
  );
  const trace: IAutoMovieMotionHumanPreparedLimb | undefined = plan.tracks.find(
    (track): track is IAutoMovieMotionHumanPreparedLimb =>
      track.type === "limb" && frame !== undefined && track.input === frame.name,
  );
  TestValidator.equals("right baton arm", trace?.limb, "rightArm");
  TestValidator.predicate(
    "complete stroke and recovery",
    nclose(plan.end, end, eps),
  );
  TestValidator.equals("decisive first ictus", plan.decisive, "strokeStart");
  TestValidator.predicate(
    "stroke starts on the first ictus",
    nclose(
      plan.events.find(({ name }) => name === "strokeStart")?.time ?? -1,
      beats[0]!,
      eps,
    ),
  );
  const events = plan.events.filter(({ name }) => name.startsWith("beat."));
  TestValidator.equals("one cue per ictus", events.length, beats.length);
  for (const [i, beat] of beats.entries()) {
    TestValidator.equals(
      "ordered ictus name",
      events[i]?.name,
      `beat.${i + 1}`,
    );
    TestValidator.predicate(
      "ictus has the scored second and a trace key",
      nclose(events[i]?.time ?? -1, beat, eps) &&
        trace?.position.times.some((time: number): boolean => nclose(time, beat, eps)) === true,
    );
  }
  TestValidator.predicate(
    "cuts open at the last ictus and preserve the grip",
    plan.interrupts.any?.[0]?.window.start === "strokeEnd" &&
      plan.interrupts.any[0].keep?.includes("grip") === true &&
      nclose(plan.events.find(({ name }) => name === "strokeEnd")?.time ?? -1, beats.at(-1)!, eps),
  );
  TestValidator.equals(
    "entered baton remains held",
    plan.holds.map(({ prop, side, start }) => [prop, side, start]),
    [["baton", "right", 0]],
  );
}
