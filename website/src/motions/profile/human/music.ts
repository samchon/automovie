import { SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { PROFILE_SPECIMENS } from "../profileSpecimens";
import { inHand, pose, rigProp, site, stage, stock, type HumanCases } from "./stage";

/** A scored passage, percussion, and the small objects of the close-up acts. */
export function music(cases: HumanCases): void {
  const { act }: typeof SceneBuild = SceneBuild;
  stage(cases, act("conduct", {
    baton: "baton",
    meter: "2/4",
    bars: 1,
    bpm: 120,
    frame: {
      left: { type: "world", transform: pose(0.18, 1.25, 0.45) },
      right: { type: "world", transform: pose(-0.18, 1.25, 0.45) },
    },
    size: 0.24,
    rise: 0.08,
    lead: 0.25,
    down: { inward: 0, up: -0.6 },
    up: { inward: 0, up: 0.6 },
  }),
    () => [inHand("baton", "createCraftTool", "grip", "right", { kind: "baton" })]);
  // @todo The floor harp of the archetypes is played seated, its box on a
  //   shoulder. Its staging comes with the published cases of `motions`.
  stage(cases, act("harp", {
    prop: "harp", duration: 3,
    notes: [
      { pitch: 69, time: 0.5, duration: 0.25, side: "right", digit: "indexTip" },
      { pitch: 72, time: 1, duration: 0.25, side: "left", digit: "indexTip" },
    ],
  }), () => [rigProp("harp", pose(0, 1.02, 0.34), [
    site("string69", "bar", { x: -0.24, y: 0, z: 0 }),
    site("string72", "bar", { x: 0.24, y: 0, z: 0 }),
  ], [], { fixed: true })]);

  stage(cases, act("bowViolin", {
    bow: "bow",
    violin: "violin",
    string: "string1",
    direction: "down",
    tilt: 15,
    sounding: 0,
    travel: [0.15, 0.85],
    clearance: 0.04,
    approach: 0.4,
    lower: 0.25,
    duration: 1.25,
    recover: 0.35,
  }), () => [
    inHand("bow", "createViolinBow", "grip", "right", PROFILE_SPECIMENS.violinBow),
    { ...stock("violin", "createViolin", pose(-0.04, 1.24, 0.36), PROFILE_SPECIMENS.violin), fixed: true },
  ]);
  function percussion(producer: string, specimen: Record<string, unknown>): IAutoMovieMotionPerformance.IProp[] {
    return [
      inHand("stick", "createDrumstick", "grip", "right", {
        bead: 0.009,
        grip: 0.105,
        shaftFraction: 0.8,
        neckRatio: 0.55,
        mass: 0.05,
      }),
      { ...stock("instrument", producer, pose(-0.22, 0.91, 0.5), specimen), fixed: true },
    ];
  }
  stage(cases, act("cymbalStrike", {
    hand: "right", stick: "stick", cymbal: "instrument", height: 0.18,
    raise: 0.25, fall: 0.15, rebound: 0.15, recover: 0.3,
  }), () => percussion("createCymbal", PROFILE_SPECIMENS.cymbal));
  stage(cases, act("sideDrumStrike", {
    hand: "right", stick: "stick", drum: "instrument", height: 0.18,
    raise: 0.25, fall: 0.15, rebound: 0.15, recover: 0.3,
  }), () => percussion("createSideDrum", {}));

  stage(cases, act("turnPage", {
    book: "book", side: "right", angle: 180, approach: 0.5, turn: 0.625, recover: 0.375,
  }), () => [{
    ...stock("book", "createBook", pose(-0.28, 1.02, 0.3), {
      length: 0.206, width: 0.133, thickness: 0.024, leaf: 0.0001, mass: 0.25,
    }),
    travels: { hinge: 180 },
  }]);
  stage(cases, act("coinVanishReveal", {
    coin: "chip", side: "right", opening: 0.25, display: 0.5, recover: 0.25,
    open: [{ type: "pose", digit: "middle", flexion: [0, 0, 0] }],
  }), () => [inHand("chip", "createGamingChip", "grip", "left", PROFILE_SPECIMENS.gamingChip)]);
  const placement = {
    piece: "piece", side: "right", bearing: "base", approach: 0.8, hold: 0.125, recover: 0.6,
    setback: 0.05, retreat: 0.05,
    target: { type: "world", transform: pose(-0.21, 1.04, 0.32) },
  } as const;
  stage(cases, act("dealCard", placement), () => [inHand("piece", "createPlayingCard", "grip", "right", PROFILE_SPECIMENS.playingCard)]);
  stage(cases, act("countMoney", placement), () => [inHand("piece", "createBanknote", "grip")]);
}
