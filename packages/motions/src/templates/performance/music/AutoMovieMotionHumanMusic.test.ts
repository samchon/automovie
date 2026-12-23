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
  assert.deepEqual(down.place.z, { from: 0, waves: [{ amplitude: 0.06, turns: 0.5, phase: -90 }] });
  // The stroke that sounds nothing stays above the strings.
  assert.deepEqual(up.place.y, { from: 0.015, waves: [] });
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
  assert.equal(valves.props.side, "right");
  assert.deepEqual(valves.props.contacts.slice(0, 3).map(({ drive }) => drive), ["valve1", "valve1", "valve3"]);
});

test("each cello note is stopped before its bow stroke and the bow turns at the note", () => {
  const play = Music.playCello({
    cello: "cello", bow: "bow", bpm: 60, rock: 4, opening: 1, release: 1, moves: [],
    bowing: { tilt: 0, sounding: -0.3, travel: [0.1, 0.9], clearance: 0.02 },
    phrases: [
      { string: 4, direction: "down", position: "first", beats: 2 },
      { string: 1, direction: "up", position: "thumb", finger: "indexTip", vibrato: 5, beats: 2 },
    ],
  });
  const work = play.binding?.groups?.work ?? [];
  assert.equal(work.filter(({ type }) => type === "contact").length, 3);
  const frets = work.find((part) => part.type === "pressSites");
  assert.ok(frets?.type === "pressSites");
  assert.deepEqual(frets.props.contacts.map(({ time, target }) => [time, target]), [
    ["beat.2.4", { type: "string", entity: "cello", site: "string1", fret: 14 }],
  ]);
  const strokes = work.flatMap((part) => part.type === "drawAcross" ? [part.props] : []);
  assert.deepEqual(strokes.map(({ start, travel }) => [start, travel]), [["beat.1", [0.1, 0.9]], ["beat.3", [0.9, 0.1]]]);
  const rock = work.find((part) => part.type === "add");
  assert.ok(rock?.type === "add");
  assert.deepEqual(rock.props.repeat, { count: 5, opposite: true });
});

test("a singer draws the microphone away at full voice, and a stand tips over its own foot", () => {
  const song = { microphone: "mic", style: "rock", change: 0.5, release: 1, passages: [{ seconds: 3 }, { seconds: 3, belt: true }] } as const;
  const held = Music.singWithMicrophone({ ...song, mode: "handheld", hand: "left" });
  const arm = held.binding?.groups?.work?.find((part) => part.type === "reachArm" && part.props.side === "left");
  assert.ok(arm?.type === "reachArm");
  assert.deepEqual(arm.props.stages.map((stage) =>
    stage.type === "goal" && stage.goal.target.type === "proportional" ? stage.goal.target.z : undefined),
  [{ metres: 0.03 }, { metres: 0.06 }]);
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
