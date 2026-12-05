import { AutoMovieArchetypeBag } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanTouch,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTouch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  flinch,
} from "../../../../../packages/motions/src/internal/human-reaction/contact-response/flinch";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * A hand can follow observed prop motion without redirecting its prior reach.
 *
 * Scenarios:
 *
 * 1. A static tote gives the same approach and contact in either tracking mode.
 * 2. An authored reach can anticipate the move. Observed reaches with early
 *    and late cues keep the static approach through the cue on reverse reads,
 *    sample no future prop position there, and land on the moved site.
 * 3. A cut before contact abandons it. A cut on contact preserves the contact
 *    and still refuses an unreachable site, as does the uncut action.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both tracking modes, the stationary control, early and late motion, played contact and abandonment.
 * @evidence contracts/development/testing.md#behavioral-verification Drives public Chain and Performance with a stock tote and a stored actor. Measures the displayed fingertip and the actual tote site, including reverse time reads and real flinch cuts.
 * @evidence contracts/development/testing.md#independent-expectations The tote has authored translation of 0.06 m or 1.1 m over 0.2 s. Before its cue the observed approach matches the static take, after a successful stroke the fingertip meets the moved interior, and the distant target is beyond the arm.
 */
export async function test_motions_touch_observed_prop(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const tote = AutoMovieArchetypeBag.create({
    kind: "tote",
    width: 0.3,
    height: 0.27,
    depth: 0.15,
  });
  const origin: IAutoMovieVector3 = { x: -0.17, y: 0.98, z: 0.34 };
  const frame = body.surfaces.regions.indexTipRight;
  const placeTip =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      frame,
    );
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function take(
    tracking: IAutoMovieMotionHumanTouch.IParams["tracking"],
    cue?: number,
    travel: number = 0,
    cut?: "early" | "contact",
    onPropRead?: (t: number) => void,
  ): ITake {
    const reach = AutoMovieMotionHumanChain.subject("actor")
      .play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 0.4 },
      })
      .play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params: {
          target: { kind: "prop", subject: "tote", point: "inside" },
          kind: "rub",
          hand: "right",
          effector: "fingertips",
          count: 3,
          hold: 0.3,
          ...(tracking === undefined ? {} : { tracking }),
        },
        anchor: "reach",
      });
    const chain =
      cut === undefined
        ? reach
        : reach
            .until(
              cut === "early"
                ? { type: "share", ratio: 0.08 }
                : { type: "event", event: "strokeEnd" },
            )
            .play({ name: "flinch", template: flinch, params: {}, anchor: "withdraw" });
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "moving contact",
      performers: [
        {
          subject: "actor",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [
        AutoMovieMotionHumanObject.prop(
          "tote",
          tote,
          { at: origin, yaw: 0 },
          cue === undefined
            ? undefined
            : (seconds) => {
                onPropRead?.(seconds);
                return {
                  at: {
                    ...origin,
                    x: origin.x + travel * share((seconds - cue) / 0.2),
                  },
                  yaw: 0,
                };
              },
        ),
      ],
      composition: chain.node,
    });
    const bonesAt = performance.preparePerformer("actor").prepareBones([
      frame.bone,
      "rightHand",
    ]);
    const siteAt = performance.site("tote", "inside");
    const tip = (t: number): IAutoMovieVector3 =>
      placeTip(bonesAt(t)[AutoMovieEngineBoneIndex[frame.bone]]!).point;
    return {
      performance,
      tip,
      wrist: (t: number): IAutoMovieResolvedBone =>
        bonesAt(t)[AutoMovieEngineBoneIndex.rightHand]!,
      gap: (t: number): number =>
        AutoMovieEngineVector3.distance(tip(t), siteAt(t).position),
    };
  }
  function contact(take: ITake): number {
    return take.performance.time({ of: "reach", event: "strokeEnd" });
  }
  function meetsSite(scene: ITake): boolean {
    return scene.gap(contact(scene)) <= CONTACT;
  }
  const baseline = take(undefined);
  const start = baseline.performance.time({ of: "reach", event: "start" });
  const ready = baseline.performance.time({ of: "reach", event: "ready" });
  const stationary = take("observed");
  TestValidator.equals(
    "stationary contact",
    contact(stationary),
    contact(baseline),
  );
  TestValidator.equals(
    "stationary approach",
    AutoMovieEngineVector3.distance(
      stationary.tip((start + ready) / 2),
      baseline.tip((start + ready) / 2),
    ),
    0,
  );
  TestValidator.predicate(
    "stationary displayed fingertip meets the site",
    meetsSite(stationary),
  );
  const early = start + 0.25 * (ready - start);
  const late = start + 0.7 * (ready - start);
  const authored = take(undefined, late, -0.06);
  TestValidator.predicate(
    "the authored motion can anticipate the prop's move and still lands",
    AutoMovieEngineVector3.distance(
      baseline.tip(late - 0.03),
      authored.tip(late - 0.03),
    ) > 0.01 && meetsSite(authored),
  );
  for (const cue of [early, late]) {
    let latestRead: number = -Infinity;
    const scene: ITake = take("observed", cue, -0.06, undefined, (t) => {
      latestRead = Math.max(latestRead, t);
    });
    TestValidator.equals(
      "the moved prop does not retime the original approach",
      scene.performance.time({ of: "reach", event: "ready" }),
      ready,
    );
    const miss: number = scene.gap(contact(scene));
    if (miss > CONTACT) {
      const expected: IAutoMovieResolvedBone = baseline.wrist(
        contact(baseline),
      );
      const actual: IAutoMovieResolvedBone = scene.wrist(contact(scene));
      const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        actual.worldPosition,
        expected.worldPosition,
      );
      TestValidator.predicate(
        "the played stroke lands on the moved site " +
          JSON.stringify({
            gap: miss,
            wristShift: displacement,
            nominalTurn: expected.worldRotation,
            observedTurn: actual.worldRotation,
          }),
        false,
      );
    }
    const before: number = cue - 0.03;
    latestRead = -Infinity;
    const beforeGap: number = AutoMovieEngineVector3.distance(
      scene.tip(before),
      baseline.tip(before),
    );
    TestValidator.predicate(
      "a backward seek reads no prop position after the sampled second",
      latestRead <= before,
    );
    TestValidator.equals(
      "approach before cue during a backward seek",
      beforeGap,
      0,
    );

    latestRead = -Infinity;
    const cueGap: number = AutoMovieEngineVector3.distance(
      scene.tip(cue),
      baseline.tip(cue),
    );
    TestValidator.predicate(
      "the approach reads no prop position after the authored cue",
      latestRead <= cue,
    );
    TestValidator.predicate(
      "approach at the cue stays within 1 mm",
      cueGap <= CONTACT,
    );
  }

  const earlyCut = take("observed", late, -1.1, "early");
  TestValidator.predicate(
    "the early cut plays the withdrawal before the tote moves",
    earlyCut.performance.time({ of: "withdraw", event: "start" }) < late,
  );
  TestValidator.error("a cut discards the unplayed contact", () =>
    contact(earlyCut),
  );
  const exact = take("observed", late, -0.06, "contact");
  TestValidator.equals(
    "the exact cut retains the contact",
    contact(exact),
    exact.performance.time({ of: "withdraw", event: "start" }),
  );
  TestValidator.predicate("contact at the cut still lands", meetsSite(exact));
  for (const cut of [undefined, "contact"] as const) {
    let refused: boolean = false;
    try {
      take("observed", late, -1.1, cut);
    } catch (error: unknown) {
      refused =
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "region" &&
        typeof error.value === "number" &&
        error.value > 0.5 &&
        error.reason.includes("strokeEnd");
    }
    TestValidator.predicate("a played unreachable contact refuses", refused);
  }
}

const CONTACT: number = 0.001;

interface ITake {
  performance: AutoMovieMotionHumanPerformance;
  tip(t: number): IAutoMovieVector3;
  wrist(t: number): IAutoMovieResolvedBone;
  gap(t: number): number;
}
