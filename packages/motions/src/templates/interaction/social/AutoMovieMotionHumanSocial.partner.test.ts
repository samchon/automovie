import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { AutoMovieHumanBodyAnatomy, AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanParameters,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionTargetPerson,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanSocial,
  AutoMovieMotionHumanStageFight,
  AutoMovieMotionHumanVerdicts,
} from "../../../index";
import { f1 } from "../../../executable/population/human-parameters/internal/f1";
import { m1 } from "../../../executable/population/human-parameters/internal/m1";

/** Seconds one two-person take may take to plan. */
const PLAN: number = 300_000;

/** The counterexample search's sampling rate over the contact, hertz. */
const SEARCH: number = 240;

/** How far the turning partner carries the touched region, metres, at least. */
const CARRIED: number = 0.02;

/**
 * Where the partner placed `apart` metres along +Z looks: 1.5 m away, 110
 * degrees off its heading toward -Z. The gaze shares leave the eyes at most 15
 * degrees off the head and give the head and neck up to 60 before the trunk
 * joins, up to 40
 * (`HUMAN_GAZE_EYES`, `HUMAN_GAZE_HEAD`, `HUMAN_GAZE_TRUNK`), so a turn within
 * 75 degrees keeps the trunk and both shoulders still; 110 degrees turns the
 * trunk 35. It lies outside the 120-degree field ahead, so the look is cued by
 * sight (`IAutoMovieMotionHumanLook`).
 */
function turned(apart: number): IAutoMovieVector3 {
  return {
    x: 1.5 * Math.sin((110 * Math.PI) / 180),
    y: 1.5,
    z: apart - 1.5 * Math.cos((110 * Math.PI) / 180),
  };
}

/** A published scene body on the motion rig, as the gallery builds it. */
function sceneBody(parameters: IAutoMovieHumanParameters, id: string, mass: number): IAutoMovieMotionHumanBody {
  const canonical = AutoMovieHumanCanonicalBody.prepare(parameters, { id, mass });
  return AutoMovieMotionHumanBody.create(
    canonical.skeleton,
    canonical.profile,
    canonical.anthropometry,
    AutoMovieHumanBodyAnatomy.sexOf(parameters),
  );
}

/** One partner touch row and what it lands. */
interface IRow {
  /** The action key. */
  name: string;

  /** Play the row on the partner's region. */
  play: (chain: AutoMovieMotionHumanChain, target: IAutoMovieMotionTargetPerson) => AutoMovieMotionHumanChain;

  /** The touched region. */
  region: AutoMovieHumanoidRegion;

  /** The hand the row names; the nearer hand is read when absent. */
  hand?: AutoMovieHumanSide;

  /** The hand surfaces it lands with; the one nearest the region is read. */
  surfaces: readonly IAutoMovieMotionHumanHand.Surface[];

  /** The hand's shape. */
  shape: IAutoMovieMotionHumanHand.Shape;

  /** Whether the hand rests still on the region from `ready` to `relax`. */
  still: boolean;

  /**
   * Metres between the facing performers, as the row's reference stages them:
   * 0.45 for the social touches, as the touch law's own two-person take, and
   * 0.6 for the stage-fight rows, as the stage slap stages the same m1 and f1
   * bodies.
   */
  apart: number;
}

const ROWS: readonly IRow[] = [
  {
    name: "shoulderPat",
    play: (chain, target) => chain.play({ name: "shoulderPat", template: AutoMovieMotionHumanSocial.shoulderPat, params: { target } }),
    region: "shoulderLeft",
    surfaces: ["palm"],
    shape: "flat",
    still: false,
    apart: 0.45,
  },
  {
    name: "comfort",
    play: (chain, target) => chain.play({ name: "comfort", template: AutoMovieMotionHumanSocial.comfort, params: { target, hand: "right" } }),
    region: "upperArmLeft",
    hand: "right",
    surfaces: ["palm"],
    shape: "flat",
    still: true,
    apart: 0.45,
  },
  {
    name: "firmPress",
    play: (chain, target) => chain.play({ name: "firmPress", template: AutoMovieMotionHumanSocial.firmPress, params: { target, hand: "right" } }),
    region: "shoulderLeft",
    hand: "right",
    surfaces: ["palm"],
    shape: "flat",
    still: true,
    apart: 0.45,
  },
  {
    name: "flickOff",
    play: (chain, target) => chain.play({ name: "flickOff", template: AutoMovieMotionHumanSocial.flickOff, params: { target } }),
    region: "shoulderLeft",
    surfaces: ["indexTip", "middleTip", "ringTip", "littleTip"],
    shape: "flat",
    still: false,
    apart: 0.45,
  },
  {
    name: "slap",
    play: (chain, target) => chain.play({ name: "slap", template: AutoMovieMotionHumanStageFight.slap, params: { target, hand: "right" } }),
    region: "cheekLeft",
    hand: "right",
    surfaces: ["palm"],
    shape: "flat",
    still: false,
    apart: 0.6,
  },
  {
    name: "backhand",
    play: (chain, target) => chain.play({ name: "backhand", template: AutoMovieMotionHumanStageFight.backhand, params: { target, hand: "right" } }),
    region: "cheekRight",
    hand: "right",
    surfaces: ["handBack"],
    shape: "relaxed",
    still: false,
    apart: 0.6,
  },
  {
    name: "poke",
    play: (chain, target) => chain.play({ name: "poke", template: AutoMovieMotionHumanStageFight.poke, params: { target, hand: "right", count: 1 } }),
    region: "chestLeft",
    hand: "right",
    surfaces: ["indexTip"],
    shape: "flat",
    still: false,
    apart: 0.6,
  },
  {
    name: "shove",
    play: (chain, target) => chain.play({ name: "shove", template: AutoMovieMotionHumanStageFight.shove, params: { target, hand: "right", hold: 0 } }),
    region: "sternum",
    hand: "right",
    surfaces: ["palm"],
    shape: "flat",
    still: true,
    apart: 0.6,
  },
];

/**
 * The social and stage-fight partner touches land on a partner who turns
 * during them, on the gallery's own scene bodies.
 *
 * `a`, the gallery's m1 body, faces `b`, its f1 body, as far apart as the
 * row's reference stages them (`IRow.apart`); after a 0.4 s stand `a` performs
 * one row while `b`, cued by sight, turns eyes, head and trunk 110 degrees
 * aside and holds the look to 3 s. Each row fixes its hand part over the touch
 * law (a palm, the fingertips, the back of the hand or the forefinger's tip).
 *
 * Scenarios, one take per row:
 *
 * 1. The premise: between the row's start and its `relax`, the partner's turn
 *    carries the touched region at least 2 cm through the world, so the hand
 *    lands on a moving site.
 * 2. The take plans without findings. At `ready` the row's hand surface lies
 *    within the 5-mm site bound of the displayed region point; without a named
 *    hand, the nearer hand is read.
 * 3. A row whose hand rests still keeps that bound at 240 Hz from `ready` to
 *    `relax`, and slides no more than the 5-mm slip bound in the frame of the
 *    region's bone as the partner turns.
 * 4. The displayed bodies, searched at 240 Hz over the whole take, keep within
 *    one skin width of each other (`AutoMovieMotionHumanVerdicts.partner`).
 *
 * The 240 Hz samples search for counterexamples between frames; they do not
 * certify the whole interval.
 */
describe("partner touch rows on a turning partner", () => {
  const actor: IAutoMovieMotionHumanBody = sceneBody(m1, "m1", 75);
  const partner: IAutoMovieMotionHumanBody = sceneBody(f1, "f1", 63);

  test.each(ROWS.map((row: IRow): [string, IRow] => [row.name, row]))(
    "%s lands on the turning partner and keeps clear of the body",
    { timeout: PLAN },
    (_name: string, row: IRow) => {
      const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
        seed: `partner-touch-${row.name}`,
        performers: [
          { subject: "a", body: actor, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } },
          { subject: "b", body: partner, at: { x: 0, y: 0, z: row.apart }, yaw: 180, proficiency: { type: "level", level: "trained" } },
        ],
        props: [],
        composition: row.play(
          AutoMovieMotionHumanChain.subject("a")
            .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.4 } }),
          { kind: "person", subject: "b", region: row.region },
        )
          .with(
            AutoMovieMotionHumanChain.subject("b")
              .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.4 } })
              .play({
                name: "look",
                template: AutoMovieMotionHumanEveryday.look,
                params: {
                  target: { kind: "point", at: turned(row.apart), frame: "world" },
                  recruit: "trunk",
                  cue: "seen",
                  duration: 3,
                },
              }),
          ).node,
      });
      assert.deepEqual(take.errors, [], `${row.name} plans without findings`);
      const segment: IAutoMovieMotionHumanSegment = take.segments("a").find(
        (item: IAutoMovieMotionHumanSegment): boolean => item.name === row.name,
      )!;
      const at = (name: string): number => {
        const event: IAutoMovieMotionEvent | undefined = segment.motion.events.find(
          (item: IAutoMovieMotionEvent): boolean => item.name === name,
        );
        assert.ok(event !== undefined, `${row.name} publishes ${name}`);
        return segment.offset + event.time;
      };
      const ready: number = at("ready");
      const relax: number = at("relax");
      assert.ok(ready < relax, `${row.name} arrives before it leaves`);

      const frame = partner.surfaces.regions[row.region];
      const site = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame);
      const touched = take.preparePerformer("b").prepareBones([frame.bone]);
      const bone = (time: number): IAutoMovieResolvedBone => touched(time)[AutoMovieCoreBoneIndex[frame.bone]]!;
      const region = (time: number): IAutoMovieVector3 => site(bone(time));
      assert.ok(
        AutoMovieCoreVector3.distance(region(segment.entryTime), region(relax)) >= CARRIED,
        `${row.name}: the partner's turn carries the region ${AutoMovieCoreVector3.distance(region(segment.entryTime), region(relax))} m`,
      );

      const readers = (side: AutoMovieHumanSide) => row.surfaces.map(
        (surface: IAutoMovieMotionHumanHand.Surface) =>
          AutoMovieMotionHumanHandFrame.prepareAt(take, "a", side, surface, row.shape),
      );
      const hands: Record<AutoMovieHumanSide, ReturnType<typeof readers>> = {
        left: readers("left"),
        right: readers("right"),
      };
      const reached = (side: AutoMovieHumanSide, time: number): IAutoMovieVector3 => {
        const target: IAutoMovieVector3 = region(time);
        return hands[side]
          .map((read) => read(time).point)
          .reduce((best: IAutoMovieVector3, point: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieCoreVector3.distance(point, target) < AutoMovieCoreVector3.distance(best, target) ? point : best);
      };
      const side: AutoMovieHumanSide = row.hand ??
        (AutoMovieCoreVector3.distance(reached("left", ready), region(ready)) <
          AutoMovieCoreVector3.distance(reached("right", ready), region(ready)) ? "left" : "right");

      const times: number[] = [ready];
      if (row.still)
        for (let k: number = Math.ceil(ready * SEARCH); k / SEARCH < relax; ++k)
          if (k / SEARCH > ready) times.push(k / SEARCH);
      if (row.still) times.push(relax);
      let settled: IAutoMovieVector3 | undefined;
      for (const time of times) {
        const gap: number = AutoMovieCoreVector3.distance(reached(side, time), region(time));
        assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE,
          `${row.name}: the ${side} hand is ${(gap * 1000).toFixed(1)} mm off ${row.region} at ${time} s`);
        const held: IAutoMovieResolvedBone = bone(time);
        const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(held.worldRotation),
          AutoMovieCoreVector3.subtract(reached(side, time), held.worldPosition),
        );
        settled ??= local;
        const slip: number = AutoMovieCoreVector3.distance(local, settled);
        assert.ok(slip <= AutoMovieCoreFilmTolerance.SLIP,
          `${row.name}: the ${side} hand slips ${(slip * 1000).toFixed(1)} mm on ${row.region} at ${time} s`);
      }

      const checked = AutoMovieMotionHumanVerdicts.partner({
        end: take.end,
        bones: (subject: string) => take.bones(subject),
        segments: (subject: string) => take.segments(subject).map(
          ({ name, entryTime, offset, end, motion }: IAutoMovieMotionHumanSegment) =>
            ({ name, entryTime, offset, end, plan: motion }),
        ),
      }, { subject: "a", body: actor }, { subject: "b", body: partner }, SEARCH);
      assert.ok(checked.success);
      assert.ok(checked.value.worst.value <= AutoMovieCoreFilmTolerance.SELF,
        `${row.name}: ${JSON.stringify(checked.value.worst)}`);
    },
  );
});
