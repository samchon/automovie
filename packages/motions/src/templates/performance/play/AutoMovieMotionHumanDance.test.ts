import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanDance as Dance } from "./AutoMovieMotionHumanDance";

const MUSIC = { bpm: 120, bars: 1 } as const;

/** What the hands, the head and the face do over the base. */
const workOf = (play: IAutoMovieMotionHumanPlay) => play.binding?.groups?.work ?? [];

const footworkOf = (play: IAutoMovieMotionHumanPlay) => {
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  return base.props.steps;
};

const supportOf = (play: IAutoMovieMotionHumanPlay) => {
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "support");
  return base.props;
};

const feet = (play: IAutoMovieMotionHumanPlay, side: "left" | "right") =>
  (supportOf(play).contacts ?? []).filter(({ effector }) => effector.type === "foot" && effector.side === side);

test("a step and touch lands on each beat and ends with both feet where they were", () => {
  const steps = footworkOf(Dance.partyGroove(MUSIC));
  assert.deepEqual(steps.map(({ side, time }) => [side, time]), [
    ["left", "beat.1"], ["right", "beat.2"], ["right", "beat.3"], ["left", "beat.4"],
  ]);
  for (const side of ["left", "right"] as const) {
    const target = steps.filter((step) => step.side === side).at(-1)?.target;
    assert.ok(target !== undefined && "type" in target && target.type === "proportional");
    assert.equal(Math.abs(target.x?.shares?.shoulderHalfWidth ?? 1), 0);
  }
});

test("fingers snap on two and four", () => {
  const play = Dance.partyGroove({ ...MUSIC, variant: "swaySnap" });
  assert.equal(play.law.base.type, "entered");
  const snaps = workOf(play).flatMap((part) => part.type === "handSequence" && part.props.side === "left" ? [part.props.keys[0]?.time] : []);
  assert.deepEqual(snaps, ["beat.2", "beat.4"]);
});

test("a foot taps with its heel down and its toes down on every beat", () => {
  const work = workOf(Dance.musicHeadBob({ ...MUSIC, foot: { side: "left", degrees: 15 }, finger: { side: "right", degrees: 20 } }));
  const foot = work.find((part) => part.type === "footPlant");
  assert.ok(foot?.type === "footPlant");
  assert.equal(foot.props.point, "heel");
  assert.deepEqual(foot.props.turns?.slice(0, 2), [{ time: "upbeat", rise: 15 }, { time: "beat.1" }]);
  const taps = work.filter((part) => part.type === "add" && part.props.angles.rightIndexProximal?.[0] === 20);
  assert.equal(taps.length, 4);
});

test("a routine by the author replaces the named one", () => {
  const variant = { beats: 1, moves: [], steps: [{ at: 0, side: "right", out: 0 }] } as const;
  for (const dance of [Dance.partyGroove, Dance.clubGroove, Dance.hipHopGroove, Dance.popChoreo])
    assert.deepEqual(footworkOf(dance({ ...MUSIC, variant })).map(({ side, time }) => [side, time]), [
      ["right", "beat.1"], ["right", "beat.2"], ["right", "beat.3"], ["right", "beat.4"],
    ]);
});

test("a cross step goes past the other foot and a wave runs from the shoulder to the fingers", () => {
  const play = Dance.hipHopGroove(MUSIC);
  const cross = footworkOf(play)[0]?.target;
  assert.ok(cross !== undefined && "type" in cross && cross.type === "proportional");
  // The right foot goes to its left, which is +X.
  assert.equal(cross.x?.shares?.shoulderHalfWidth, 1.4);
  const wave = workOf(play).flatMap((part) =>
    part.type === "add" && Object.keys(part.props.angles).some((bone) => ["rightShoulder", "rightUpperArm", "rightHand", "rightIndexProximal"].includes(bone))
      ? [part.props.start] : []);
  assert.deepEqual(wave, ["beat.2.4", "beat.3", "beat.3.3", "beat.3.4"]);
});

test("a disco finger is raised on one and three and down on two and four", () => {
  const arm = workOf(Dance.popChoreo({ ...MUSIC, variant: "disco" })).find((part) => part.type === "reachArm" && part.props.side === "right");
  assert.ok(arm?.type === "reachArm");
  assert.deepEqual(arm.props.stages.map(({ start }) => start), ["beat.1", "beat.2", "beat.3", "beat.4"]);
});

test("a celebration flies twice in a bar with no foot down and turns once on its pivot", () => {
  const play = Dance.celebratoryDance({ ...MUSIC, bars: 2, pivot: "right", hands: "fist" });
  const { flights, keys } = supportOf(play);
  assert.deepEqual(flights?.slice(0, 2), [{ start: "beat.1", end: "beat.1.3" }, { start: "beat.2", end: "beat.2.3" }]);
  assert.equal(flights?.length, 4);
  for (const side of ["left", "right"] as const)
    for (const { start, end } of flights ?? []) {
      assert.ok(feet(play, side).some((contact) => contact.end === start));
      assert.ok(feet(play, side).some((contact) => contact.start === end));
    }
  assert.deepEqual(feet(play, "right").filter(({ kind }) => kind === "pivot").map(({ start, end }) => [start, end]), [
    ["beat.3", "beat.4.2"], ["beat.7", "beat.8.2"],
  ]);
  assert.equal(feet(play, "left").some(({ kind }) => kind === "pivot"), false);
  const last = keys?.at(-1)?.posture;
  assert.ok(typeof last === "object" && "trunk" in last);
  assert.equal(last.trunk?.yaw, 720);
});

test("a Charleston frees the right foot about one and the left one about three", () => {
  const play = Dance.jazzCharleston(MUSIC);
  assert.deepEqual(feet(play, "right").map(({ start, end }) => [start, end]), [["start", "upbeat.2"], ["beat.2", "end"]]);
  assert.deepEqual(feet(play, "left").map(({ start, end }) => [start, end]), [["start", "beat.2.4"], ["beat.4", "end"]]);
});

test("a pirouette keeps one foot down and the head on its spot for the last and the first quarter of each turn", () => {
  const spotTarget = { type: "root", entity: "judge" } as const;
  const play = Dance.balletFundamentals({ figure: "pirouette", turns: 2, spotTarget, lift: 0.03, prepare: 1, duration: 4 });
  const pivots = feet(play, "left").filter(({ kind }) => kind === "pivot");
  assert.deepEqual(pivots.map(({ start, end }) => [start, end]), [["leave1", "land"]]);
  assert.equal(feet(play, "right").some(({ start }) => start === "leave1"), false);
  const looks = workOf(play).flatMap((part) => part.type === "lookAt" ? [part.props] : []);
  assert.deepEqual(looks.map(({ start, end }) => [start, end]), [
    ["leave1", "whip1"], ["home1", "leave2"], ["leave2", "whip2"], ["home2", "land"],
  ]);
  assert.ok(looks.every(({ target }) => target === spotTarget));
  const yaws = (supportOf(play).keys ?? []).flatMap(({ posture }) =>
    typeof posture === "object" && "trunk" in posture && posture.trunk?.yaw !== undefined ? [posture.trunk.yaw] : []);
  // Toward the working leg, the right one.
  assert.deepEqual(yaws, [-90, -270, -360, -450, -630, -720, -720, -720]);
});

test("a figure on the left leg is the mirrored one, and an arabesque takes the asked height", () => {
  const play = Dance.balletFundamentals({ figure: "arabesque", side: "left", extensionDegrees: 90, lift: 0.03, prepare: 1, duration: 3 });
  assert.deepEqual(feet(play, "left").map(({ start }) => start), ["start"]);
  // The foot stood on is set into its position once, clear of the floor.
  assert.deepEqual(feet(play, "right").map(({ start, lift }) => [start, lift]), [["start", undefined], ["supportSet", 0.03]]);
  const top = supportOf(play).keys?.at(-1);
  assert.equal(top?.mirrored, true);
  assert.ok(typeof top.posture === "object" && "right" in top.posture);
  assert.equal(top.posture.right?.hip, -90);
});

test("a phrase goes from the plie to the arabesque in order", () => {
  const play = Dance.balletFundamentals({ figure: "phrase", lift: 0.03, prepare: 1, duration: 12 });
  assert.deepEqual(supportOf(play).keys?.map(({ time }) => time), [
    "start", "sink", "straighten", "rise", "balance", "lower", "load", "leave1", "whip1", "home1", "land", "finish",
    "extend", "poise", "end",
  ]);
});

const PAIR = {
  leader: { performer: "a", action: "act" }, follower: { performer: "b", action: "act" },
  floor: { type: "root", entity: "floor" }, bpm: 90, opening: 1, release: 1,
} as const;

/** Added up over the frames a place is stated in: the turns, and the shares of a foot. */
function chained(target: unknown): { yaw: number; frames: number } {
  let yaw = 0, frames = 0;
  for (let at = target as { type?: string; of?: unknown; yaw?: number }; at.type === "proportional"; at = at.of as typeof at) {
    yaw += at.yaw ?? 0;
    ++frames;
  }
  return { yaw, frames };
}

test("the follower of a waltz mirrors the leader's feet at the same instants", () => {
  const [leader, follower] = Dance.waltz({ ...PAIR, bars: 2 });
  const lead = footworkOf(leader!), follow = footworkOf(follower!);
  assert.deepEqual(lead.map(({ side, time }) => [side, time]), [
    ["left", "beat.1"], ["right", "beat.2"], ["left", "beat.3"], ["right", "beat.4"], ["left", "beat.5"], ["right", "beat.6"],
  ]);
  assert.deepEqual(follow.map(({ time }) => time), lead.map(({ time }) => time));
  assert.ok(follow.every(({ side }, index) => side !== lead[index]!.side));
  // Whoever goes ahead on the first beat of a bar lands on the heel.
  assert.deepEqual(lead.map(({ point }) => point), ["heel", "ball", "ball", "ball", "ball", "ball"]);
  assert.deepEqual(follow.map(({ point }) => point), ["ball", "ball", "ball", "heel", "ball", "ball"]);
});

test("a waltz stands on the balls of the feet on three and flat before one", () => {
  const plants = workOf(Dance.waltz({ ...PAIR, bars: 2 })[0]!).flatMap((part) => part.type === "footPlant" ? [part.props] : []);
  assert.deepEqual(plants[0]?.turns, [{ time: "beat.2" }, { time: "beat.2.3", rise: 25 }, { time: "beat.3", rise: 25 }, { time: "beat.3.3" }]);
  assert.equal(plants[0]?.side, "right");
});

test("an underarm turn goes once round to the right under hands above the crown, with the eyes back first", () => {
  const [leader, follower] = Dance.waltz({ ...PAIR, bars: 4, figures: ["basic", "underarmTurn"] });
  const turning = footworkOf(follower!).filter(({ time }) => Number(time.split(".")[1]) > 6);
  assert.deepEqual(turning.slice(0, 5).map(({ target }) => chained(target).yaw), [120, 60, 0, -60, -120]);
  // The foot that landed a step short closes when the music is over.
  const closing = footworkOf(follower!).at(-1);
  assert.deepEqual([closing?.side, closing?.time], ["right", "end"]);
  for (const play of [leader!, follower!]) {
    const link = workOf(play).find((part) => part.type === "meetingLink");
    assert.ok(link?.type === "meetingLink");
    const grips = link.props.holds.filter(({ kind }) => kind === "grip");
    assert.deepEqual(grips.map(({ start, end }) => [start, end]), [["upbeat", "beat.6.3"], ["beat.6.3", "release"]]);
    const raised = grips[1]?.at;
    assert.ok(raised?.type === "proportional" && raised.of.type === "site");
    assert.equal(raised.of.site, "crown");
    assert.deepEqual(link.props.holds.filter(({ kind }) => kind === "bear").map(({ end }) => end), ["beat.6.3"]);
  }
  const looks = workOf(follower!).flatMap((part) => part.type === "lookAt" ? [[part.props.start, part.props.end]] : []);
  assert.deepEqual(looks, [["beat.6.3", "beat.7"], ["beat.11", "beat.12"]]);
});

test("a salsa rests on four and eight, and a crossbody lead leaves the couple turned half round", () => {
  const [leader, follower] = Dance.salsa({ ...PAIR, bars: 4, figures: ["crossbodyLead", "basic"] });
  for (const play of [leader!, follower!])
    assert.equal(footworkOf(play).some(({ time }) => ["beat.4", "beat.8", "beat.12", "beat.16"].includes(time)), false);
  const after = (play: IAutoMovieMotionHumanPlay) => chained(footworkOf(play).find(({ time }) => time === "beat.9")?.target);
  assert.equal(after(leader!).yaw, 180);
  assert.equal(after(follower!).yaw, 360);
});

test("a figure that no longer fits is left out, and a leader alone holds an empty frame", () => {
  const plays = Dance.salsa({ leader: PAIR.leader, floor: PAIR.floor, bpm: 180, opening: 1, release: 1, bars: 3 });
  assert.equal(plays.length, 1);
  assert.ok(footworkOf(plays[0]!).every(({ time }) => Number(time.split(".")[1]) <= 8));
  assert.equal(workOf(plays[0]!).filter((part) => part.type === "reachArm").length, 2);
  assert.equal(workOf(plays[0]!).some((part) => part.type === "meetingLink"), false);
});

test("a slow dance turns both by equal steps and keeps the weight on the same side of the room", () => {
  const { leader: first, follower: second, ...music } = PAIR;
  const [one, other] = Dance.slowDanceSway({ ...music, first, second, bars: 2, holdStyle: "waistNeck", turnDegrees: 80 });
  assert.deepEqual(footworkOf(one).map(({ side, time, target }) => [side, time, chained(target).yaw]), [
    ["left", "beat.1", 20], ["right", "beat.3", 40], ["left", "beat.5", 60], ["right", "beat.7", 80], ["left", "end", 80],
  ]);
  assert.deepEqual(footworkOf(other).map(({ side, time, target }) => [side, time, chained(target).yaw]), [
    ["right", "beat.1", 200], ["left", "beat.3", 220], ["right", "beat.5", 240], ["left", "beat.7", 260], ["right", "end", 260],
  ]);
  const azimuths = [one, other].map((play) => workOf(play).flatMap((part) =>
    part.type === "trunkLean" && part.props.toward?.type === "heading" ? [part.props.toward.azimuth] : []));
  assert.deepEqual(azimuths, [[90, -90, 90, -90], [-90, 90, -90, 90]]);
});

test("an author's style replaces the one of a dance for two", () => {
  const { leader: first, follower: second, ...music } = PAIR;
  const lifts = [
    Dance.waltz({ ...PAIR, bars: 2, style: { ...Dance.STYLES.waltz, lift: 0.05 } }),
    Dance.slowDanceSway({ ...music, first, second, bars: 1, holdStyle: "waistNeck", turnDegrees: 40, style: { ...Dance.SLOW_DANCE, lift: 0.05 } }),
  ].flat().map((play) => {
    const base = play.binding?.operands?.support;
    return base?.type === "footwork" ? base.props.lift : undefined;
  });
  assert.deepEqual(lifts, Array.from({ length: 4 }, () => ({ stature: 0.05 })));
});

test("a slow dance without a turn leaves the feet, and only the second one comes close", () => {
  const { leader: first, follower: second, ...music } = PAIR;
  const [one, other] = Dance.slowDanceSway({ ...music, first, second, bars: 2, holdStyle: "closeClasp", cheekProximity: true });
  assert.equal(footworkOf(one).length + footworkOf(other).length, 0);
  for (const type of ["trunkHead", "nestle"] as const)
    assert.deepEqual([one, other].map((play) => workOf(play).some((part) => part.type === type)), [false, true]);
  for (const play of [one, other]) {
    const link = workOf(play).find((part) => part.type === "meetingLink");
    assert.ok(link?.type === "meetingLink");
    assert.deepEqual(link.props.holds.map(({ kind, at }) => [kind, at !== undefined]), [["bear", false], ["grip", true]]);
  }
});
