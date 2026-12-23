import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPlay as Play } from "./AutoMovieMotionHumanPlay";

const site = (entity: string, name: string) => ({ type: "site", entity, site: name }) as const;
const work = (play: IAutoMovieMotionHumanPlay) => Object.values(play.binding?.groups ?? {}).flat();
const phases = (play: IAutoMovieMotionHumanPlay) => {
  const timing = play.binding?.timing;
  assert.ok(timing !== undefined && "phases" in timing);
  return timing.phases;
};
const names = (play: IAutoMovieMotionHumanPlay) => phases(play).map(({ name }) => name);
const looks = (play: IAutoMovieMotionHumanPlay) => work(play).flatMap((part) => part.type === "lookAt" ? [part.props.target] : []);

const SQUARED = {
  deck: "deck", holds: { left: { site: "leftHalf", along: 0.02 }, right: { site: "rightHalf", along: -0.02 } },
  rest: site("table", "rest"), above: site("table", "above"), edge: site("table", "edge"), taps: 2,
  seconds: { reach: 0.7, turn: 0.5, tap: 0.15, withdraw: 0.6 },
} as const satisfies Play.ISquareDeck;

test("the fist comes down as often as the author says and each way has its own seconds", () => {
  const round = Play.rockPaperScissors({
    ...Play.SIGN_ROUND, side: "right", sign: "paper", pumps: 2, seconds: { ...Play.SIGN_ROUND.seconds, down: 0.15, up: 0.35 },
  });
  assert.deepEqual(names(round), ["prepare", "shake", "pump1", "pump1Up", "pump2", "pump2Up", "reveal", "revealLeave"]);
  assert.deepEqual(phases(round).map(({ length }) => length), [0.6, 0.15, 0.35, 0.15, 0.35, 0.3, 1, 0.6]);
  const arm = work(round).find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm" && arm.props.side === "right");
  const heights = arm.props.stages.map((stage) => stage.type === "goal" && stage.goal.target.type === "proportional" ? stage.goal.target.y?.shares?.forearm : undefined);
  assert.deepEqual(heights, [0.1, -0.4, 0.1, -0.4, 0.1, -0.4]);
});

test("the player's own fingers replace the usual ones in the fist and in the sign", () => {
  const fist = [{ type: "pose", digit: "index", flexion: [40, 60, 30] }] as const;
  const scissors = [{ type: "pose", digit: "index", flexion: [0, 0, 0] }] as const;
  const shown = (own: Pick<Play.IRockPaperScissors, "fist" | "signs">) => {
    const hand = work(Play.rockPaperScissors({ ...Play.SIGN_ROUND, ...own, side: "right", sign: "scissors" })).find((part) => part.type === "handSequence");
    assert.ok(hand?.type === "handSequence");
    return ["shake", "reveal", "revealLeave"].map((time) => hand.props.keys.find((key) => key.time === time)?.digits);
  };
  assert.deepEqual(shown({ fist, signs: { scissors } }), [fist, scissors, scissors]);
  const [closed, opened] = shown({});
  const bent = (digits: typeof closed) => digits?.map((digit) => digit.type === "pose" ? digit.flexion[0] > 45 : undefined);
  assert.deepEqual(bent(closed), [false, true, true, true, true]);
  assert.deepEqual(bent(opened), [false, false, false, true, true]);
});

test("a gesture takes over from the way back only when the author gives it the seconds", () => {
  const round = { ...Play.SIGN_ROUND, side: "left", sign: "rock" } as const;
  assert.equal(Play.rockPaperScissors(round).binding?.interrupts, undefined);
  assert.deepEqual(Play.rockPaperScissors({ ...round, blend: 0.2 }).binding?.interrupts?.gesture, [
    { window: { start: "revealLeave", end: 1 }, kind: "inertialize", entry: 0, blend: 0.2 },
  ]);
});

test("a capture clears the square before the move and the same hand goes on to the clock", () => {
  const play = Play.movePiece({
    hand: "left", piece: "pawn", from: site("board", "e2"), to: site("board", "d3"), lift: 0.08,
    captured: { piece: "taken", aside: site("table", "side") },
    clock: { prop: "clock", button: "leftButton", digit: "indexPad", travel: 0.006, reach: 0.4, dwell: 0.1, gap: 0.1, withdraw: 0.5 },
    seconds: { lift: 0.3, carry: 0.4, withdraw: 0.4 },
  });
  const instants = names(play);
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

test("a move without a capture and a clock has neither, and the hand goes back from the square", () => {
  const play = Play.movePiece({
    hand: "right", piece: "pawn", from: site("board", "e2"), to: site("board", "e4"), lift: 0.08, seconds: { lift: 0.3, carry: 0.4, withdraw: 0.4 },
  });
  assert.equal(names(play).some((name) => /^(captured|clock)/.test(name)), false);
  const grips = work(play).flatMap((part) => part.type === "gripOn" ? [part.props.back] : []);
  assert.deepEqual(grips, ["end"]);
});

test("every die leaves the hand at one instant after the shakes", () => {
  const velocity = { x: 0, y: 0.2, z: 0.8 };
  const play = Play.rollDice({ hand: "right", dice: [{ prop: "one", velocity }, { prop: "two", velocity }], ...Play.DICE });
  // The clock keeps the name `start` for itself, so the raise of the hand is the opening.
  assert.deepEqual(names(play), ["opening", "shake", "shaken", "rolled", "followed"]);
  const launches = work(play).flatMap((part) => part.type === "custodyLaunch" ? [[part.props.prop, part.props.time]] : []);
  assert.deepEqual(launches, [["one", "rolled"], ["two", "rolled"]]);
});

test("a riffle opens the deck once for each time while each thumb goes down with its own corner", () => {
  const corners = { upper: { up: site("deck", "a"), down: site("deck", "b") }, lower: { up: site("deck", "c"), down: site("deck", "d") } };
  for (const draws of ["left", "right"] as const) {
    const parts = work(Play.riffleShuffle({ deck: "deck", draws, corners, ...Play.SHUFFLES.riffle }));
    const drives = parts.flatMap((part) => part.type === "drive" ? [[part.props.articulation, part.props.keys.map(({ travel }) => travel)]] : []);
    assert.deepEqual(drives, [["cut", [0, 0.07, 0.07, 0, 0.07, 0.07, 0]]]);
    const grips = new Map(parts.flatMap((part) => part.type === "gripOn" && "site" in part.props.target ? [[part.props.target.site, part.props.side]] : []));
    assert.equal(grips.get("rightHalf"), draws);
    assert.notEqual(grips.get("leftHalf"), draws);
    const thumbs = parts.flatMap((part) => part.type === "handSequence" ? [part.props] : []);
    assert.deepEqual(thumbs.map(({ side, keys }) => [side === draws, keys.flatMap(({ digits }) => digits.map((digit) =>
      digit.type === "contact" && digit.target.type === "site" ? digit.target.site : undefined))]), [[true, ["a", "b", "a", "b"]], [false, ["c", "d", "c", "d"]]]);
  }
});

test("each packet is drawn by its own length while the other hand holds the deck", () => {
  const at = { ahead: 0.9, y: { x: -1, y: 0, z: 0 }, z: { x: 0, y: 0, z: 1 } };
  const parts = work(Play.overhandShuffle({ deck: "deck", hand: "left", at, packets: [0.05, 0.03], seconds: Play.SHUFFLES.overhand.seconds }));
  const cut = parts.find((part) => part.type === "drive");
  assert.ok(cut?.type === "drive");
  const travels = cut.props.keys.map(({ travel }) => travel);
  assert.deepEqual(travels.filter((travel, i) => travel !== travels[i - 1]), [0, 0.05, 0, 0.03, 0]);
  const arm = parts.find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm" && arm.props.side === "right");
});

test("the eyes go where the author sends them and stay free without a word", () => {
  const across = { type: "world", transform: { position: { x: 0, y: 1.2, z: 1.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;
  const corners = { upper: { up: site("deck", "a"), down: site("deck", "b") }, lower: { up: site("deck", "c"), down: site("deck", "d") } };
  const at = { ahead: 0.9, y: { x: -1, y: 0, z: 0 }, z: { x: 0, y: 0, z: 1 } };
  const move = {
    hand: "right", piece: "pawn", from: site("board", "e2"), to: site("board", "e4"), lift: 0.08, seconds: { lift: 0.3, carry: 0.4, withdraw: 0.4 },
  } as const;
  const plays = (own: { readonly body?: Play.IPieceMove["body"] }) => [
    Play.movePiece({ ...move, ...own }), Play.riffleShuffle({ deck: "deck", draws: "left", corners, ...Play.SHUFFLES.riffle, ...own }),
    Play.overhandShuffle({ deck: "deck", hand: "left", at, ...Play.SHUFFLES.overhand, ...own }), Play.squareDeck({ ...SQUARED, ...own }),
  ];
  assert.deepEqual(plays({}).map(looks), [[], [], [], []]);
  assert.deepEqual(plays({ body: { gaze: { target: across, recruit: "head" } } }).map(looks), [[across], [across], [across], [across]]);
});

test("a deck is tapped as often as the author says and comes back to where it lay", () => {
  const { rest, above, edge } = SQUARED;
  const share = work(Play.squareDeck(SQUARED)).find((part) => part.type === "custodyShare");
  assert.ok(share?.type === "custodyShare");
  assert.deepEqual(share.props.path.map(({ time, pose }) => [time, pose]), [
    ["taken", rest], ["turned", above], ["tap1", edge], ["tap1Up", above], ["tap2", edge], ["tap2Up", above], ["laid", rest],
  ]);
});

test("whoever sits across takes the same deck by its other halves", () => {
  const { left, right } = SQUARED.holds;
  const share = work(Play.squareDeck({ ...SQUARED, holds: { left: right, right: left } })).find((part) => part.type === "custodyShare");
  assert.ok(share?.type === "custodyShare");
  assert.deepEqual(share.props.holders.map((holder) => [holder.side, holder.site, holder.along]), [["left", "rightHalf", -0.02], ["right", "leftHalf", 0.02]]);
});

test("a hand of cards without a draw is fanned, looked at and lowered", () => {
  const seconds = { raise: 0.7, reach: 0.5, spread: 0.5, leave: 0.4, think: 1, lower: 0.6 };
  const at = { ahead: 0.9, y: { x: 0, y: -1, z: 0 }, z: { x: -1, y: 0, z: 0 } };
  const play = Play.fanCards({ cards: "cards", holds: "right", at, spread: 25, seconds });
  assert.deepEqual(names(play).slice(1), ["shown", "outerHeld", "fanned", "thinking", "lowered"]);
  assert.equal(work(play).some((part) => part.type === "gripOn" && part.props.take !== false), false);
});
