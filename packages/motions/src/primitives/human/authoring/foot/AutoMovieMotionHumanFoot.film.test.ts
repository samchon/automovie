import { AutoMovieArchetypePram } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanoidSocket, IAutoMovieMotionFrameTargetWorld, IAutoMovieMotionHumanOperand } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingDuring, actingEvent } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { satDown } from "../../../../executable/cases/internal/satDown";
import { AutoMovieMotionHumanBase, AutoMovieMotionHumanObject } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanBasePlay } from "../../../../internal/test/motions/humanBasePlay";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFoot as Foot } from "./AutoMovieMotionHumanFoot";

const session = motionSession.file();
const location = here();
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const BODIES = ["m-average", "f-small"] as const;

function socket(name: AutoMovieHumanoidSocket) {
  return { type: "socket", socket: name } as const;
}

/** The point is where it was. */
function stays(name: AutoMovieHumanoidSocket, from: string, to: string): IMotionFeaturePromise {
  return { type: "travel", point: socket(name), from: actingEvent(from), to: actingEvent(to), maximum: SITE };
}

/** The point rises by at least so many metres, or falls when the bound is a maximum. */
function rises(name: AutoMovieHumanoidSocket, from: string, to: string, range: IMotionFeaturePromise.IRange): IMotionFeaturePromise {
  return { type: "travel", measure: "height", point: socket(name), from: actingEvent(from), to: actingEvent(to), ...range };
}

const TURNING = [
  { name: "go", length: 0.6 }, { name: "peak", length: 0.2, event: true }, { name: "down", length: 0.6, event: true }, { name: "flat", length: 0.2, event: true },
];

function moved(
  name: string,
  body: string,
  declare: () => readonly IAutoMovieMotionHumanOperand[],
  promises: readonly IMotionFeaturePromise[],
  phases: readonly playHumanOperand.IPhase[] = TURNING,
  props?: IMotionFeatureCase["props"],
): string[] {
  return playHumanOperand({
    name: `foot-${name}-${body}`, location, performers: [{ subject: "a", body }], phases, declare, promises,
    ...(props === undefined ? {} : { props }),
  }, session);
}

function floor(x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position: { x, y, z }, rotation: AutoMovieGeometryQuaternion.identity() } };
}

describe("feet in the film", () => {
  test("a foot rocks over either end by the stated angle and comes down where it stood", () => {
    for (const body of BODIES)
      for (const [point, fixed, free] of [["ball", "ballLeft", "heelLeft"], ["heel", "heelLeft", "ballLeft"]] as const)
        assert.deepEqual(moved(`rock-${point}`, body, () => [
          Foot.rock({ side: "left", point, angle: 15, start: "start", peak: "peak", holdEnd: "down", end: "flat" }),
        ], [
          stays(fixed, "start", "peak"), stays(fixed, "peak", "down"),
          // A quarter of a foot's length and less stands between the two points; 15 degrees lift one by some centimetres.
          rises(free, "start", "peak", { minimum: 0.02, maximum: 0.08 }), rises(free, "peak", "down", { minimum: -SITE, maximum: SITE }),
          stays(free, "start", "flat"), stays("soleRight", "start", "end"),
        ]), [], `${point} ${body}`);
  });

  test("a foot turns outward on its ball and back again", () => {
    for (const body of BODIES)
      for (const [side, ball, heel, inward] of [["left", "ballLeft", "heelLeft", -1], ["right", "ballRight", "heelRight", 1]] as const)
        assert.deepEqual(moved(`pivot-${side}`, body, () => [
          Foot.pivot({ side, point: "ball", yaw: 20, heel: 10, start: "start", end: "peak", back: "flat" }),
        ], [
          stays(ball, "start", "peak"),
          { type: "travel", point: socket(heel), from: actingEvent("start"), to: actingEvent("peak"), along: { x: inward, y: 0, z: 0 }, minimum: 0.02 },
          rises(heel, "start", "peak", { minimum: 0.01 }), stays(heel, "start", "flat"),
        ]), [], `${side} ${body}`);
  });

  test("a planted foot and a kept one stay for their window, and a rest of the leg moves freely", () => {
    for (const body of BODIES) {
      assert.deepEqual(moved("plant", body, () => [
        Foot.plant({ side: "left", target: floor(0.14, 0, 0.12), point: "ball", start: "start", end: "end", fall: 0 }),
      ], [
        { type: "meet", a: socket("ballLeft"), b: { type: "world", point: { x: 0.14, y: 0, z: 0.12 } }, during: actingDuring("peak", "end") },
        { type: "contact", part: "leftFoot", open: true, during: actingAt("peak") },
      ]), [], body);
      assert.deepEqual(moved("keep", body, () => [Foot.keep({ side: "left", end: "end" })], [
        stays("ballLeft", "start", "end"), stays("heelLeft", "start", "end"), { type: "contact", part: "leftFoot", open: true, during: actingDuring("start", "end") },
      ]), [], body);
      assert.notDeepEqual(moved("plant-out-of-reach", body, () => [
        Foot.plant({ side: "left", target: floor(0.1, 0, 3), point: "ball", start: "start", end: "end", fall: 0 }),
      ], [stays("soleRight", "start", "end")]), [], body);
    }
  });

  test("a printed step goes its shares of the shoulder's width beside the entered sole, on either lead and any body", () => {
    // A fortieth of half a shoulder's width is under the 5 mm of the site tolerance on a grown body.
    const went = (name: AutoMovieHumanoidSocket, along: { x: number; y: number; z: number }, halves: number): IMotionFeaturePromise => ({
      type: "travel", point: socket(name), from: actingEvent("start"), to: actingEvent("end"), along,
      minimum: halves - 0.025, maximum: halves + 0.025, per: { measures: ["shoulderHalfWidth"] },
    });
    for (const body of BODIES)
      for (const [lead, moving, still, out] of [["left", "soleLeft", "soleRight", 1], ["right", "soleRight", "soleLeft", -1]] as const) {
        const stepped = (ahead: number): string[] => playHumanOperand.feature({
          name: `foot-pattern-${lead}-${ahead * 100}-${body}`, location, performers: [{ subject: "a", body }],
          composition: AutoMovieMotionHumanChain.subject("a").play({
            id: "act", location,
            ...humanBasePlay(AutoMovieMotionHumanBase.footwork<string>({
              start: "start", end: "end",
              ...Foot.pattern<string>({ lead, pattern: [[true, 0.2, ahead]], windows: [{ leave: "leave", time: "land" }], clearance: 0.03 }),
            }), [
              { name: "wait", length: 0.4, fixed: true }, { name: "leave", length: 0.4, fixed: true }, { name: "land", length: 0.4, fixed: true },
            ]),
          }),
          promises: [
            went(moving, { x: 0, y: 0, z: 1 }, 2 * ahead), went(moving, { x: -out, y: 0, z: 0 }, 0.4), stays(still, "start", "end"),
            { type: "contact", part: lead === "left" ? "leftFoot" : "rightFoot", open: false, during: { type: "at", instants: [{ type: "share", from: actingEvent("leave"), to: actingEvent("land"), share: 0.5 }] } },
          ],
        }, session);
        assert.deepEqual(stepped(0.5), [], `${lead} ${body}`);
        assert.notDeepEqual(stepped(6), [], `${lead} ${body}`);
      }
  });

  test("a foot bears where it was entered, on its sole or its ball", () => {
    for (const body of BODIES) {
      const borne = (name: string, point?: "ball"): string[] => playHumanOperand.feature({
        name: `foot-entered-${name}-${body}`, location, performers: [{ subject: "a", body }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "act", location,
          ...humanBasePlay(AutoMovieMotionHumanBase.support<string>({
            contacts: (["left", "right"] as const).map((side) => ({ ...Foot.entryContact(side, point), start: "start", end: "end" })),
          }), [{ name: "hold", length: 0.6, fixed: true }]),
        }),
        promises: (["left", "right"] as const).flatMap((side): IMotionFeaturePromise[] => [
          { type: "contact", part: `${side}Foot`, open: true, during: actingDuring("start", "end") },
          stays(side === "left" ? "ballLeft" : "ballRight", "start", "end"),
        ]),
      }, session);
      assert.deepEqual(borne("sole"), [], body);
      assert.deepEqual(borne("ball", "ball"), [], body);
    }
  });

  test("a foot slides the stated way along the floor", () => {
    for (const body of BODIES)
      assert.deepEqual(moved("slide", body, () => [
        Foot.slide({ side: "left", start: "start", end: "peak", along: { x: 0.03, y: 0, z: 0.06 }, part: "sole" }),
      ], [
        { type: "travel", point: socket("soleLeft"), from: actingEvent("start"), to: actingEvent("peak"), along: { x: 0, y: 0, z: 1 }, minimum: 0.06 - SITE, maximum: 0.06 + SITE },
        { type: "travel", point: socket("soleLeft"), from: actingEvent("start"), to: actingEvent("peak"), along: { x: 1, y: 0, z: 0 }, minimum: 0.03 - SITE, maximum: 0.03 + SITE },
        rises("soleLeft", "start", "peak", { minimum: -SITE, maximum: SITE }),
      ]), [], body);
  });

  test("a heel bounces by count or by rate over a ball that stays, from a chair, and a broken beat is refused", () => {
    const beats = [0.25, 0.75].map((share) => ({ type: "share", from: actingEvent("start"), to: actingEvent("end"), share }) as const);
    const bounced = (name: string, body: string, bounce: Parameters<typeof Foot.bounce<string>>[0], range: IMotionFeaturePromise.IRange) =>
      playHumanOperand.feature({
        name: `foot-bounce-${name}-${body}`, location, performers: [{ subject: "a", body }],
        fitted: (measure) => {
          const { chain, props } = satDown(measure);
          return {
            props,
            composition: playHumanOperand.compose({ location, before: () => chain, phases: [{ name: "beat", length: 1 }], declare: () => [Foot.bounce(bounce)] }),
          };
        },
        promises: [
          ...beats.map((to): IMotionFeaturePromise => ({ type: "travel", measure: "height", point: socket("heelLeft"), from: actingEvent("start"), to, ...range })),
          stays("heelLeft", "start", "end"),
          ...beats.map((to): IMotionFeaturePromise => ({ type: "travel", point: socket("ballLeft"), from: actingEvent("start"), to, maximum: SITE })),
        ],
      }, session);
    const window = { side: "left", start: "start", end: "end" } as const;
    for (const body of BODIES) {
      assert.deepEqual(bounced("count", body, { ...window, count: 2, angle: 10 }, { minimum: 0.01 }), [], body);
      assert.deepEqual(bounced("rate", body, { ...window, rate: 2, lift: 0.03 }, { minimum: 0.03 - SITE, maximum: 0.03 + SITE }), [], body);
      assert.notDeepEqual(bounced("half-a-beat", body, { ...window, rate: 1.5, lift: 0.03 }, { minimum: 0 }), [], body);
    }
  });

  test("a pedal goes down under the ball by its share of the travel and comes up with it", () => {
    const pram = AutoMovieMotionHumanObject.prop({
      id: "pram", location, fixed: true,
      subject: AutoMovieArchetypePram.create({
        location, id: "pram", clearance: 0.25, depth: 0.25, floor: 0.04, reach: 0.3, grip: 0.03,
        brake: { travel: 25, pedalLength: 0.1, pedalWidth: 0.08 },
      }, 1),
      frame: { position: { x: 0.1, y: 0, z: 0.75 }, rotation: AutoMovieGeometryQuaternion.identity() },
    });
    const pedal = { type: "site", prop: "pram", site: "brakePedal" } as const;
    const press = (body: string, share: number, minimum: number, maximum: number): string[] => moved(`pedal-${share * 100}`, body, () => [
      Foot.pedal({
        side: "right", target: { type: "site", entity: "pram", site: "brakePedal" }, articulation: "brakePedal",
        presses: [{ attack: 0.7, start: 1, end: 1.3, released: 1.6, share }], staging: { start: 0.1, end: 2.2, clearance: 0.05 },
      }),
    ], [
      { type: "travel", measure: "height", point: pedal, from: actingEvent("on"), to: actingEvent("down"), minimum, maximum },
      { type: "meet", a: socket("ballRight"), b: pedal, during: actingAt("on", "down"), within: 0.05 },
      { type: "travel", point: pedal, from: actingEvent("start"), to: actingEvent("up"), maximum: SITE },
      stays("soleRight", "start", "end"),
    ], [{ name: "step", length: 0.7 }, { name: "on", length: 0.3, event: true }, { name: "down", length: 0.6, event: true }, { name: "up", length: 0.6, event: true }, { name: "back", length: 0.1 }], [pram]);
    for (const body of BODIES) {
      assert.deepEqual(press(body, 1, -0.08, -0.015), [], body);
      assert.deepEqual(press(body, 0.4, -0.03, -0.005), [], body);
      assert.notDeepEqual(press(body, 1.5, -1, 1), [], body);
    }
  });
});
