import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionSocial } from "./AutoMovieMotionSocial";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.45 };
const PAIR = ["named", "beside"] as const;
const ground = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const box = (id: string, position: IAutoMovieVector3) => placeBox({ id, half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: position });
const attends = (id: string, target: string) => ({ frame: onPart(id, "tip"), axis: { x: 0, y: 1, z: 0 }, toward: onPart(target, "middle"), within: 2 });

function missOf(played: IPlayedActs, id: string, target: string, second: number): number {
  const { position, rotation: { x, y, z, w } } = played.frame(id, "tip", second);
  const { position: aim } = played.frame(target, "middle", second);
  const way = [aim.x - position.x, aim.y - position.y, aim.z - position.z] as const;
  return (AutoMovieGeometryMath.acos((2 * (x * y - z * w) * way[0] + (1 - 2 * (x * x + z * z)) * way[1] + 2 * (y * z + x * w) * way[2]) / AutoMovieGeometryMath.hypot(...way)) * 180) / Math.PI;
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
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { arrives, stamps, presses, returns }) => [AutoMovieMotionSocial.pinkyPromise({
        id: checkVaried.actOf(who), from: STAGE_START, arrives, receives: UNSTATED, bearings: [], balanced: [],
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
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: { x: 0.4, y: 0, z: 0 } })),
      act: (who, { period, opens, stays, returns }) => [AutoMovieMotionSocial.rockPaperScissors({
        id: checkVaried.actOf(who), from: STAGE_START, stance: { bearings: [], balanced: [] },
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
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { arrives, stays, returns }) => [AutoMovieMotionSocial.secretHandshake({
        id: checkVaried.actOf(who), from: STAGE_START, stance: { bearings: [], balanced: [] },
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
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.4, at: ORIGIN })),
      act: (who, { arrives, lasts }) => [AutoMovieMotionSocial.turnToSpeaker({
        id: checkVaried.actOf(who), from: STAGE_START, pivot: null, lasts,
        looks: [{ ...attends(who, `speaker-${who}`), begins: 0, arrives }],
      })],
      numbers: {
        arrives: checkVaried.span(0.5, "begin", "faced"),
        lasts: checkVaried.span(0.6, "faced", "end"),
      },
      holds: (played, who) => {
        const faced: number = checkVaried.secondOf(played, who, "faced");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [faced, end]) assert.ok(missOf(played, who, `speaker-${who}`, second) <= 2.5, `${who} looks at ${second}`);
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
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.4, at: ORIGIN })),
      act: (who, { arrives0, stays0, arrives1, stays1 }) => [AutoMovieMotionSocial.doubleTake({
        id: checkVaried.actOf(who), from: STAGE_START,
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
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { leans, stays, returns }) => [AutoMovieMotionSocial.peek({
        id: checkVaried.actOf(who), from: STAGE_START,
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
      body: (who) => checkVaried.aside(who, placeWalker({ id: who, legs: 4, height: 0.52, speed })),
      act: (who, { begins, arrives }) => {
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
          id: checkVaried.actOf(who), from: STAGE_START, steps: renamed, gaps: [], parts: [],
          shows: [{ begins, bends: [{ coordinate: { body: `member-${who}`, of: "bend" }, value: -30 }], arrives, lasts: 0.3 }],
        })];
      },
      numbers: {
        begins: { ...checkVaried.span(0.4, "begin", "way/shows0/begin"), spread: 0.15 },
        arrives: checkVaried.span(0.4, "way/shows0/begin", "way/shows0/arrival"),
      },
      holds: (played, who) => {
        const arrives: number = checkVaried.secondOf(played, who, "way/shows0/arrival");
        assertNear(played.second(`${checkVaried.actOf(who)}/end`), seconds, `${who} ends with steps`);
        assertNear(played.value(`member-${who}`, "bend", arrives), -30, `${who} narrowed`, 0.51);
        assertNear(played.frame(who, null, 1.0).position.z, speed * 1.0, `${who} walks`, 0.003);
      },
    });
  });
});
