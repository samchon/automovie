import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionMount } from "../../templates/carrier/AutoMovieMotionMount";
import { AutoMovieMotionBow } from "../../templates/expression/expressive/AutoMovieMotionBow";
import { AutoMovieMotionSeat } from "../../templates/locomotion/floor/AutoMovieMotionSeat";
import { AutoMovieMotionDance } from "../../templates/performance/music/AutoMovieMotionDance";
import { at } from "../statement/at";
import { onPart } from "../statement/onPart";
import { beatsOf } from "./beatsOf";

test.each([8, 16])("share one measured leg per placement tolerance across %i acts of each kind", (count) => {
  const spans = new Map<string, Set<unknown>>();
  for (let index = 0; index < count; ++index) {
    const body = { id: `person${index % 2}`, names: { leftSole: `shoe${index}` } };
    const start = { body, from: at("start") };
    const seat = onPart("mount", "seat");
    const acts = [
      AutoMovieMotionBow.bow({ ...start, id: "bow", still: 0.3, lowers: 0.7, stays: 0.4, rises: 0.6, degrees: 35, tolerance: 3 }),
      AutoMovieMotionSeat.sit({ ...start, id: "sit", on: seat, seconds: { lowers: 0.7, sits: 0.5 }, lowerLean: 0.13, lowerShare: 0.65, leans: 0 }),
      AutoMovieMotionDance.steps({
        ...start, id: "dance", by: "scene", lift: 0.03, closes: 0.4, endFacing: 0,
        opening: { left: "off one", right: "off two" },
        steps: [{ name: "one", at: 1, side: "left", until: null, foot: { x: 0.2 }, air: 0.2, bears: "Sole", facing: 0 }, { name: "two", at: 2, side: "right", until: null, foot: { x: 0.2 }, air: 0.2, bears: "Sole", facing: 0 }],
      }),
      AutoMovieMotionMount.mount({
        ...start, id: "mount", on: seat, side: "left", holds: [], step: null,
        rests: { a: onPart("mount", "rightStep"), b: onPart(body, "rightSole"), hold: {} },
        passes: { behind: { out: 0.35, up: 0.3, ahead: -0.75 }, over: { out: -0.3, up: 0.3, ahead: -0.55 } },
        clears: 0.1, mount: "mount", seatHold: {}, times: { holds: 0.2, behind: 0.48, over: 0.6, planted: 0.72, seated: 0.3 },
      }),
    ];
    for (const act of acts) {
      const measured = spans.get(act.id) ?? new Set<unknown>();
      spans.set(act.id, measured);
      const visit = (statement: IAutoMovieStagingStatement): void => {
        if (statement.type === "group") statement.statements.forEach(visit);
        if (statement.type !== "goal" || statement.aim.type !== "frame") return;
        const distance = statement.aim.tolerance?.distance;
        if (typeof distance !== "object" || distance.type !== "length") return;
        assert.deepEqual(distance.from, onPart(body));
        assert.deepEqual(distance.to, onPart(body, "leftSole"));
        measured.add(distance.to);
      };
      visit(act);
    }
  }
  assert.deepEqual([...spans].map(([id, measured]) => [id, measured.size]), ["bow", "sit", "dance", "mount"].map((id) => [id, count]));
});


test.each([8, 16])("only a demanded placement measures a stand across %i beats", (count) => {
  let reads = 0;
  const body = { id: "performer", names: { get leftSole() { ++reads; return "shoe"; } } };
  const who = { body, stood: at("standing") };
  const turns = Array.from({ length: count }, (_, i) => ({
    name: "bend" + i, arrives: 0.2, hips: null, bends: { "leftLowerLeg.flexion": i },
  }));
  const free = beatsOf(who, turns, "still", ["pack"]);
  for (const beat of free) {
    assert.equal(beat.root, null);
    assert.deepEqual(beat.named, []);
  }
  assert.equal(reads, 0, "no placement needs a leg length");
  const onFeet = turns.map((row) => ({ ...row, hips: {}, bears: { rightSole: 1 } }));
  const standing = beatsOf(who, onFeet, "still", ["pack"]);
  for (const beat of standing) {
    assert.deepEqual(beat.named[0]?.frame, { type: "mass", bodies: ["performer", "pack"] });
    assert.ok(beat.root);
  }
  assert.equal(reads, 1, "hips and chest share the same leg length");
  const cut = beatsOf({ ...who, body: "partner" }, onFeet.slice(0, 2));
  assert.equal(cut.length, 2);
  assert.deepEqual(cut[1]!.named[0]?.frame, { type: "mass", bodies: ["partner"] });
});
