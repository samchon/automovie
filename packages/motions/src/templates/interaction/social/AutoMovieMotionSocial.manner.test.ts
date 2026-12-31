import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { missOf } from "../../../internal/test/staging/missOf";
import { pivotOf } from "../../../internal/test/staging/pivotOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { walkerHips } from "../../../internal/test/staging/walkerHips";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionSocial } from "./AutoMovieMotionSocial";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.45 };
const PAIR = ["named", "beside"] as const;
const ground = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const box = (id: string, position: IAutoMovieVector3) => placeBox({ id, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: position });
const attends = (id: string, target: string) => ({ frame: onPart(id, "tip"), axis: { x: 0, y: 1, z: 0 }, toward: onPart(target, "middle"), within: 2 });

/** Both sides of a shared cue, including each partner touched by the act. */
function checkJoins(played: Required<IPlayedActs>, who: checkVaried.Who, beats: string[], others: string[] = []): void {
  const moments = beats.map((name) => checkVaried.actOf(who) + "/" + name);
  for (const body of [who, ...others]) assertActJoins(played, body, [null, "tip"], moments);
}

describe("Social under a manner", (): void => {
  test("pinkyPromise varies its hook, stamp, press and return times under a manner", (): void => {
    checkVaried({
      seconds: 2.8,
      props: PAIR.flatMap((who) => [
        placeReacher({ id: `two-${who}`, length: 0.5, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 }),
        placeReacher({ id: `thumb-${who}`, length: 0.5, at: checkVaried.placed(who, { x: 1, y: 0, z: 0 }) }),
        placeReacher({ id: `other-${who}`, length: 0.5, at: checkVaried.placed(who, { x: 1, y: 0, z: 1.2 }), facing: 180 }),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: who === "named" ? 0.5 : 0.45, at: ORIGIN })),
      cut: ["begin", "contact", "tip"],
      act: (who, { arrives, stamps, presses, returns }, stop) => [AutoMovieMotionSocial.pinkyPromise({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, arrives, receives: UNSTATED, bearings: [], balanced: [],
        offers: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, MEETS)), arrives, stance: UNSTATED },
        hook: { clasp: { a: onPart(who, "tip"), b: onPart(`two-${who}`, "tip"), hold: OPEN, lead: 1 }, closes: [], loads: 0.1, shake: null },
        stamp: { a: onPart(`thumb-${who}`, "tip"), b: onPart(`other-${who}`, "tip"), hold: OPEN }, stamps, presses,
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, BACK)), arrives: returns, stance: UNSTATED }],
      })],
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "contact"),
        stamps: checkVaried.span(0.4, "way/hooks/shaken", "stamped"),
        presses: checkVaried.span(0.3, "stamped", "leaves"),
        returns: checkVaried.span(0.4, "leaves", "end"),
      },
      holds: (played, who) => {
        checkJoins(played, who, ["contact", "way/hooks/shaken", "stamped", "leaves", "end"], [`two-${who}`, `thumb-${who}`, `other-${who}`]);
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const stamped: number = checkVaried.secondOf(played, who, "stamped");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [contact, stamped, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`two-${who}`, "tip", second, "left").position), 0, `${who} hooked at ${second}`);
        }
        for (const second of [stamped, leaves]) {
          assertNear(distanceOf(played.frame(`thumb-${who}`, "tip", second, "left").position, played.frame(`other-${who}`, "tip", second, "left").position), 0, `${who} stamped at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, BACK)), 0, `${who} returns`);
      },
    });
  });

  test("rockPaperScissors varies its pump period, sign opening, stay and return times under a manner", (): void => {
    const low: IAutoMovieVector3 = { x: 0.4, y: 0.7, z: 0.6 };
    const high: IAutoMovieVector3 = { ...low, y: 0.9 };
    const back: IAutoMovieVector3 = { x: 0.4, y: 0.85, z: 0.45 };
    checkVaried({
      seconds: 2.8,
      props: PAIR.map((who) => placeReacher({ id: `member-${who}`, length: 0.3, at: checkVaried.placed(who, { x: 2, y: 0, z: 0 }) })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: who === "named" ? 0.5 : 0.45, at: { x: 0.4, y: 0, z: 0 } })),
      cut: ["begin", "thrown", "tip", 1 / 8],
      act: (who, { period, opens, stays, returns }, stop) => [AutoMovieMotionSocial.rockPaperScissors({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, stance: { bearings: [], balanced: [] },
        signs: [{ coordinate: { body: `member-${who}`, of: "bend" }, value: -30 }], opens, stays,
        pumps: {
          period: { least: period, most: period }, count: 2, touches: [],
          places: [
            { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, high)), share: 0.5, sets: null },
            { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, low)), share: 1, sets: null },
          ],
        },
        places: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, low)), stance: UNSTATED }],
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: returns, stance: UNSTATED }],
      })],
      numbers: {
        period: checkVaried.span(0.5, "begin", "thrown", 2),
        opens: checkVaried.span(0.3, "thrown", "shown"),
        stays: checkVaried.span(0.4, "shown", "leaves"),
        returns: checkVaried.span(0.4, "leaves", "end"),
      },
      holds: (played, who) => {
        checkJoins(played, who, ["thrown", "shown", "leaves", "end"], [`member-${who}`]);
        const thrown: number = checkVaried.secondOf(played, who, "thrown");
        const shown: number = checkVaried.secondOf(played, who, "shown");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const end: number = checkVaried.secondOf(played, who, "end");
        assertNear(played.value(`member-${who}`, "bend", thrown), -80, `${who} closed at thrown`, 0.51);
        for (const second of [shown, leaves]) assertNear(played.value(`member-${who}`, "bend", second), -30, `${who} sign at ${second}`, 0.51);
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, back)), 0, `${who} returns`);
      },
    });
  });

  test("secretHandshake varies its beat arrival, stay and return times under a manner", (): void => {
    checkVaried({
      seconds: 2.5,
      props: PAIR.map((who) => placeReacher({ id: `palms-${who}`, length: 0.5, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: who === "named" ? 0.5 : 0.45, at: ORIGIN })),
      // The draw starts at contact and takes 0.35 s. Release the moving clasp.
      cut: ["contact0", "leaves0", "tip", 0.25],
      act: (who, { arrives, stays, returns }, stop) => [AutoMovieMotionSocial.secretHandshake({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, stance: { bearings: [], balanced: [] },
        beats: [{
          meets: [{ grip: { a: onPart(who, "tip"), b: onPart(`palms-${who}`, "tip"), hold: OPEN, lead: 1 }, closes: null }],
          arrives, loads: 0.1, stays,
          draws: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, MEETS)), arrives: 0.35, stance: UNSTATED }],
          pose: UNSTATED,
        }],
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, BACK)), arrives: returns, stance: UNSTATED }],
      })],
      numbers: {
        arrives: checkVaried.span(0.7, "begin", "contact0"),
        stays: checkVaried.span(0.5, "contact0", "leaves0"),
        returns: checkVaried.span(0.4, "leaves0", "end"),
      },
      holds: (played, who) => {
        checkJoins(played, who, ["contact0", "leaves0", "end"], [`palms-${who}`]);
        const contact: number = checkVaried.secondOf(played, who, "contact0");
        const leaves: number = checkVaried.secondOf(played, who, "leaves0");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [contact, (contact + leaves) / 2, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`palms-${who}`, "tip", second, "left").position), 0, `${who} clasps at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, BACK)), 0, `${who} returns`);
      },
    });
  });

  test("turnToSpeaker varies its look arrival and hold times under a manner", (): void => {
    checkVaried({
      seconds: 1.8,
      props: PAIR.map((who) => box(`speaker-${who}`, checkVaried.placed(who, { x: 0.5, y: 1, z: 2 }))),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: who === "named" ? 0.4 : 0.45, at: ORIGIN })),
      cut: ["begin", "faced", "tip"],
      act: (who, { arrives, lasts }, stop) => [AutoMovieMotionSocial.turnToSpeaker({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, pivot: null, lasts,
        looks: [{ ...attends(who, `speaker-${who}`), begins: 0, arrives }],
      })],
      numbers: {
        arrives: checkVaried.span(0.5, "begin", "faced"),
        lasts: checkVaried.span(0.6, "faced", "end"),
      },
      holds: (played, who) => {
        checkJoins(played, who, ["faced", "end"]);
        const faced: number = checkVaried.secondOf(played, who, "faced");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [faced, end]) assert.ok(missOf(played, who, `speaker-${who}`, second) <= 2.5, `${who} looks at ${second}`);
      },
    });
  });

  test("the shared crouch and dwell vary for one jumping pair while both pairs meet and land", () => {
    const { actOf, placed, secondOf, span } = checkVaried;
    const partner = (who: string) => who + " partner";
    const jumper = (who: checkVaried.Who, other: boolean) => placeWalker({
      id: other ? partner(who) : who, legs: 4, height: 0.52, speed: 0, isSlender: who === "beside", x: placed(who, ORIGIN).x + (other ? 0.3 : 0),
    });
    checkVaried({
      seconds: 2, props: [ground, ...PAIR.map((who) => jumper(who, true))],
      body: (who) => jumper(who, false),
      numbers: { crouches: span(0.4, "begin", "low"), dwell: span(0.05, "contact", "parts") },
      cut: ["begin", "low", "flank0"],
      act: (who, { crouches, dwell }, stop) => {
        const jump = (id: string, x: number): AutoMovieMotionSocial.IChestBump.IJump => {
          const feet = walkerHips(4).map((hip, i) => ({
            a: { type: "offset" as const, from: onPart("ground", "top"), by: { position: { ...hip, x: x + hip.x }, rotation: LEVEL } },
            b: onPart(id, "foot" + i),
          }));
          return {
            leaves: feet, lands: feet, turns: null, air: UNSTATED,
            low: { ...UNSTATED, root: {
              frame: onPart(id), in: { type: "world" }, place: { x, y: 0.4, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 },
            } },
          };
        };
        const x = placed(who, ORIGIN).x;
        const first = jump(who, x);
        const second = jump(partner(who), x + 0.3);
        // The two pairs finish at different times. Each keeps its own four footholds after the timed stand.
        const stay = (id: string, atX: number, { lands }: AutoMovieMotionSocial.IChestBump.IJump) =>
          AutoMovieMotionContact.bear({
            id: id + " stands", from: at(actOf(who) + "/end"), lasts: null,
            ends: [lands[0]!, ...lands.slice(1)], balanced: [id],
            pose: { ...UNSTATED, root: {
              frame: onPart(id), in: { type: "world" }, place: { x: atX, y: 0.52, z: 0 }, facing: 0, spread: { distance: 0.01, angle: 1 },
            } },
          });
        return [AutoMovieMotionSocial.chestBump({
          ...stop, id: actOf(who), from: STAGE_START, jumps: [first, second],
          crouches, pushes: 0.25, flies: 0.4, share: 0.5, dwell, lasts: 0.5,
          meets: [{ a: onPart(who, "flank0"), b: onPart(partner(who), "flank1"), hold: OPEN }],
        }), stay(who, x, first), stay(partner(who), x + 0.3, second)];
      },
      holds: (played, who) => {
        const t = (beat: string) => secondOf(played, who, beat);
        const beats = ["low", "leave", "contact", "parts", "land", "end"].map((beat) => actOf(who) + "/" + beat);
        assertNear(t("leave") - t("low"), 0.25, "push");
        assertNear(t("contact") - t("leave"), 0.2, "meet halfway through flight");
        assertNear(t("land") - t("contact"), 0.2, "dwell does not delay landing");
        for (const second of [t("contact"), (t("contact") + t("parts")) / 2, t("parts")])
          assertNear(distanceOf(played.frame(who, "flank0", second).position, played.frame(partner(who), "flank1", second).position), 0, "flanks meet");
        for (const id of [who, partner(who)]) {
          assertActJoins(played, id, [null, "foot0", "foot1", "foot2", "foot3"], beats);
          const height = (at: number) => played.frame(id, null, at).position.y;
          assertNear(height(t("contact")), (height(t("leave")) + height(t("land"))) / 2 + 9.81 * 0.4 ** 2 / 8, id + " flight apex");
          for (let i = 0; i < 4; ++i) {
            const foot = "foot" + i;
            const start = played.frame(id, foot, 0).position;
            for (const second of [t("land"), t("end"), 1.9])
              assertNear(distanceOf(played.frame(id, foot, second).position, start), 0, id + " stands on " + foot + " at " + second);
          }
        }
      },
    });
  });

  test("the pivot sets the time of facing the speaker and comes to rest on the same feet", () => {
    const { actOf, placed, secondOf, span } = checkVaried;
    checkVaried({
      seconds: 1.8,
      body: (who) => placeWalker({ id: who, legs: 4, height: 0.52, speed: 0, isSlender: who === "beside", x: placed(who, ORIGIN).x }),
      props: [ground, ...PAIR.flatMap((who) => [
        placeReacher({ id: "eyes-" + who, length: 0.4, at: placed(who, { x: 1, y: 0, z: 0 }) }),
        box("speaker-" + who, placed(who, { x: 1.3, y: 1, z: 2 })),
      ])],
      numbers: { arrives: span(0.8, "way/pivotsFrom", "faced") },
      cut: ["way/pivotsFrom", "faced", "foot0"],
      act: (who, { arrives }, stop) => {
        const pivots = walkerHips(4).map(({ x, z }, i) => ({
          a: { type: "offset" as const, from: onPart("ground", "top"), by: { position: placed(who, { x, y: 0, z }), rotation: LEVEL } },
          b: onPart(who, "foot" + i),
        }));
        const [first, ...rest] = pivots;
        assert.ok(first);
        const stand = { ends: [first, ...rest], pose: UNSTATED, balanced: [] } as const;
        return [
          AutoMovieMotionSocial.turnToSpeaker({
            ...stop, id: actOf(who), from: STAGE_START, lasts: 0.4,
            looks: [{ ...attends("eyes-" + who, "speaker-" + who), begins: 0, arrives: 0.5 }],
            pivot: {
              begins: 0.2, arrives, balanced: [who], pivots,
              faces: { frame: onPart(who), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
            },
          }),
          AutoMovieMotionContact.bear({ ...stand, id: who + " waits", from: STAGE_START, lasts: 0.2 }),
          AutoMovieMotionContact.bear({ ...stand, id: who + " stays", from: at(actOf(who) + "/faced"), lasts: null }),
        ];
      },
      holds: (played, who) => {
        const angle = (second: number, side: "left" | "right") =>
          pivotOf(played.frame(who, null, second, side).rotation);
        assertActJoins(played, who, [null, "foot0", "foot1", "foot2", "foot3"], ["way/pivotsFrom", "faced", "end"].map((name) => actOf(who) + "/" + name));
        for (const [name, yaw] of [["way/pivotsFrom", 0], ["faced", 12]] as const) {
          const t = secondOf(played, who, name);
          for (const side of ["left", "right"] as const) {
            const dt = side === "left" ? -1e-6 : 1e-6;
            assertNear(angle(t, side), yaw, who + " at " + name, 0.5);
            assertNear((angle(t + dt, side) - angle(t, side)) / dt, 0, who + " yaw speed at " + name + " from " + side, 0.5);
            for (let i = 0; i < 4; ++i) {
              const foot = "foot" + i;
              assertNear(distanceOf(played.frame(who, foot, t, side).position, played.frame(who, foot, 0).position), 0, foot);
            }
          }
        }
      },
    });
  });

  test("doubleTake varies its look and hold times under a manner", (): void => {
    checkVaried({
      seconds: 2.4,
      props: PAIR.flatMap((who) => [
        box(`sight-${who}`, checkVaried.placed(who, { x: 0.6, y: 1, z: 2 })),
        box(`away-${who}`, checkVaried.placed(who, { x: -0.6, y: 1, z: 2 })),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: who === "named" ? 0.4 : 0.45, at: ORIGIN })),
      cut: ["leaves0", "arrival1", "tip"],
      act: (who, { arrives0, stays0, arrives1, stays1 }, stop) => [AutoMovieMotionSocial.doubleTake({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        takes: [
          { looks: [attends(who, `sight-${who}`)], arrives: arrives0, stays: stays0, shows: null },
          { looks: [attends(who, `away-${who}`)], arrives: arrives1, stays: stays1, shows: null },
        ],
      })],
      numbers: {
        arrives0: checkVaried.span(0.5, "begin", "arrival0"),
        stays0: checkVaried.span(0.3, "arrival0", "leaves0"),
        arrives1: checkVaried.span(0.5, "leaves0", "arrival1"),
        stays1: checkVaried.span(0.4, "arrival1", "end"),
      },
      holds: (played, who) => {
        checkJoins(played, who, ["arrival0", "leaves0", "arrival1", "leaves1"]);
        const a0: number = checkVaried.secondOf(played, who, "arrival0");
        const l0: number = checkVaried.secondOf(played, who, "leaves0");
        const a1: number = checkVaried.secondOf(played, who, "arrival1");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [a0, l0]) assert.ok(missOf(played, who, `sight-${who}`, second) <= 2.5, `${who} first look at ${second}`);
        for (const second of [a1, end]) assert.ok(missOf(played, who, `away-${who}`, second) <= 2.5, `${who} second look at ${second}`);
      },
    });
  });

  test("peek varies its lean, stay and return times under a manner", (): void => {
    checkVaried({
      seconds: 2.2,
      props: PAIR.flatMap((who) => [
        placeReacher({ id: `eyes-${who}`, length: 0.4, at: checkVaried.placed(who, { x: 1, y: 0, z: 0 }) }),
        box(`sight-${who}`, checkVaried.placed(who, { x: 1.3, y: 1, z: 2 })),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: who === "named" ? 0.5 : 0.45, at: ORIGIN })),
      cut: ["begin", "out", "tip"],
      act: (who, { leans, stays, returns }, stop) => [AutoMovieMotionSocial.peek({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        leans: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, MEETS)), arrives: leans, stance: UNSTATED },
        looks: [attends(`eyes-${who}`, `sight-${who}`)], rests: [], stays,
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, BACK)), arrives: returns, stance: UNSTATED }],
        stance: { bearings: [], balanced: [] },
      })],
      numbers: {
        leans: checkVaried.span(0.7, "begin", "out"),
        stays: checkVaried.span(0.5, "out", "leaves"),
        returns: checkVaried.span(0.4, "leaves", "end"),
      },
      holds: (played, who) => {
        checkJoins(played, who, ["out", "leaves", "end"], [`eyes-${who}`]);
        const out: number = checkVaried.secondOf(played, who, "out");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [out, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, checkVaried.placed(who, MEETS)), 0, `${who} out at ${second}`);
          assert.ok(missOf(played, `eyes-${who}`, `sight-${who}`, second) <= 2.5, `${who} looks at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, BACK)), 0, `${who} returns`);
      },
    });
  });

  test("crowdNavigate varies its narrowing show timing under a manner while walking", (): void => {
    const speed: number = 0.24;
    const { steps, seconds } = walkerSteps({ legs: 4, height: 0.52, speed, passes: 1 });
    checkVaried({
      seconds,
      props: [
        ground,
        ...PAIR.map((who) => placeReacher({ id: `member-${who}`, length: 0.3, at: checkVaried.placed(who, { x: 1.5, y: 0, z: 0 }) })),
      ],
      body: (who) => checkVaried.aside(who, placeWalker({ id: who, legs: 4, height: 0.52, speed, isSlender: who === "beside" })),
      cut: ["way/shows0/begin", "way/shows0/arrival", "foot0"],
      act: (who, { begins, arrives }, stop) => {
        const shiftSpot = (a: (typeof steps.ends)[number]["contacts"][number]["a"]) =>
          a.type === "offset" ? { ...a, by: { ...a.by, position: checkVaried.placed(who, a.by.position) } } : a;
        const [first, ...others] = steps.ends.map((one) => {
          const [c0, ...cRest] = one.contacts.map((c) => ({ ...c, a: shiftSpot(c.a), b: c.b.type === "body" ? { ...c.b, body: who } : c.b }));
          return { ...one, contacts: [c0!, ...cRest] as const };
        });
        const renamed = {
          ...steps,
          ends: [first!, ...others] as typeof steps.ends,
          beside: steps.beside.map((c) => ({ ...c, a: shiftSpot(c.a), b: c.b.type === "body" ? { ...c.b, body: who } : c.b })),
          carrier: steps.carrier === null || steps.carrier.course.type !== "points" ? steps.carrier : {
            ...steps.carrier,
            course: {
              ...steps.carrier.course,
              frame: onPart(who),
              points: steps.carrier.course.points.map((pt) => ({ ...pt, place: checkVaried.placed(who, pt.place) })) as typeof steps.carrier.course.points,
            },
          },
          balanced: [who],
        };
        return [AutoMovieMotionSocial.crowdNavigate({
          ...stop, id: checkVaried.actOf(who), from: STAGE_START, steps: renamed, gaps: [], parts: [],
          shows: [{ begins, bends: [{ coordinate: { body: `member-${who}`, of: "bend" }, value: -30 }], arrives, lasts: 0.3 }],
        })];
      },
      numbers: {
        begins: { ...checkVaried.span(0.4, "begin", "way/shows0/begin"), spread: 0.15 },
        arrives: checkVaried.span(0.4, "way/shows0/begin", "way/shows0/arrival"),
      },
      holds: (played, who) => {
        const moments = ["way/shows0/begin", "way/shows0/arrival", "way/shows0/end"].map((name) => checkVaried.actOf(who) + "/" + name);
        assertActJoins(played, who, [null, "foot0", "foot1", "foot2", "foot3"], moments);
        assertActJoins(played, `member-${who}`, [null, "tip"], moments);
        const arrives: number = checkVaried.secondOf(played, who, "way/shows0/arrival");
        assertNear(played.second(`${checkVaried.actOf(who)}/end`), seconds, `${who} ends with steps`);
        assertNear(played.value(`member-${who}`, "bend", arrives), -30, `${who} narrowed`, 0.51);
        assertNear(played.frame(who, null, 1.0).position.z, speed * 1.0, `${who} walks`, 0.003);
      },
    });
  });
});
