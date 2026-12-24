import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingDuring, actingEvent, actingOrder } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { lasts } from "../../../../internal/test/motions/lasts";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanTrunk } from "../pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat as Repeat } from "./AutoMovieMotionHumanRepeat";

const session = motionSession.file();
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const ANGLE = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
const BODIES = ["m-average", "f-small"] as const;
const UP = { x: 0, y: 1, z: 0 } as const;

/** A palm that taps down from a place in the air by some metres, held there before and after. */
function taps(name: string, body: string, side: AutoMovieHumanSide, count: number, metres: number): string[] {
  const x: number = side === "left" ? 0.2 : -0.2;
  const effector = { type: "hand", side, surface: "palm" } as const;
  const place = (y: number): IAutoMovieMotionFrameTarget => (
    { type: "world", transform: { position: { x, y, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }
  );
  const palm = { type: "socket", socket: side === "left" ? "palmLeft" : "palmRight" } as const;
  const share = (part: number): IMotionFeatureCase.IShare => (
    { type: "share", from: actingEvent("there"), to: actingEvent("rest"), share: part }
  );
  return playHumanOperand({
    name: `repeat-${name}-${body}`,
    performers: [{ subject: "a", body }],
    phases: [
      { name: "reach", length: 0.8 },
      { name: "there", length: 1.5, event: true },
      { name: "rest", length: 0.4, event: true },
      { name: "leave", length: 0.8, event: true },
    ],
    declare: () => [
      AutoMovieMotionHumanReach.arm({
        side, back: "end",
        stages: [{ type: "goal", start: "there", end: "leave", goal: { effector, target: place(1.1) } }],
      }),
      Repeat.of<string>({
        effector, count, start: "there", end: "rest",
        stroke: { type: "between", from: { effector, target: place(1.1) }, to: { effector, target: place(1.1 - metres) } },
      }),
    ],
    promises: Number.isSafeInteger(count) && count > 0 ? [
      {
        type: "swings", point: palm, along: { x: 0, y: -1, z: 0 }, count, least: metres / 2,
        during: actingDuring("there", "leave"),
      },
      ...Array.from({ length: count }, (_, i): IMotionFeaturePromise => ({
        type: "travel", point: palm, along: UP, from: actingEvent("there"), to: share((i + 0.5) / count),
        minimum: -metres - 2 * SITE, maximum: -metres + 2 * SITE,
      })),
      { type: "travel", point: palm, from: actingEvent("there"), to: actingEvent("rest"), maximum: 2 * SITE },
    ] : [],
  }, session);
}

/** Joints that go through strokes from `sway` to `rest`, with each turn a named instant. */
function joints(
  name: string,
  body: string,
  stroke: IAutoMovieMotionHumanRepeat.IStroke,
  promises: readonly IMotionFeaturePromise[],
): string[] {
  return playHumanOperand({
    name: `repeat-${name}-${body}`,
    performers: [{ subject: "a", body }],
    phases: [{ name: "settle", length: 0.3 }, { name: "sway", length: 2, event: true }, { name: "rest", length: 0.3, event: true }],
    declare: () => [Repeat.of<string>({ stroke, count: 2, start: "sway", end: "rest", events: "turn" })],
    promises: [actingOrder("sway", "turn1", "turn2", "rest"), ...promises],
  }, session);
}

function headBends(axis: IMotionFeaturePromise.IBend["axis"], at: IMotionFeatureCase.IAt, degrees: number): IMotionFeaturePromise {
  return { type: "bend", bone: "head", axis, since: actingEvent("start"), during: at, minimum: degrees - ANGLE, maximum: degrees + ANGLE };
}

describe("repeated strokes in the film", () => {
  test("a palm goes to the other place and back as often as it is told, and stays where it began", () => {
    for (const body of BODIES)
      for (const [name, side, count, metres] of [["twice", "right", 2, 0.08], ["thrice", "left", 3, 0.05]] as const)
        assert.deepEqual(taps(name, body, side, count, metres), [], `${name} ${body}`);
  });

  test("a part of a stroke or no stroke at all is refused", () => {
    for (const count of [0, 1.5])
      assert.notDeepEqual(taps(`count-${count}`, "m-average", "right", count, 0.08), [], String(count));
  });

  test("a phase lasts its strokes times the seconds of each", () => {
    const seconds = (count: number, cycleSeconds: number): string[] => {
      const nod: IAutoMovieMotionHumanOperand<string> & { type: "of" } = Repeat.of<string>({
        stroke: { type: "joint", angles: { head: [10, 0, 0] } }, count, cycleSeconds, start: "start", end: "end",
      });
      return playHumanOperand({
        name: `repeat-length-${count}-${cycleSeconds}`,
        phases: [{ name: "nods", length: () => Repeat.length(nod) }, { name: "rest", length: 0.5, event: true }],
        declare: () => [AutoMovieMotionHumanTrunk.turn<string>({ by: { type: "yaw", degrees: 10 }, start: "start", end: "end" })],
        promises: [lasts(actingEvent("start"), actingEvent("rest"), count * cycleSeconds)],
      }, session);
    };
    assert.deepEqual(seconds(2, 0.5), []);
    assert.deepEqual(seconds(3, 0.4), []);
    assert.notDeepEqual(seconds(2, 0), []);
  });

  test("joints reach the stated angles at every turn and come back between them", () => {
    for (const body of BODIES)
      for (const degrees of [12, -8])
        assert.deepEqual(joints(`nod-${degrees}`, body, { type: "joint", angles: { head: [degrees, 0, 0] } }, [
          headBends("flexion", actingAt("turn1", "turn2"), degrees),
          headBends("flexion", {
            type: "at", instants: [{ type: "share", from: actingEvent("sway"), to: actingEvent("rest"), share: 0.5 }, actingEvent("rest")],
          }, 0),
        ]), [], `${degrees} ${body}`);
  });

  test("a head circles through its shares of its own ranges", () => {
    const range = AutoMovieHumanDefaultHumanoidRom.head;
    assert.ok(range?.flexion && range.abduction);
    const { flexion, abduction } = range;
    const quarter = (share: number): IMotionFeatureCase.IAt => ({
      type: "at", instants: [{ type: "share", from: actingEvent("sway"), to: actingEvent("rest"), share }],
    });
    for (const body of BODIES)
      for (const share of [0.5, 0.25])
        assert.deepEqual(joints(`circle-${share}`, body, Repeat.jointOrbit({ bones: ["head"], flexion: share, abduction: share }), [
          headBends("flexion", actingAt("turn1", "turn2"), share * flexion.max),
          // Two circles: the first is a quarter and three quarters done at an eighth and three eighths of the window.
          headBends("abduction", quarter(0.375), share * abduction.max),
          headBends("abduction", quarter(0.125), share * abduction.min),
          headBends("flexion", quarter(0.5), 0),
        ]), [], `${share} ${body}`);
  });
});
