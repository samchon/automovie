import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readExercise } from "../../../internal/test/motions/readExercise";
import { AutoMovieMotionHumanMachine as Machine } from "./AutoMovieMotionHumanMachine";

const TEMPO = { eccentricDuration: 1.5, bottomPauseDuration: 0.5, concentricDuration: 1 } as const;
const SET = { on: "machine", count: 2, pause: 0.5, enter: 1, tempo: TEMPO } as const;
const LEFT = { ...SET, release: 1.2 } as const;
const HANDS = { left: "leftGrip", right: "rightGrip" } as const;
const TRAVELS = [{ joint: "draw", start: 0.25, effort: 0.75 }, { joint: "aim", effort: 12 }] as const;
const PAD = { type: "site", entity: "machine", site: "seat" } as const;
const BACK = { type: "site", entity: "machine", site: "backRest" } as const;
const CURL = { lever: "lever", knees: { start: 5, effort: 110 } } as const;

const byHand = (set: typeof SET | typeof LEFT): readonly IAutoMovieMotionHumanPlay[] =>
  [Machine.pulldown, Machine.seatedRow, Machine.pushdown, Machine.facePull].map((exercise) => exercise({ ...set, hands: HANDS, travels: TRAVELS }));

describe("AutoMovieMotionHumanMachine", () => {
  test("a joint stands still until the hands hold it, follows the repetitions and goes back before they let go", () => {
    for (const play of byHand(LEFT)) {
      const [draw, aim] = joints(play);
      assert.deepEqual([draw!.articulation, aim!.articulation], ["draw", "aim"]);
      assert.deepEqual(way(draw!), [
        ["entering", 0], ["concentricStart1", 0.25],
        ["top1", 0.75], ["eccentricStart1", 0.75], ["bottom1", 0.25], ["concentricStart2", 0.25],
        ["top2", 0.75], ["eccentricStart2", 0.75], ["bottom2", 0.25], ["release", 0.25],
        ["leaving", 0],
      ]);
      // A joint without a start has not moved as a repetition begins.
      assert.deepEqual(way(aim!).slice(0, 3), [["entering", 0], ["concentricStart1", 0], ["top1", 12]]);
      for (const hand of hands(play)) {
        assert.deepEqual([hand.time, hand.release, hand.back], ["entering", "leaving", "end"], play.name);
      }
    }
  });

  test("a set without a release ends with the hands on the machine at the start of a repetition", () => {
    for (const play of byHand(SET)) {
      assert.deepEqual(way(joints(play)[0]!).at(-1), ["bottom2", 0.25]);
      assert.deepEqual(hands(play).map(({ release, take }) => [release, take]), [[undefined, false], [undefined, false]]);
    }
  });

  test("a set without pauses states each turn of the machine once", () => {
    const [draw] = joints(Machine.pushdown({
      ...LEFT, pause: 0, tempo: { ...TEMPO, bottomPauseDuration: 0 }, hands: HANDS, travels: TRAVELS,
    }));
    assert.deepEqual(way(draw!).map(([time]) => time), ["entering", "concentricStart1", "top1", "bottom1", "top2", "bottom2", "leaving"]);
  });

  test("the hands lie over the machine, which moves first", () => {
    const { parts } = law(Machine.facePull({ ...SET, hands: HANDS, travels: TRAVELS }));
    const at = (name: string): number => parts.findIndex((part) => "name" in part && part.name === name);
    assert.ok(at("joints") >= 0 && at("joints") < at("hands"));
    const over = parts[at("hands")];
    assert.ok(over !== undefined && "over" in over);
    assert.deepEqual(over.over, ["base", "machine"]);
  });

  test("a pulldown leans back by 15 degrees unless told otherwise and a row sits upright", () => {
    const pitch = (play: IAutoMovieMotionHumanPlay): number => tipped(play, "top1");
    assert.equal(pitch(Machine.pulldown({ ...SET, hands: HANDS, travels: TRAVELS })), -15);
    assert.equal(pitch(Machine.pulldown({ ...SET, hands: HANDS, travels: TRAVELS, lean: 28 })), -28);
    assert.equal(Math.abs(pitch(Machine.seatedRow({ ...SET, hands: HANDS, travels: TRAVELS }))), 0);
  });

  test("the body rests on the seat and the feet, or on the feet alone", () => {
    const [pulldown, row, pushdown, face] = byHand(LEFT).map((play) => readExercise(play).bears("start", "end"));
    assert.deepEqual([pulldown, row], [SEATED, SEATED]);
    assert.deepEqual([pushdown, face], [FEET, FEET]);
  });

  test("a leg press rides the seat with both feet on the plate", () => {
    const play = Machine.legPress({
      ...LEFT, seat: "seat", feet: { left: "leftFoot", right: "rightFoot" }, travels: [{ joint: "press", effort: 0.3 }],
    });
    const seat = play.binding?.operands?.seat;
    assert.ok(seat?.type === "ride");
    assert.deepEqual(seat.props.feet, {
      left: { type: "site", entity: "machine", site: "leftFoot" }, right: { type: "site", entity: "machine", site: "rightFoot" },
    });
    assert.deepEqual(way(joints(play)[0]!).filter(([time]) => time.startsWith("top")), [["top1", 0.3], ["top2", 0.3]]);
    // Without handles the arms are left alone.
    assert.equal(play.binding?.groups?.hands, undefined);
    assert.equal(law(play).parts.length, 1);
  });

  test("the arm of a leg curl turns by as much as the knees bend", () => {
    for (const body of [{ type: "prone", pad: PAD }, { type: "seated", back: BACK, lean: 20 }] as const) {
      const play = Machine.legCurl({ ...LEFT, ...CURL, body });
      const bend = (instant: string): number => joint(play, instant, "leftLowerLeg");
      const turned = new Map(way(joints(play)[0]!));
      assert.deepEqual([bend("bottom1"), bend("top1")], [5, 110]);
      assert.equal(Number(turned.get("top1")) - Number(turned.get("bottom1")), bend("top1") - bend("bottom1"));
    }
  });

  test("a prone curl goes from the feet onto the knees and the chest and back", () => {
    const set = readExercise(Machine.legCurl({ ...LEFT, ...CURL, body: { type: "prone", pad: PAD } }));
    const lying = ["chest", "left knee", "right knee"];
    assert.deepEqual(set.bears("start", "entering"), FEET);
    assert.deepEqual(set.bears("entering", "concentricStart1"), lying);
    assert.deepEqual(set.bears("eccentricStart2", "bottom2"), lying);
    assert.deepEqual(set.bears("release", "leaving"), lying);
    assert.deepEqual(set.bears("leaving", "end"), FEET);
    // The knees lie at the end of the pad, a hip's half width on either side of its middle, and the chest ahead of them.
    const target = (kind: string): { x?: unknown; ahead: number } => {
      const found = set.contacts.find(({ effector }) => effector.type === kind)?.target;
      assert.ok(found !== undefined && "type" in found && found.type === "proportional");
      return { x: found.x?.shares, ahead: Object.values(found.z?.shares ?? {}).length };
    };
    assert.deepEqual(target("knee"), { x: { hipHalfWidth: 1 }, ahead: 0 });
    assert.ok(target("chest").ahead > 0);
  });

  test("a seated curl keeps level thighs under a trunk at the slope of the back", () => {
    const play = Machine.legCurl({ ...LEFT, ...CURL, body: { type: "seated", back: BACK, lean: 20 } });
    const set = readExercise(play);
    assert.deepEqual(set.bears("start", "entering"), SEATED);
    assert.deepEqual(set.bears("concentricStart1", "top1"), ["back", "pelvis"]);
    assert.deepEqual(set.bears("leaving", "end"), SEATED);
    assert.equal(tipped(play, "top1"), -20);
    assert.equal(joint(play, "top1", "leftUpperLeg") - tipped(play, "top1"), 90);
  });

  test("a prone curl without a release stays on the pad", () => {
    const set = readExercise(Machine.legCurl({ ...SET, ...CURL, body: { type: "prone", pad: PAD } }));
    assert.deepEqual(set.bears("bottom2", "end"), ["chest", "left knee", "right knee"]);
  });
});

const FEET = ["left foot", "right foot"];
const SEATED = ["left foot", "pelvis", "right foot"];

function law(play: IAutoMovieMotionHumanPlay) {
  assert.ok(play.law !== undefined && "parts" in play.law);
  return play.law;
}

function joints(play: IAutoMovieMotionHumanPlay) {
  return (play.binding?.groups?.joints ?? []).map((operand) => {
    assert.ok(operand.type === "drive");
    return operand.props;
  });
}

function hands(play: IAutoMovieMotionHumanPlay) {
  return (play.binding?.groups?.hands ?? []).map((operand) => {
    assert.ok(operand.type === "gripOn");
    return operand.props;
  });
}

function way({ keys }: ReturnType<typeof joints>[number]): [string, unknown][] {
  return keys.map(({ time, travel }) => [time, travel]);
}

function tipped(play: IAutoMovieMotionHumanPlay, instant: string): number {
  const { posture } = readExercise(play).key(instant);
  assert.ok(typeof posture === "object" && "pitch" in posture && typeof posture.pitch === "number");
  return posture.pitch;
}

function joint(play: IAutoMovieMotionHumanPlay, instant: string, bone: "leftLowerLeg" | "leftUpperLeg"): number {
  const { posture } = readExercise(play).key(instant);
  assert.ok(typeof posture === "object" && "joints" in posture);
  const shape = posture.joints?.[bone];
  assert.ok(shape !== undefined && "flexion" in shape && typeof shape.flexion === "number", `${bone} has no angle at ${instant}`);
  return shape.flexion;
}
