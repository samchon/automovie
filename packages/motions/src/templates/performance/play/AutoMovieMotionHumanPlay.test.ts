import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPlay as Play } from "./AutoMovieMotionHumanPlay";

test("three pumps keep the fist until the selected sign opens and holds", () => {
  const curled = { flexion: [40, 60, 30] } as const;
  const straight = { flexion: [0, 0, 0] } as const;
  const fist = { thumb: curled, index: curled, middle: curled, ring: curled, little: curled };
  const round = Play.rockPaperScissors({
    side: "right", sign: "scissors", beat: 0.4, rise: 0.15, hold: 1,
    recover: 0.5, flexion: 60, pump: 25, fist,
    signs: {
      rock: fist,
      scissors: { ...fist, index: straight, middle: straight },
      paper: { thumb: straight, index: straight, middle: straight, ring: straight, little: straight },
    },
  });
  assert.deepEqual(round.binding?.timing?.phases.map((phase) => phase.name), [
    "ready", "pump1", "pump1Peak", "pump2", "pump2Peak", "pump3", "pump3Peak",
    "show", "reveal", "relax",
  ]);
  const hand = round.binding?.groups?.round?.[1];
  assert.ok(hand?.type === "handSequence");
  const keys = hand.props.keys;
  assert.deepEqual(keys.map((key) => key.time), ["pump1", "show", "reveal", "relax"]);
  assert.deepEqual(keys[2]?.digits, keys[3]?.digits);
  assert.deepEqual(keys[2]?.digits[1], { type: "pose", digit: "index", ...straight });
  assert.deepEqual(keys[2]?.digits[3], { type: "pose", digit: "ring", ...curled });
});

test("a round without authored fingers shows the usual signs out of a closed fist", () => {
  const shown = (sign: Play.Sign) => {
    const hand = Play.rockPaperScissors({
      side: "left", sign, beat: 0.4, rise: 0.15, hold: 1, recover: 0.5, flexion: 60, pump: 25,
    }).binding?.groups?.round?.[1];
    assert.ok(hand?.type === "handSequence");
    return hand.props.keys.map(({ digits }) => digits.map((digit) => digit.type === "pose" ? digit.flexion[0] > 45 : undefined));
  };
  const [ready, , rock] = shown("rock");
  assert.deepEqual(ready, [false, true, true, true, true]);
  assert.deepEqual(rock, ready);
  assert.deepEqual(shown("paper")[2], [false, false, false, false, false]);
  assert.deepEqual(shown("scissors")[2], [false, false, false, true, true]);
});

const site = (entity: string, name: string) => ({ type: "site", entity, site: name }) as const;
const work = (play: ReturnType<typeof Play.boardGameMove>) => play.binding?.groups?.contact ?? [];
const names = (play: ReturnType<typeof Play.boardGameMove>) => play.binding?.timing?.phases.map(({ name }) => name);

test("a capture clears the square before the move and the same hand goes on to the clock", () => {
  const play = Play.boardGameMove({
    type: "piece", hand: "left", piece: "pawn", from: site("board", "e2"), to: site("board", "d3"), lift: 0.08,
    captured: { piece: "taken", aside: site("table", "side") },
    clock: { prop: "clock", button: "leftButton", digit: "indexPad", travel: 0.006, reach: 0.4, dwell: 0.1, gap: 0.1, withdraw: 0.5 },
    seconds: { lift: 0.3, carry: 0.4, withdraw: 0.4 },
  });
  const instants = names(play) ?? [];
  const marks = ["capturedPlaced", "pieceTaken", "pieceLifted", "pieceOver", "piecePlaced", "clock1"].map((name) => instants.indexOf(name));
  assert.ok(marks.every((mark, i) => mark > (marks[i - 1] ?? -1)));
  const grips = work(play).flatMap((part) => part.type === "gripOn" ? [part.props] : []);
  // The hand opens over the board and goes back only from the clock.
  assert.deepEqual(grips.map(({ back }) => back), [undefined, undefined]);
  const lifts = grips[1]?.stages?.flatMap((stage) =>
    stage.type === "goal" && stage.goal.target.type === "offset" ? [[stage.goal.target.of, stage.goal.target.transform.position.y]] : []);
  assert.deepEqual(lifts, [[site("board", "e2"), 0.08], [site("board", "d3"), 0.08]]);
  const presses = work(play).flatMap((part) => part.type === "pressSites" ? [part.props] : []);
  assert.deepEqual(presses.map(({ side, contacts }) => [side, contacts.map(({ drive }) => drive)]), [["left", ["leftButton"]]]);
});

test("every die leaves the hand at one instant after the shakes", () => {
  const velocity = { x: 0, y: 0.2, z: 0.8 };
  const play = Play.boardGameMove({ type: "dice", hand: "right", dice: [{ prop: "one", velocity }, { prop: "two", velocity }], ...Play.DICE });
  // The clock keeps the name `start` for itself, so the raise of the hand is the opening.
  assert.deepEqual(names(play), ["opening", "shake", "shaken", "rolled", "followed"]);
  const launches = work(play).flatMap((part) => part.type === "custodyLaunch" ? [[part.props.prop, part.props.time]] : []);
  assert.deepEqual(launches, [["one", "rolled"], ["two", "rolled"]]);
});

test("a riffle opens the deck once for each time and closes it again", () => {
  const play = Play.shuffleAndFanCards({ type: "riffle", deck: "deck", ...Play.SHUFFLES.riffle });
  const drives = work(play).flatMap((part) => part.type === "drive" ? [part.props] : []);
  assert.deepEqual(drives.map(({ articulation, keys }) => [articulation, keys.map(({ travel }) => travel)]), [
    ["cut", [0, 0.07, 0.07, 0, 0.07, 0.07, 0]],
  ]);
});

test("a hand of cards without a draw is fanned, looked at and lowered", () => {
  const seconds = { raise: 0.7, reach: 0.5, spread: 0.5, leave: 0.4, think: 1, lower: 0.6 };
  const at = { ahead: 0.9, y: { x: 0, y: -1, z: 0 }, z: { x: -1, y: 0, z: 0 } };
  const play = Play.shuffleAndFanCards({ type: "fan", cards: "cards", holds: "right", at, spread: 25, seconds });
  assert.deepEqual(names(play)?.slice(1), ["shown", "outerHeld", "fanned", "thinking", "lowered"]);
  assert.equal(work(play).some((part) => part.type === "gripOn" && part.props.take !== false), false);
});
