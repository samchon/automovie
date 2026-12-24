import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanMusic as Music } from "./AutoMovieMotionHumanMusic";
import { AutoMovieMotionHumanPercussion as Percussion } from "../percussion/AutoMovieMotionHumanPercussion";

test("the second four-beat bar ends on the eighth ictus", () => {
  const score = Music.conduct({
    meter: "4/4", baton: "baton", bars: 2, bpm: 96, lead: 0.2,
    frame: { left: { type: "root", entity: "l" }, right: { type: "root", entity: "r" } },
    size: 0.3, rise: 0.1, down: { inward: 0, up: -1 }, inward: { inward: 1, up: 0 },
    out: { inward: -1, up: 0 }, up: { inward: 0, up: 1 },
  });
  assert.deepEqual(score.binding?.timing?.names, { "beat.1": "strokeStart", "beat.8": "strokeEnd" });
  const figure = score.binding?.operands?.figure;
  assert.ok(figure?.type === "sided");
  assert.deepEqual(figure.by, { type: "holder", prop: "baton" });
  assert.equal(figure.left.type, "reachArm");
  assert.equal(figure.right.type, "reachArm");
});

test("a bar of an own meter is beaten through the ictuses of its author", () => {
  const ictuses = [{ inward: 0, up: -1 }, { inward: 0.5, up: 0 }, { inward: -0.5, up: 0 }, { inward: 0, up: 0.4 }, { inward: 0, up: 0.8 }] as const;
  const score = Music.conduct({
    ictuses, baton: "baton", bars: 2, bpm: 120, lead: 0.2,
    frame: { left: { type: "root", entity: "l" }, right: { type: "root", entity: "r" } }, size: 0.3, rise: 0.1,
  });
  assert.deepEqual(score.binding?.timing?.names, { "beat.1": "strokeStart", "beat.10": "strokeEnd" });
  const figure = score.binding?.operands?.figure;
  assert.ok(figure?.type === "sided" && figure.right.type === "reachArm");
  const trace = figure.right.props.stages[0];
  assert.ok(trace?.type === "trace" && trace.path.type === "rebound");
  assert.deepEqual(trace.path.points.slice(5).map(({ x, y }) => [x, y]), ictuses.map(({ inward, up }) => [inward, up]));
});

test("a bow is drawn by the hand that holds it", () => {
  const stroke = {
    violin: "violin", bow: "bow", string: "stringC", direction: "down", tilt: 5, travel: [0.2, 0.8],
    sounding: -0.3, clearance: 0.02, approach: 1, lower: 0.2, duration: 0.5, recover: 0.25,
  } as const;
  for (const [hand, side] of [[undefined, "right"], ["left", "left"]] as const) {
    const score = Music.bowViolin({ ...stroke, ...(hand === undefined ? {} : { hand }) });
    const bow = score.binding?.operands?.bow;
    assert.ok(bow?.type === "drawAcross" && score.law.type === "human" && score.law.base.type === "entered");
    assert.equal(bow.props.side, side);
    assert.equal(bow.props.bar.site, "stringC");
    assert.deepEqual(score.law.base.props?.require?.held, [{ prop: "bow", side }]);
  }
});

test("the same sounding point survives reversal of the hair travel", () => {
  for (const direction of ["up", "down"] as const) {
    const score = Music.bowViolin({
      violin: "violin", bow: "bow", string: "string4", direction, tilt: 5,
      travel: [0.2, 0.8], sounding: -0.3, clearance: 0.02,
      approach: 1, lower: 0.2, duration: 0.5, recover: 0.25,
    });
    const bow = score.binding?.operands?.bow;
    assert.ok(bow?.type === "drawAcross");
    assert.deepEqual(bow.props.travel, direction === "down" ? [0.2, 0.8] : [0.8, 0.2]);
    assert.equal(bow.props.at, -0.3);
    assert.equal(bow.props.bar.site, "string4");
    assert.equal(bow.props.start, "contact");
    assert.equal(bow.props.end, "lift");
  }
});

test("the drum head and cymbal edge each receive one stick contact before recovery", () => {
  const stick = { stick: "stick", hand: "left", height: 0.12 } as const;
  for (const [play, entity, site] of [
    [Percussion.cymbalStrike({ ...stick, cymbal: "plate" }), "plate", "edge"],
    [Percussion.sideDrumStrike({ ...stick, drum: "snare" }), "snare", "head"],
  ] as const) {
    const arm = play.binding?.operands?.strike;
    assert.ok(arm?.type === "reachArm");
    const contact = arm.props.stages[1];
    assert.ok(contact?.type === "goal");
    assert.equal(contact.touch, true);
    assert.equal(contact.start, "contact1");
    assert.deepEqual(contact.goal.target, { type: "site", entity, site });
    assert.equal(arm.props.stages[2]?.start, "recover");
  }
});

test("a guitar passage frets each chord before it sounds and strums down on the beat", () => {
  const play = Music.playGuitar({
    guitar: "guitar", plectrum: "pick", stance: "seated", style: "strum", bpm: 90, bars: 1, neckDepth: 0.03,
    opening: 1, release: 1, moves: [],
    chordChanges: [{ beat: 1, fret: 0, shape: "open" }, { beat: 3, fret: 5, shape: "power" }],
  });
  const [lap, frets, strum] = play.binding?.groups?.work ?? [];
  assert.ok(lap?.type === "contact" && frets?.type === "pressSites" && strum?.type === "reachArm");
  assert.equal(lap.props.part, "rightUpperLeg");
  assert.equal(frets.props.side, "left");
  const power = frets.props.contacts.find(({ digit, time }) => digit === "ringTip" && time === "beat.2.4");
  assert.deepEqual(power?.target, { type: "string", entity: "guitar", site: "string5", fret: 7 });
  assert.equal(frets.props.contacts[0]?.hold, "beat.2.3");
  assert.equal(strum.props.side, "right");
  assert.equal(strum.props.stages.length, 7);
  const [down, up] = strum.props.stages;
  assert.ok(down?.type === "course" && up?.type === "course");
  assert.deepEqual([down.start, down.end, up.end], ["upbeat.2", "beat.1.2", "beat.1.4"]);
  assert.deepEqual(down.effector, { type: "held", prop: "pick", site: "pickTip" });
  assert.deepEqual(down.place.z, { from: 0, waves: [{ amplitude: 0.06, turns: 0.5, phase: 90 }] });
  assert.deepEqual(down.forward, { x: 0, y: -0.4, z: -1 });
  // The stroke that sounds nothing stays above the strings.
  assert.deepEqual(up.place.y, { from: 0.015, waves: [] });
});

test("a guitar for the left hand is strummed and fretted as the mirror image of one for the right", () => {
  const passage = (dominantHand: "left" | "right") => {
    const work = Music.playGuitar({
      guitar: "guitar", stance: "standingStrap", style: "strum", bpm: 90, bars: 1, neckDepth: 0.03, dominantHand,
      opening: 1, release: 1, moves: [], chordChanges: [{ beat: 1, fret: 0, shape: "open" }],
    }).binding?.groups?.work ?? [];
    const [frets, strum] = work;
    assert.ok(frets?.type === "pressSites" && strum?.type === "reachArm");
    const down = strum.props.stages[0];
    const thumb = frets.props.contacts.find(({ digit }) => digit === "thumbPad")?.target;
    assert.ok(down?.type === "course" && down.forward !== undefined && thumb !== undefined && "type" in thumb && thumb.type === "proportional");
    return { frets: frets.props.side, strums: strum.props.side, phase: down.place.z, tip: down.forward.z, thumb: thumb.facing };
  };
  const [right, left] = [passage("right"), passage("left")];
  assert.deepEqual([right.frets, right.strums, left.frets, left.strums], ["left", "right", "right", "left"]);
  assert.deepEqual(left.phase, { from: 0, waves: [{ amplitude: 0.06, turns: 0.5, phase: -90 }] });
  assert.equal(left.tip, -right.tip);
  assert.deepEqual([right.thumb?.z, left.thumb?.z], [{ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }]);
});

test("a rock beat crosses hi-hat and snare on the backbeat with both feet on their pedals", () => {
  const play = Music.playDrumKit({
    kit: "kit", leftStick: "l", rightStick: "r", groove: "rockBeat", bpm: 100, bars: 1, crashOnBeatOne: true,
    raise: { left: 0.1, right: 0.2 }, pedals: { kick: 10, hiHat: 10 }, opening: 1, release: 1, moves: [],
  });
  const work = play.binding?.groups?.work ?? [];
  assert.equal(work.filter(({ type }) => type === "footPlant").length, 2);
  const kick = work.find((part) => part.type === "drive");
  assert.ok(kick?.type === "drive");
  assert.deepEqual(kick.props.keys.filter(({ travel }) => travel === 10).map(({ time }) => time), ["beat.1", "beat.3", "beat.3.3"]);
  assert.equal(new Set(kick.props.keys.map(({ time }) => time)).size, kick.props.keys.length);
  const landed = (side: "left" | "right") => {
    const arm = work.find((part) => part.type === "reachArm" && part.props.side === side);
    assert.ok(arm?.type === "reachArm");
    return arm.props.stages.flatMap((stage) =>
      stage.type === "goal" && stage.touch === true && stage.goal.target.type === "site"
        ? [[stage.start, stage.goal.target.site]] : []);
  };
  assert.deepEqual(landed("left"), [["beat.2", "snare"], ["beat.4", "snare"]]);
  assert.deepEqual(landed("right").slice(0, 3), [["beat.1", "crashCymbal"], ["beat.1.3", "hiHat"], ["beat.2", "hiHat"]]);
  // The stroke on the last half beat closes the passage.
  assert.deepEqual(landed("right").slice(-1), [["release", "hiHat"]]);
  // No part of the bar opens the hi-hat, so the foot keeps it shut.
  const [, shut] = work.flatMap((part) => part.type === "drive" ? [part.props] : []);
  assert.equal(shut?.articulation, "hiHatPedal");
  assert.deepEqual(shut.keys.map(({ time, travel }) => [time, travel]), [
    ["start", 0], ["upbeat", 10], ["release", 10], ["end", 0],
  ]);
});

test("two rows of one hand are struck in the order of the bar, on any site of the kit", () => {
  const play = Music.playDrumKit({
    kit: "kit", leftStick: "l", rightStick: "r", bpm: 100, bars: 1,
    groove: {
      parts: 4, meter: 2, kick: [0], hiHat: [4],
      sticks: [{ hand: "right", on: "cowbell", at: [4] }, { hand: "right", on: "snare", at: [0] }],
    },
    raise: { left: 0.1, right: 0.2 }, pedals: { kick: 10, hiHat: 10 }, opening: 1, release: 1, moves: [],
  });
  const arm = play.binding?.groups?.work?.find((part) => part.type === "reachArm" && part.props.side === "right");
  assert.ok(arm?.type === "reachArm");
  assert.deepEqual(arm.props.stages.flatMap((stage) =>
    stage.type === "goal" && stage.touch === true && stage.goal.target.type === "site"
      ? [[stage.start, stage.goal.target.site]] : []), [["beat.1", "snare"], ["beat.2", "cowbell"]]);
});

test("a horn stays at the lips over all phrases and each phrase opens on a breath", () => {
  const play = Music.playWindInstrument({
    prop: "horn", instrumentKind: "trumpet", bpm: 96, phraseBars: [1, 2], fingering: [[1], [1, 3]], press: 0.014,
    opening: 1, release: 1, moves: [],
  });
  const [first, second, mouth, valves] = play.binding?.groups?.work ?? [];
  assert.ok(first?.type === "add" && second?.type === "add" && mouth?.type === "reachArm" && valves?.type === "pressSites");
  assert.deepEqual([first.props.start, first.props.end], ["upbeat", "beat.4.3"]);
  assert.deepEqual([second.props.start, second.props.end], ["beat.4.3", "release"]);
  const held = mouth.props.stages[0];
  assert.ok(held?.type === "goal");
  assert.deepEqual([held.start, held.end], ["upbeat", "release"]);
  // The slant is stated to the head, which takes the horn along.
  assert.ok(held.goal.target.type === "proportional" && held.goal.target.axes === "of");
  assert.deepEqual(held.goal.target.of, { type: "link", link: "head" });
  assert.equal(valves.props.side, "right");
  assert.deepEqual(valves.props.contacts.slice(0, 3).map(({ drive }) => drive), ["valve1", "valve1", "valve3"]);
});

test("the keys of an author's instrument are pressed one by one, and a flute without them by its own", () => {
  const tune = {
    prop: "flute", instrumentKind: "flute", bpm: 96, phraseBars: [1], fingering: [[1], [2, 4]], opening: 1, release: 1, moves: [],
  } as const;
  const own = Music.playWindInstrument({
    ...tune, press: 0.003, fingering: [[1], [2]],
    keys: [{ digit: "indexTip", site: "keyF", drive: "keyF" }, { digit: "middleTip", site: "keyE" }],
  });
  const pressed = (own.binding?.groups?.work ?? []).find((part) => part.type === "pressSites");
  assert.ok(pressed?.type === "pressSites");
  assert.deepEqual(pressed.props.contacts.slice(0, 2).map(({ digit, target, drive, travel }) => [digit, target, drive, travel]), [
    ["indexTip", { type: "site", entity: "flute", site: "keyF" }, "keyF", 0.003],
    ["middleTip", { type: "site", entity: "flute", site: "keyE" }, undefined, 0.003],
  ]);
  const usual = (Music.playWindInstrument({ ...tune, press: 0.0016 }).binding?.groups?.work ?? []).find((part) => part.type === "pressSites");
  assert.ok(usual?.type === "pressSites");
  assert.deepEqual(usual.props.contacts.slice(0, 3).map(({ digit, target, drive, time }) => [digit, target, drive, time]), [
    ["indexTip", { type: "site", entity: "flute", site: "rightKey1" }, "rightKey1Hinge", "beat.1"],
    ["middleTip", { type: "site", entity: "flute", site: "rightKey2" }, "rightKey2Hinge", "beat.2"],
    ["littleTip", { type: "site", entity: "flute", site: "rightLittleKey" }, "rightLittleKeyHinge", "beat.2"],
  ]);
});

test("each cello note is stopped before its bow stroke and the bow turns at the note", () => {
  const play = Music.playCello({
    cello: "cello", bow: "bow", bpm: 60, rock: 4, opening: 1, release: 1, moves: [],
    bowing: { tilt: 0, sounding: -0.3, travel: [0.1, 0.9], clearance: 0.02 },
    phrases: [
      { string: 4, direction: "down", position: "first", beats: 2 },
      { string: 1, direction: "up", tilt: 20, position: "thumb", finger: "indexTip", vibrato: 5, beats: 2 },
    ],
  });
  assert.deepEqual(
    (play.binding?.groups?.work ?? []).flatMap((part) => part.type === "drawAcross" ? [part.props.tilt] : []), [0, 20],
  );
  const work = play.binding?.groups?.work ?? [];
  assert.equal(work.filter(({ type }) => type === "contact").length, 3);
  const frets = work.find((part) => part.type === "pressSites");
  assert.ok(frets?.type === "pressSites");
  assert.deepEqual(frets.props.contacts.map(({ time, target }) => [time, target]), [
    ["beat.2.4", { type: "string", entity: "cello", site: "string1", fret: 14 }],
  ]);
  const strokes = work.flatMap((part) => part.type === "drawAcross" ? [part.props] : []);
  assert.deepEqual(strokes.map(({ start, travel }) => [start, travel]), [["beat.1", [0.1, 0.9]], ["beat.3", [0.9, 0.1]]]);
  // The bow of the last note is lifted as the player comes out.
  assert.deepEqual(strokes.map(({ lifted }) => lifted), ["beat.2.4", "end"]);
  const rock = work.find((part) => part.type === "add");
  assert.ok(rock?.type === "add");
  assert.deepEqual(rock.props.repeat, { count: 5, opposite: true });
});

test("a cellist who bows with the left hand stops any semitone with the right one", () => {
  const play = Music.playCello({
    cello: "cello", bow: "bow", bpm: 60, rock: 4, opening: 1, release: 1, moves: [], bowHand: "left",
    bowing: { tilt: 0, sounding: -0.3, travel: [0.1, 0.9], clearance: 0.02 },
    phrases: [{ string: 2, direction: "down", semitone: 6, finger: "middleTip", vibrato: 3, beats: 2 }],
  });
  const work = play.binding?.groups?.work ?? [];
  const frets = work.find((part) => part.type === "pressSites");
  const stroke = work.find((part) => part.type === "drawAcross");
  const rock = work.find((part) => part.type === "add");
  assert.ok(frets?.type === "pressSites" && stroke?.type === "drawAcross" && rock?.type === "add");
  assert.equal(frets.props.side, "right");
  assert.deepEqual(frets.props.contacts.map(({ digit, target }) => [digit, target]), [
    ["middleTip", { type: "string", entity: "cello", site: "string2", fret: 6 }],
  ]);
  assert.equal(stroke.props.side, "left");
  assert.deepEqual(rock.props.angles, { rightLowerArm: [0, 0, 4] });
});

test("a song that opens at full voice has the stand in hand before it tips, and one that ends so rights it again", () => {
  const song = { microphone: "mic", mode: "stand", style: "rock", change: 0.5, release: 1, tilt: 15 } as const;
  const stages = (passages: Music.ISing["passages"]) => {
    const work = Music.singWithMicrophone({ ...song, passages }).binding?.groups?.work ?? [];
    const grip = work.find((part) => part.type === "gripOn");
    assert.ok(grip?.type === "gripOn");
    return [
      grip.props.time, grip.props.release,
      (grip.props.stages ?? []).map((stage) =>
        stage.type === "goal" && stage.goal.target.type === "proportional" ? [stage.start, stage.goal.target.pitch] : []),
    ];
  };
  assert.deepEqual(stages([{ seconds: 3, belt: true }, { seconds: 3 }]), ["taken", "release", [["phrase.1", 15], ["phrase.2", 0]]]);
  assert.deepEqual(stages([{ seconds: 3 }, { seconds: 3, belt: true }]), ["phrase.1", "stood", [["phrase.2", 15], ["stood", 0]]]);
});

test("the words of a song have the mouth to themselves", () => {
  const speech = { line: "la", fps: 30, ranges: [{ startFrame: 0, endFrame: 30, viseme: "aa" }], words: [], phrases: [] } as const;
  const work = Music.singWithMicrophone({
    microphone: "mic", mode: "handheld", style: "pop", change: 0.5, release: 1,
    passages: [{ seconds: 3 }, { seconds: 3, speech }, { seconds: 3 }],
  }).binding?.groups?.work ?? [];
  const faces = work.flatMap((part) =>
    part.type === "expression" && part.props.face.type === "keys" ? [[part.props.mask, part.props.face.keys.map(({ time }) => time)]] : []);
  assert.deepEqual(faces.map(([mask]) => mask), [
    ["upperFace", "eyes", "midFace"], ["lowerFace", "jaw", "tongue"], ["lowerFace", "jaw", "tongue"],
  ]);
  assert.deepEqual(faces.slice(1).map(([, times]) => times), [
    ["change.1", "phrase.1", "change.2", "phrase.2"], ["change.3", "phrase.3", "release", "end"],
  ]);
});

test("a singer draws the microphone away at full voice, and a stand tips over its own foot", () => {
  const song = { microphone: "mic", style: "rock", change: 0.5, release: 1, passages: [{ seconds: 3 }, { seconds: 3, belt: true }] } as const;
  const held = Music.singWithMicrophone({ ...song, mode: "handheld", hand: "left" });
  const arm = held.binding?.groups?.work?.find((part) => part.type === "reachArm" && part.props.side === "left");
  assert.ok(arm?.type === "reachArm");
  assert.deepEqual(arm.props.stages.map((stage) =>
    stage.type === "goal" && stage.goal.target.type === "proportional" ? stage.goal.target.z : undefined),
  [0.03, 0.06].map((metres) => ({ from: { type: "site", site: "mouth" }, metres })));
  // One face goes through the song, from nothing and to nothing.
  const faces = (held.binding?.groups?.work ?? []).flatMap((part) =>
    part.type === "expression" && part.props.face.type === "keys" ? [part.props.face.keys] : []);
  assert.equal(faces.length, 1);
  assert.deepEqual(faces[0]!.map(({ time, weight }) => [time, weight]), [
    ["change.1", 0], ["phrase.1", 1], ["change.2", 1], ["phrase.2", 1], ["release", 1], ["end", 0],
  ]);
  const stand = Music.singWithMicrophone({ ...song, mode: "stand", tilt: 15 });
  const grips = (stand.binding?.groups?.work ?? []).flatMap((part) => part.type === "gripOn" ? [part.props] : []);
  assert.deepEqual(grips.map(({ target }) => "site" in target ? target.site : undefined), ["clip", "shaftGrip"]);
  const tipped = grips[0]?.stages?.[0];
  assert.ok(tipped?.type === "goal" && tipped.goal.target.type === "proportional");
  assert.equal(tipped.goal.target.pitch, 15);
  assert.equal(tipped.goal.target.of.type, "kept");
});

test("a mix brings every control of a stage home before the next stage", () => {
  const play = Music.djTurntableMix({
    deck: "deck", bpm: 124, stages: ["scratch", "eqBuild", "dropHype"], barsPerStage: 1, opening: 1, release: 1, moves: [],
  });
  const drives = (play.binding?.groups?.work ?? []).flatMap((part) => part.type === "drive" ? [part.props] : []);
  assert.deepEqual(drives.map(({ articulation }) => articulation), ["rightPlatter", "crossfader", "eqLowRight", "channelFaderRight"]);
  for (const { keys } of drives) assert.equal(keys[keys.length - 1]?.travel, 0);
  // One joint has one row of keys, so the second stage of the crossfader follows the first.
  const fader = drives[1]!.keys.map(({ time }) => time);
  assert.ok(fader.indexOf("beat.4") < fader.indexOf("beat.10"));
});

test("the cup of headphones round the neck goes to the ear while cueing and is worn again after it", () => {
  const cue = { deck: "deck", bpm: 100, stages: ["cue"], barsPerStage: 1, opening: 1, release: 1, moves: [] } as const;
  const work = Music.djTurntableMix({ ...cue, headphones: "pair" }).binding?.groups?.work ?? [];
  const cup = work.flatMap((part) => part.type === "gripOn" && part.props.side === "left" ? [part.props] : [])[0];
  const lifted = cup?.stages?.[0];
  assert.ok(lifted?.type === "goal");
  assert.deepEqual([cup?.time, lifted.start, lifted.end, cup?.release], ["beat.2", "beat.3", "beat.3.3", "beat.4"]);
  assert.deepEqual(lifted.goal.effector, { type: "held", prop: "pair", site: "leftEarSeat" });
  assert.deepEqual(lifted.goal.target, { type: "site", site: "earLeft" });
  assert.equal(cup?.place?.via, "neckWear");
  assert.equal(cup?.place?.target.type, "wear");
  // The bare hand cups the ear.
  const bare = (Music.djTurntableMix(cue).binding?.groups?.work ?? []).find((part) => part.type === "reachArm");
  assert.ok(bare?.type === "reachArm" && bare.props.stages[0]?.type === "goal");
  assert.deepEqual(bare.props.stages[0].goal.target, { type: "site", site: "earLeft" });
});

test("an author's own stage works any control of any console beside a named one", () => {
  const play = Music.djTurntableMix({
    deck: "deck", bpm: 120, barsPerStage: 1, opening: 1, release: 1, moves: [], poses: { ...Music.DJ_POSES, build: 5 },
    stages: ["eqBuild", {
      hands: { left: { site: "filter" }, right: { palms: [[0.4, 1, 0.5]] } },
      joints: { filter: [{ beat: 2, travel: 0 }, { beat: 3.5, travel: 80, stop: true }] },
    }],
  });
  const work = play.binding?.groups?.work ?? [];
  const drives = work.flatMap((part) => part.type === "drive" ? [part.props] : []);
  assert.deepEqual(drives.map(({ articulation }) => articulation), ["eqLowRight", "channelFaderRight", "filter"]);
  assert.deepEqual(drives[2]!.keys, [{ time: "beat.6", travel: 0 }, { time: "beat.7.3", travel: 80, stop: true }]);
  const grips = work.flatMap((part) => part.type === "gripOn" ? [part.props] : []);
  assert.deepEqual(grips.map(({ target }) => "site" in target ? target.site : undefined), ["eqLowRight", "channelFaderRight", "filter"]);
  const arm = work.find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm");
  assert.deepEqual(arm.props.stages.map(({ start }) => start), ["beat.6", "beat.6.3", "beat.7", "beat.7.3", "beat.8"]);
  const lean = work.find((part) => part.type === "trunkLean");
  assert.ok(lean?.type === "trunkLean");
  assert.equal(lean.props.angle, 5);
});
