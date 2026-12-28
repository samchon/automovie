import type { IAutoMovieStagingGroup, IAutoMovieStagingInstant, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { readSupports } from "../../../internal/test/staging/readSupports";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { AutoMovieMotionReaction } from "./AutoMovieMotionReaction";

const START = { from: STAGE_START, body: "a", notices: 0.2 } as const;
const GROUND_TOP = onPart("ground", "top");
const FEET = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"];

function find(group: IAutoMovieStagingGroup, path: string): IAutoMovieStagingStatement {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path.split("/")) {
    assert.ok(current.type === "group", path);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((part) => part.id === id);
    assert.ok(next, path);
    current = next;
  }
  return current;
}

function moment(group: IAutoMovieStagingGroup, path: string): IAutoMovieStagingInstant {
  const found: IAutoMovieStagingStatement = find(group, path);
  assert.ok(found.type === "instant", path);
  return found;
}

describe("Reactions: give, stagger, and fall", (): void => {
  const reach = {
    type: "reach", frame: worldAt(ORIGIN), to: worldAt({ x: 2, y: 0, z: 0 }),
    distance: 1, seconds: 0.35, power: 1,
  } as const;
  const recoveries = [
    ["seconds", "flinch", { recovers: 0.55 }, 0.55],
    ["immediate return", "flinch", { recovers: 0 }, 0],
    ["omitted duration", "flinch", {}, 0.4],
    ["named cue", "flinch", { recovers: at("cue") }, null],
    ["distance", "flinch", { recovers: reach }, reach],
    ["no hand sign", "pulled", { recovers: at("cue") }, null],
  ] as const;
  for (const [name, how, timing, duration] of recoveries) {
    test(`give keeps recovery on one clock with ${name}`, (): void => {
      const reaction = AutoMovieMotionReaction.give({
        ...START, id: "reacts", how, way: { x: 0, z: -1 },
        share: 0.8, chestAngle: 5, side: "right", rises: 0.3, holds: 0.2, ...timing,
      });
      const stands = moment(reaction, "way/goes/stands");
      const leaves = at("@Passage/leaves");
      if (duration === 0) assert.deepEqual(stands.bounds, [{ after: leaves, least: 0, most: 0 }]);
      else assert.deepEqual(stands.bounds, duration === null
        ? [{ after: leaves, least: 0 }, { after: at("cue"), least: 0, most: 0 }]
        : [{ after: leaves, least: 0, prefers: duration, ...(name === "distance" ? { exactZero: true } : {}) }]);
      if (how === "pulled") {
        const way = reaction.statements.find(({ id }) => id === "way");
        assert.ok(way?.type === "group" && way.statements.every(({ id }) => id !== "hands"));
        return;
      }
      for (const path of ["end", "way/strokes/way/returns0/arrival", "way/strokes/way/returns1/arrival"]) {
        const arrival = moment(reaction, `way/hands/${path}`);
        assert.deepEqual(arrival.bounds?.at(-1), { after: at("@Reaction/goes/stands"), least: 0, most: 0 }, path);
        assert.ok(arrival.bounds?.every((bound) => bound.prefers === undefined), path);
      }
    });
  }

  test("who gives way keeps both feet", (): void => {
    const goes = find(AutoMovieMotionReaction.give({
      ...START, id: "flinches", how: "flinch", way: { x: 0, z: -1 }, share: 0.8, chestAngle: 5, side: "right", rises: 0.3, holds: 0.2,
    }), "way/goes");
    assert.ok(goes.type === "group");
    const { beats, sites } = readSupports(goes, "a");
    assert.deepEqual(beats, ["begin", "still", "given", "leaves", "stands", "end"]);
    assert.deepEqual(beats.map(sites), beats.map(() => FEET));
  });

  test.each([8, 16, 30, 300])("a stagger reads each of %i step sides once even on consecutive hops", (count): void => {
    let reads = 0, targets = 0;
    const step = (index: number): AutoMovieMotionReaction.IStep => ({
      get side() {
        ++reads;
        return index % 3 === 0 ? "left" as const : "right" as const;
      },
      get goes() { ++targets; return 0.01 * (index + 1); },
    });
    const reaction = AutoMovieMotionReaction.stagger({
      ...START, id: "staggers", way: { x: 0, z: -1 },
      steps: [step(0), ...Array.from({ length: count - 1 }, (_, i) => step(i + 1))],
      tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
    });
    assert.equal(reads, count);
    assert.equal(targets, count);
    const { beats, sites } = readSupports(reaction, "a");
    assert.equal(beats.length, 2 * count + 5);
    assert.deepEqual(sites("lifts2"), ["leftSole"]);
    const landing = find(reaction, "way/named1At5");
    assert.ok(landing.type === "goal" && landing.aim.type === "frame");
    assert.deepEqual(landing.aim.frame, onPart("a", "rightSole"));
    assert.ok(landing.aim.hold);
    const { y, z } = landing.aim.hold;
    const { leg } = limbsOf("a");
    assert.deepEqual(y, { type: "held", value: leg(0) });
    assert.deepEqual(z, { type: "held", value: leg({ type: "sum", terms: [{ value: -1, factor: 0.02 }] }) });
    assert.deepEqual(sites("caught" + (count - 1)), ["leftSole", "rightSole"]);
  });

  test("who staggers catches each step with the foot that has left the ground", (): void => {
    const { beats, sites, delay } = readSupports(AutoMovieMotionReaction.stagger({
      ...START, id: "staggers", way: { x: 0, z: -1 },
      steps: [{ side: "right", goes: 0.35 }, { side: "left", goes: 0.45 }],
      tips: 0.25, swings: 0.2, settles: 0.4, tipShare: 0.35, lift: 0.06,
    }), "a");
    assert.deepEqual(beats, ["begin", "still", "tipped", "lifts0", "caught0", "lifts1", "caught1", "stands", "end"]);
    const [left, right, both] = [["leftHeel", "leftToePads"], ["rightSole"], ["leftSole", "rightSole"]];
    assert.deepEqual(beats.map(sites), [FEET, FEET, left, left, right, right, both, both, both]);
    assert.deepEqual(["still", "tipped", "lifts0", "caught0", "lifts1", "caught1", "stands"].map(delay), [0.2, 0.25, 0.2, 0.2, 0.2, 0.2, 0.4]);
  });

  test("a fall onto the back lays down the seat, the lower back and the upper back in turn", (): void => {
    const { beats, sites, delay } = readSupports(AutoMovieMotionReaction.fall({
      ...START, id: "falls", ground: GROUND_TOP, onto: "back", seated: 0.5, rolls: 0.4, supine: 0.3, rollLean: -45,
    }), "a");
    assert.deepEqual(beats, ["begin", "still", "seated", "rolls", "supine", "end"]);
    const lain = ["headBack", "leftHeel", "leftToePads", "lowerBack", "rightHeel", "rightToePads", "seat", "upperBack"];
    assert.deepEqual(beats.map(sites), [FEET, FEET, [...FEET, "seat"], ["leftHeel", "leftToePads", "lowerBack", "rightHeel", "rightToePads", "seat"], lain, lain]);
    assert.deepEqual(["still", "seated", "rolls", "supine"].map(delay), [0.2, 0.5, 0.4, 0.3]);
  });

  test("a fall onto the front goes over the knees and the palms", (): void => {
    const { beats, sites, delay } = readSupports(AutoMovieMotionReaction.fall({
      ...START, id: "falls", ground: GROUND_TOP, onto: "front",
      kneels: 0.5, braced: 0.4, prone: 0.6, kneelLean: 30, kneelHip: 100, braceLean: 70, braceElbow: 30,
      kneeAhead: 0.2, palmOut: 0.22, palmAhead: 0.55,
    }), "a");
    assert.deepEqual(beats, ["begin", "still", "kneels", "braced", "prone", "end"]);
    const palms = ["leftPalm", "leftToePads", "rightPalm", "rightToePads"];
    const lain = ["abdomen", ...palms, "sternum"];
    assert.deepEqual(beats.map(sites), [FEET, ["leftToePads", "rightToePads"], ["leftKnee", "leftToePads", "rightKnee", "rightToePads"], palms, lain, lain]);
    assert.deepEqual(["still", "kneels", "braced", "prone"].map(delay), [0.2, 0.5, 0.4, 0.6]);
  });
});
