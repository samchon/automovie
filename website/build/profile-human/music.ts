import { SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { inHand, pose, rod, site, stage, stock, type HumanCases } from "./stage";

/** A scored passage, percussion, and the small objects of the close-up acts. */
export function music(cases: HumanCases): void {
  const { act }: typeof SceneBuild = SceneBuild;
  stage(cases, act("conduct", { baton: "baton", meter: "2/4", bars: 1, bpm: 120 }),
    () => [rod("baton", "right", 0.1, 0.012)]);
  stage(cases, act("harp", {
    prop: "harp", duration: 3,
    notes: [
      { pitch: 69, time: 0.5, duration: 0.25, side: "right", digit: "indexTip" },
      { pitch: 72, time: 1, duration: 0.25, side: "left", digit: "indexTip" },
    ],
  }), () => [AutoMovieMotionHumanObject.prop("harp", {
    affordances: [
      site("string69", "bar", { x: -0.24, y: 0, z: 0 }),
      site("string72", "bar", { x: 0.24, y: 0, z: 0 }),
    ],
  }, { ...pose(0, 1.02, 0.34), fixed: true })]);

  stage(cases, act("bowViolin", {
    bow: "bow", violin: "violin", string: "string1", duration: 1.25,
  }), () => [
    inHand("bow", "createViolinBow", "grip"),
    { ...stock("violin", "createViolin", pose(-0.04, 1.24, 0.36)), fixed: true },
  ]);
  function percussion(producer: string): IAutoMovieMotionHumanProp[] {
    return [
      inHand("stick", "createDrumstick", "grip"),
      { ...stock("instrument", producer, pose(-0.22, 0.91, 0.5)), fixed: true },
    ];
  }
  stage(cases, act("cymbalStrike", {
    hand: "right", stick: "stick", cymbal: "instrument",
  }), () => percussion("createCymbal"));
  stage(cases, act("sideDrumStrike", {
    hand: "right", stick: "stick", drum: "instrument",
  }), () => percussion("createSideDrum"));

  stage(cases, act("turnPage", {
    book: "book", side: "right", angle: 180, approach: 0.5, turn: 0.625, recover: 0.375,
  }), () => [{
    ...stock("book", "createBook", pose(-0.28, 1.02, 0.3)),
    tracks: [{ articulation: "hinge", start: 0, duration: 1.5, travel: (): number => 180 }],
  }]);
  stage(cases, act("coinVanishReveal", {
    coin: "chip", side: "right", opening: 0.25, display: 0.5, recover: 0.25,
    open: [{ type: "pose", digit: "middle", flexion: [0, 0, 0] }],
  }), () => [inHand("chip", "createGamingChip", "grip", "left")]);
  const placement = {
    piece: "piece", side: "right", bearing: "base", approach: 0.8, hold: 0.125, recover: 0.6,
    target: { type: "world", transform: pose(-0.21, 1.04, 0.32) },
  } as const;
  stage(cases, act("dealCard", placement), () => [inHand("piece", "createPlayingCard", "grip")]);
  stage(cases, act("countMoney", placement), () => [inHand("piece", "createBanknote", "grip")]);
}
