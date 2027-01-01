import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { walkerHips } from "../../../internal/test/staging/walkerHips";
import { walkerSteps } from "../../../internal/test/staging/walkerSteps";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionCarrying } from "./AutoMovieMotionCarrying";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const LEVEL: IAutoMovieDirections = { turnX: { type: "held", value: 0 }, turnY: { type: "held", value: 0 }, turnZ: { type: "held", value: 0 } };
const HEIGHT: number = 0.52;
const PAIR = ["named", "beside"] as const;
const TIP: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
const ground = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const cube = (id: string, position: IAutoMovieVector3, velocity?: IAutoMovieVector3) =>
  placeBox({ id, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: position, ...(velocity === undefined ? {} : { velocity }) });
const offset = (body: string, part: string | undefined, position: IAutoMovieVector3): IAutoMovieFrameOffset =>
  ({ type: "offset", from: onPart(body, part), by: { position, rotation: turnedBy("y", 0) } });

describe("Carrying under a manner", (): void => {
  test("slideOnSurface varies its slide time under a manner while keeping contact on the surface", (): void => {
    const surfaceTop: number = TIP.y - 0.08;
    checkVaried({
      seconds: 1.4,
      props: PAIR.flatMap((who) => [
        placeBox({ id: `table-${who}`, half: { x: 0.4, y: surfaceTop / 2, z: 0.25 }, mass: null, at: checkVaried.placed(who, { x: 0, y: surfaceTop / 2, z: TIP.z }) }),
        cube(`load-${who}`, checkVaried.placed(who, { x: 0, y: TIP.y - 0.04, z: TIP.z })),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "end", "tip"],
      act: (who, { lasts }, stop) => [
        AutoMovieMotionCarrying.slideOnSurface({
          ...stop, id: checkVaried.actOf(who), from: STAGE_START, lasts, stance: UNSTATED,
          grips: [{ a: onPart(who, "tip"), b: onPart(`load-${who}`, "top"), hold: OPEN, lead: 0 }],
          surface: { a: onPart(`table-${who}`, "top"), b: onPart(`load-${who}`, "bottom"), hold: { x: { type: "open" }, z: { type: "open" } } },
          way: { points: [{ place: { x: 0.12, y: 0, z: -0.04 } }], attitude: { type: "free" }, pace: { type: "eased" } },
        }),
        AutoMovieMotionContact.rest({
          id: `${who} rests`, from: at(`${checkVaried.actOf(who)}/end`),
          a: offset(`table-${who}`, "top", { x: 0.12, y: 0, z: -0.04 }), b: onPart(`load-${who}`, "bottom"), lasts: null, stance: UNSTATED,
        }),
      ],
      numbers: { lasts: checkVaried.span(0.8, "begin", "end") },
      holds: (played, who) => {
        const end: number = checkVaried.secondOf(played, who, "end");
        const release = [checkVaried.actOf(who) + "/end"];
        assertActJoins(played, who, [null, "tip"], release);
        assertActJoins(played, `load-${who}`, [null, "bottom", "top"], release);
        assertNear(distanceOf(played.frame(`load-${who}`, null, end, "left").position, checkVaried.placed(who, { x: 0.12, y: TIP.y - 0.04, z: TIP.z - 0.04 })), 0, `${who} load reaches end`);
        for (const second of [end / 2, end]) {
          const load = played.frame(`load-${who}`, null, second, "left").position;
          assertNear(load.y, TIP.y - 0.04, `${who} stays on surface at ${second}`);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`load-${who}`, "top", second, "left").position), 0, `${who} holds load at ${second}`);
        }
      },
    });
  });

  test("turn varies its turning time under a manner while keeping the load turning with the holder", (): void => {
    checkVaried({
      seconds: 1.2,
      props: [
        ground,
        ...PAIR.map((who) => cube(`load-${who}`, checkVaried.placed(who, { x: 0, y: HEIGHT + 0.25, z: 0.2 }))),
      ],
      body: (who) => checkVaried.aside(who, placeWalker({ id: who, legs: 4, height: HEIGHT, speed: 0 })),
      cut: ["begin", "end"],
      act: (who, { arrives }, stop) => {
        const end = at(`${checkVaried.actOf(who)}/end`);
        const [firstPivot, ...otherPivots] = walkerHips(4).map(({ x, z }, leg) => ({
          a: offset("ground", "top", checkVaried.placed(who, { x, y: 0, z })), b: onPart(who, `foot${leg}`),
        }));
        const pivots = [firstPivot!, ...otherPivots] as const;
        const grip = { a: offset(who, undefined, { x: 0, y: 0.25, z: 0.2 }), b: onPart(`load-${who}`), lead: 1 };
        return [
          AutoMovieMotionCarrying.turn({
            ...stop, id: checkVaried.actOf(who), from: STAGE_START, arrives, balanced: [who, `load-${who}`],
            grips: [grip], pivots,
            faces: { frame: onPart(who), in: { type: "world" }, facing: 12, spread: { distance: 0.01, angle: 0.5 } },
          }),
          AutoMovieMotionContact.bear({ id: `${who} stands`, from: end, ends: pivots, lasts: null, balanced: [who, `load-${who}`], pose: UNSTATED }),
          AutoMovieMotionContact.hold({ id: `${who} keeps`, from: end, ...grip, lasts: null, stance: UNSTATED }),
        ];
      },
      numbers: { arrives: checkVaried.span(0.8, "begin", "end") },
      holds: (played, who) => {
        const end: number = checkVaried.secondOf(played, who, "end");
        const load = played.frame(`load-${who}`, null, end, "left");
        const trunk = played.frame(who, null, end, "left");
        const settled = [checkVaried.actOf(who) + "/end"];
        assertActJoins(played, who, [null, "foot0", "foot1", "foot2", "foot3"], settled);
        assertActJoins(played, `load-${who}`, [null], settled);
        assertNear((2 * AutoMovieGeometryMath.atan2(load.rotation.y, load.rotation.w) * 180) / Math.PI, 12, `${who} facing`, 0.5);
        assertNear(AutoMovieGeometryMath.hypot(load.position.x - trunk.position.x, load.position.z - trunk.position.z), 0.2, `${who} distance`);
      },
    });
  });

  test.each(["carry", "carryHang"] as const)("%s varies when the load reaches its kept attitude under a manner while walking", (act): void => {
    const speed: number = 0.24;
    const arrival: string = act === "carry" ? "keeps/arrival" : "places0/arrival";
    const { steps, seconds } = walkerSteps({ legs: 4, height: HEIGHT, speed, passes: 1 });
    const start: IAutoMovieVector3 = { x: 0, y: HEIGHT + 0.21, z: 0.2 };
    checkVaried({
      seconds,
      props: [
        ground,
        ...PAIR.map((who) => cube(`load-${who}`, checkVaried.placed(who, start), { x: 0, y: 0, z: speed })),
      ],
      body: (who) => checkVaried.aside(who, placeWalker({ id: who, legs: 4, height: HEIGHT, speed })),
      cut: ["begin", `way/${arrival}`],
      act: (who, { keeps }, stop) => {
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
          balanced: [who, `load-${who}`],
        };
        const base = { ...stop, id: checkVaried.actOf(who), from: STAGE_START };
        const grip = { a: offset(who, undefined, { x: 0, y: 0.25, z: 0.2 }), b: onPart(`load-${who}`, "top"), hold: OPEN, lead: 1 };
        const kept = {
          end: onPart(`load-${who}`), target: { type: "world" as const }, arrives: keeps, stance: UNSTATED,
          hold: { ...LEVEL, x: { type: "open" as const }, y: { type: "open" as const }, z: { type: "open" as const } },
        };
        return [act === "carry"
          ? AutoMovieMotionCarrying.carry({ ...base, steps: renamed, arrival: null, grips: [grip], keeps: kept })
          : AutoMovieMotionCarrying.carryHang({ ...base, loads: [{ grip, place: kept, limb: null }], moves: { type: "walks", steps: renamed } })];
      },
      numbers: { keeps: checkVaried.span(0.8, "begin", `way/${arrival}`) },
      holds: (played, who) => {
        const arrives: number = checkVaried.secondOf(played, who, `way/${arrival}`);
        const end: number = checkVaried.secondOf(played, who, "end");
        const kept = [`${checkVaried.actOf(who)}/way/${arrival}`];
        assertActJoins(played, who, [null], kept);
        assertActJoins(played, `load-${who}`, [null, "top"], kept);
        assertNear(end, seconds, `${who} steps end`);
        for (const [second, side] of [[arrives, "left"], [arrives, "right"], [(arrives + end) / 2, "right"], [end, "left"]] as const) {
          const { position, rotation } = played.frame(`load-${who}`, null, second, side);
          assertNear(distanceOf(position, checkVaried.placed(who, { ...start, z: start.z + speed * second })), 0, `${who} load at ${second}`, 0.003);
          assertNear(AutoMovieGeometryQuaternion.angle(rotation, { x: 0, y: 0, z: 0, w: 1 }), 0, `${who} level at ${second}`, Math.PI / 360);
        }
      },
    });
  });

  test("carryHang varies its standing time and load arrival under a manner", (): void => {
    const place: IAutoMovieVector3 = { x: -0.15, y: 0.82, z: 0.6 };
    checkVaried({
      seconds: 1.6,
      props: [
        ground,
        ...PAIR.flatMap((who) => [
          cube(`kept-${who}`, checkVaried.placed(who, { ...TIP, y: TIP.y - 0.04 })),
          cube(`foot-${who}`, checkVaried.placed(who, { x: 0.5, y: 0.04, z: 0 })),
        ]),
      ],
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { arrives, lasts }) => {
        const end = at(`${checkVaried.actOf(who)}/end`);
        const grip = { a: onPart(who, "tip"), b: onPart(`kept-${who}`, "top"), hold: OPEN };
        const stand = [{ a: offset("ground", "top", checkVaried.placed(who, { x: 0.5, y: 0, z: 0 })), b: onPart(`foot-${who}`, "bottom") }] as const;
        return [
          AutoMovieMotionCarrying.carryHang({
            id: checkVaried.actOf(who), from: STAGE_START,
            moves: { type: "stands", bears: { ends: stand, lasts, balanced: [], pose: UNSTATED } },
            loads: [{ grip, place: { end: onPart(`kept-${who}`, "middle"), target: worldAt(checkVaried.placed(who, place)), arrives, stance: UNSTATED }, limb: null }],
          }),
          AutoMovieMotionContact.bear({ id: `${who} stays`, from: end, ends: stand, lasts: null, balanced: [], pose: UNSTATED }),
          AutoMovieMotionContact.hold({ id: `${who} keeps`, from: end, ...grip, lasts: null, stance: UNSTATED }),
        ];
      },
      numbers: {
        arrives: checkVaried.span(0.6, "begin", "way/places0/arrival"),
        lasts: checkVaried.span(1.2, "begin", "end"),
      },
      holds: (played, who) => {
        const id = checkVaried.actOf(who);
        const joins = [id + "/way/places0/arrival", id + "/end"];
        assertActJoins(played, who, [null, "tip"], joins);
        assertActJoins(played, `kept-${who}`, [null, "top"], joins);
        const arrives: number = checkVaried.secondOf(played, who, "way/places0/arrival");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [arrives, end]) {
          assertNear(distanceOf(played.frame(`kept-${who}`, "middle", second, "left").position, checkVaried.placed(who, place)), 0, `${who} load at ${second}`);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`kept-${who}`, "top", second, "left").position), 0, `${who} grip at ${second}`);
        }
      },
    });
  });
});
