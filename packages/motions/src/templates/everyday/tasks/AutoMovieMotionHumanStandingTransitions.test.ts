import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";

import { AutoMovieArchetypeKerb } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePose,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanStandingTransitions,
} from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import {
  motionActionContext,
} from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

/** The action-local second of a named event of a prepared motion. */
function second(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const event = plan.events.find((candidate) => candidate.name === name);
  assert.ok(event, `missing event ${name}`);
  return event.time;
}

describe("everyday kneeling rows plan", () => {
  /**
   * Each kneeling row of the standing transitions bears on its knee and keeps
   * its own hold and ending.
   *
   * Scenarios, one per row from an m-average standing entry:
   * 1. `takeAKnee` and `kneelBriefly` bear the right knee on the ground by
   *    `kneeContact`, and `kneelSit` by `seatOnHeels`, each no later than
   *    `settled`.
   * 2. `takeAKnee` and `kneelSit` hold 3 s after settling and end kneeling,
   *    never standing again.
   * 3. `kneelBriefly` lifts the knee at least 1 s after settling, stands after
   *    that and ends standing.
   */
  test("Each kneeling row bears on its knee and keeps its own hold and ending", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rows: readonly [
      "takeAKnee" | "kneelBriefly" | "kneelSit",
      string,
      "kneeling" | "standing",
    ][] = [
      ["takeAKnee", "kneeContact", "kneeling"],
      ["kneelBriefly", "kneeContact", "standing"],
      ["kneelSit", "seatOnHeels", "kneeling"],
    ];
    for (const [row, cue, ends] of rows) {
      const plan: IAutoMovieMotionHumanPrepared =
        requireMotionValue(AutoMovieMotionHumanStandingTransitions[row](motionActionContext(body, {})));
      const settled: number = second(plan, "settled");
      assert.ok(second(plan, cue) <= settled, `${row} bears by ${cue}`);
      assert.ok(
        plan.contacts.some(
          ({ part, region, kind, support }) =>
            part === "rightLowerLeg" && region === "kneeRight" && kind === "bear" && support.kind === "ground",
        ),
        `${row} bears the right knee on the ground`,
      );
      assert.equal(plan.ends?.kind, ends, row);
      if (ends === "kneeling") {
        assert.ok(nclose(plan.end - settled, 3), `${row} holds 3 s`);
        assert.ok(!plan.events.some(({ name }) => name === "stood"), `${row} never stands`);
      } else {
        const kneeOff: number = second(plan, "kneeOff");
        assert.ok(kneeOff >= settled + 1 - 1e-9, `${row} holds 1 s`);
        assert.ok(second(plan, "stood") > kneeOff, `${row} stands after the knee lifts`);
      }
    }
  });

  /**
   * `kneelBriefly` ends standing on both feet at every skill.
   *
   * Scenario: from an m-average standing entry at proficiency 0, 2/3 and 1,
   * each foot's last bearing window reaches the act's end, so the act a
   * scene plays next (a walk) enters on both feet. Website run 48434398903's
   * rescue scene found the novice's right foot bearing nothing after it.
   */
  test("kneelBriefly ends on both feet at every skill", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const p of [0, 2 / 3, 1]) {
      const context = motionActionContext(body, {});
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanStandingTransitions.kneelBriefly({
        ...context,
        skill: motionActionContext.skill(p, "unit"),
      }));
      for (const foot of ["leftFoot", "rightFoot"] as const)
        assert.ok(
          plan.contacts.some(({ part, end }) => part === foot && end >= 1 - 1e-9),
          `at proficiency ${p.toFixed(2)} the ${foot} bears at the end; windows: ${JSON.stringify(plan.contacts.filter(({ part }) => part === foot).map(({ start, end }) => [start, end]))}`,
        );
    }
  });
});

describe("everyday historical standing brace plan", () => {
  /**
   * Verify that the historical impact brace establishes a grounded stagger.
   *
   * Scenarios:
   * 1. One foot bears while the other steps back. Both bear from the set cue.
   * 2. The front ankle holds and the rear ankle moves back by the performer's
   *    drawn stagger, about 30 % of leg length.
   */
  test("Verify that the historical impact brace establishes a grounded stagger", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry = motionActionContext(body, {});
    const braced: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanStandingTransitions.braceForImpact(entry));
    const impact: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanEveryday.brace({
        ...entry,
        params: { kind: "impact" },
      }));
    const set: number = second(braced, "set");
    assert.ok(nclose(set, second(impact, "set")));
    assert.ok(nclose(set, 0.5));
    assert.ok(nclose(braced.end, 1.5));
    assert.deepEqual(braced.interrupts.stand?.[0]?.window, { start: 0, end: 1 });

    function bearing(t: number): string[] {
      const u: number = t / braced.end;
      return braced.contacts
        .filter(({ kind, support, start, end }) =>
          kind === "plant" && support.kind === "ground" && start <= u && u <= end,
        )
        .map(({ part }): string => part);
    }
    const midSwing: readonly string[] = bearing(set / 2);
    assert.equal(midSwing.length, 1);
    const front: AutoMovieHumanSide = midSwing[0] === "leftFoot"
      ? "left"
      : "right";
    const rear: AutoMovieHumanSide = front === "left" ? "right" : "left";
    assert.deepEqual(midSwing, [`${front}Foot`]);
    assert.deepEqual(
      bearing(set).sort((a: string, b: string): number =>
        a < b ? -1 : a > b ? 1 : 0,
      ),
      ["leftFoot", "rightFoot"],
    );

    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, braced);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(
      body,
      entry.entry.pose,
    );
    function pose(t: number): IAutoMoviePose {
      return display(read(t, [], undefined, entry.entry.posture));
    }
    const from = body.poseResolution.resolveMap(pose(0));
    const to = body.poseResolution.resolveMap(pose(set));
    const frontIndex: number = AutoMovieGeometryBoneIndex[`${front}Foot`];
    const rearIndex: number = AutoMovieGeometryBoneIndex[`${rear}Foot`];
    const tolerance: number = AutoMovieCoreFilmTolerance.SITE;
    assert.ok(
      vclose(
        to[frontIndex]!.worldPosition,
        from[frontIndex]!.worldPosition,
        tolerance,
      ),
    );
    // The stagger is this performer's own draw, in leg lengths.
    const stagger: number | undefined = braced.variations.find(({ key }) => key === "brace.stagger")?.value;
    assert.ok(stagger !== undefined, "the brace reports its drawn stagger");
    const backward: number = from[rearIndex]!.worldPosition.z - to[rearIndex]!.worldPosition.z;
    assert.ok(
      nclose(backward, stagger * (body.measure.thigh + body.measure.shank), tolerance),
      `the rear foot steps back ${backward} m for a stagger of ${stagger} leg lengths`,
    );
  });
});

/**
 * A fixed kerb ahead is crossed one foot at a time and both feet land beyond.
 *
 * Scenarios:
 *
 * 1. The lead foot leaves, lands over the kerb, then the trail foot leaves and
 *    lands; the four events are ordered and the cuts open at trailContact.
 * 2. Naming the lead as left or right swaps which foot is in the air during the
 *    first swing.
 * 3. A kerb beyond the leg's reach is refused instead of planning an impossible
 *    crossing.
 */
describe("everyday step over plan", () => {
  function kerb(height: number, z: number = 0.405) {
    return AutoMovieMotionHumanObject.prop(
      "kerb",
      requireArchetypeFixture(
        AutoMovieArchetypeKerb.create({ kind: "kerb", height }),
      ),
      { at: { x: 0, y: 0, z }, yaw: 180, fixed: true },
    );
  }

  test("crosses a fixed kerb one foot at a time and swaps the lead foot", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const obstacle = kerb(0.1);
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanStandingTransitions.stepOver(
        motionActionContext(body, { obstacle: "kerb" }, { props: [obstacle] }),
      ),
    );
    const eventTime = (name: string): number => {
      const event = plan.events.find((candidate) => candidate.name === name);
      assert.ok(event, `missing event ${name}`);
      return event.time;
    };
    const leadToeOff = eventTime("leadToeOff");
    const leadContact = eventTime("leadContact");
    const trailToeOff = eventTime("trailToeOff");
    const trailContact = eventTime("trailContact");
    assert.ok(
      leadToeOff < leadContact &&
        leadContact <= trailToeOff &&
        trailToeOff < trailContact,
      "lead foot swings, lands, and only then the trail foot swings and lands",
    );
    assert.equal(plan.ends?.kind, "standing");
    for (const family of ["stand", "walk"] as const)
      assert.equal(
        plan.interrupts[family]?.[0]?.window.start,
        "trailContact",
        `the ${family} cut opens once the trail foot lands`,
      );

    for (const lead of ["left", "right"] as const) {
      const chosen: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanStandingTransitions.stepOver(
          motionActionContext(
            body,
            { obstacle: "kerb", lead },
            { props: [obstacle] },
          ),
        ),
      );
      const read = (name: string): number =>
        chosen.events.find((candidate) => candidate.name === name)!.time;
      const mid: number = (read("leadToeOff") + read("leadContact")) / 2;
      const u: number = mid / chosen.end;
      const planted = chosen.contacts
        .filter(
          ({ kind, support, start, end }) =>
            kind === "plant" &&
            support.kind === "ground" &&
            start <= u &&
            u <= end,
        )
        .map(({ part }) => part);
      assert.ok(
        planted.includes(`${lead === "left" ? "right" : "left"}Foot`),
        `the non-leading foot bears while the ${lead} foot leads`,
      );
      assert.ok(
        !planted.includes(`${lead}Foot`),
        `the chosen ${lead} foot is the one swinging over the kerb`,
      );
    }

    const refused = AutoMovieMotionHumanStandingTransitions.stepOver(
      motionActionContext(
        body,
        { obstacle: "kerb" },
        { props: [kerb(0.1, 1.8)] },
      ),
    );
    const finding = readMotionFinding(refused);
    assert.equal(finding.kind, "reach");
  });
});
