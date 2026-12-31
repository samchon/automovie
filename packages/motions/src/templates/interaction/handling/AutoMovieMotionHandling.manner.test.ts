import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieRigLink, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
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
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionHandling } from "./AutoMovieMotionHandling";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const PAIR = ["named", "beside"] as const;
const LIES: IAutoMovieVector3 = { x: 0.15, y: 0.64, z: 0.6 };
const CARRIED: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.5 };
const TIP: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
const onTable = (who: checkVaried.Who, x: number, z: number): IAutoMovieFrameReference =>
  ({ type: "offset", from: onPart(`table-${who}`, "top"), by: { position: { x, y: 0, z }, rotation: LEVEL } });
const table = (who: checkVaried.Who) => placeBox({ id: `table-${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.3, z: 0.65 }) });
const cube = (who: checkVaried.Who, position: IAutoMovieVector3) => placeBox({ id: `cube-${who}`, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: checkVaried.placed(who, position) });

const JUG: IAutoMovieRig = {
  type: "rig", id: "jug",
  links: [{ id: "mast", mass: null, solids: [] }, ...["sledge", "cup"].map((id): IAutoMovieRigLink => ({ id, solids: [], mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN } }))],
  joints: [
    {
      id: "raise", parent: "mast", child: "sledge", frame: { position: ORIGIN, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 2 }, rest: 1 }] },
    },
    {
      id: "tip", parent: "sledge", child: "cup", frame: { position: ORIGIN, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -120, most: 120 }, rest: 0 }] },
    },
  ],
  sites: [{ id: "lip", surface: { type: "point" }, on: { type: "link", id: "cup", frame: { position: ORIGIN, rotation: LEVEL } } }],
};

describe("Handling under a manner", (): void => {
  test("pickUp varies its approach, load and carry times under a manner", (): void => {
    checkVaried({
      seconds: 2.5,
      props: PAIR.flatMap((who) => [table(who), cube(who, LIES)]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["lifts", "end", "tip"],
      act: (who, { arrives, loads, carry }, stop) => [AutoMovieMotionHandling.pickUp({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        support: { a: onTable(who, LIES.x, LIES.z - 0.65), b: onPart(`cube-${who}`, "bottom"), clear: 0.05 },
        grip: { a: onPart(who, "tip"), b: onPart(`cube-${who}`, "top"), hold: OPEN },
        arrives, loads, closes: null, holds: null, stays: 0, stance: UNSTATED,
        carry: { end: onPart(`cube-${who}`, "top"), target: worldAt(checkVaried.placed(who, CARRIED)), arrives: carry, stance: UNSTATED },
      })],
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "contact"),
        loads: checkVaried.span(0.2, "contact", "lifts"),
        carry: checkVaried.span(0.7, "lifts", "end"),
      },
      holds: (played, who) => {
        const joins = ["contact", "lifts", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `cube-${who}`, [null, "top"], joins);
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const lifts: number = checkVaried.secondOf(played, who, "lifts");
        const end: number = checkVaried.secondOf(played, who, "end");
        assertNear(distanceOf(played.frame(`cube-${who}`, null, lifts, "left").position, checkVaried.placed(who, LIES)), 0, `${who} rests until lift`);
        assertNear(distanceOf(played.frame(`cube-${who}`, "top", end).position, checkVaried.placed(who, CARRIED)), 0, `${who} carried`);
        for (const second of [contact, lifts, end, 2.5]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`cube-${who}`, "top", second, "left").position), 0, `${who} grip at ${second}`);
        }
      },
    });
  });

  test("takeFromCarrier varies its arrival and loading times under a manner", (): void => {
    checkVaried({
      seconds: 1.8,
      props: PAIR.flatMap((who) => [table(who), cube(who, LIES)]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "contact", "tip"],
      act: (who, { arrives, loads }, stop) => [
        AutoMovieMotionHandling.takeFromCarrier({
          ...stop, id: checkVaried.actOf(who), from: STAGE_START,
          grip: { a: onPart(who, "tip"), b: onPart(`cube-${who}`, "top"), hold: OPEN },
          arrives, loads, closes: null, holds: null, stance: UNSTATED,
        }),
        AutoMovieMotionContact.rest({
          id: `${who} rests`, from: STAGE_START, a: onTable(who, LIES.x, LIES.z - 0.65), b: onPart(`cube-${who}`, "bottom"),
          lasts: at(`${checkVaried.actOf(who)}/end`), stance: UNSTATED,
        }),
      ],
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "contact"),
        loads: checkVaried.span(0.2, "contact", "end"),
      },
      holds: (played, who) => {
        const joins = ["contact", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `cube-${who}`, [null, "top"], joins);
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [contact, end, 1.8]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`cube-${who}`, "top", second, "left").position), 0, `${who} holds at ${second}`);
        }
      },
    });
  });

  test("putDown varies its placement, release and return times under a manner", (): void => {
    const back: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.5 };
    checkVaried({
      seconds: 2.2,
      props: PAIR.flatMap((who) => [table(who), cube(who, { ...TIP, y: TIP.y - 0.04 })]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "contact", "tip"],
      act: (who, { arrives, releases, returns }, stop) => [AutoMovieMotionHandling.putDown({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        grip: { a: onPart(who, "tip"), b: onPart(`cube-${who}`, "top"), hold: OPEN },
        place: { a: onTable(who, -0.15, 0), b: onPart(`cube-${who}`, "bottom"), clear: 0.05 },
        arrives, releases, opens: null, stays: null, stance: UNSTATED,
        returns: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: returns, stance: UNSTATED },
      })],
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "contact"),
        releases: checkVaried.span(0.2, "contact", "leaves"),
        returns: checkVaried.span(0.5, "leaves", "end"),
      },
      holds: (played, who) => {
        const joins = ["contact", "leaves", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `cube-${who}`, [null, "top"], joins);
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [contact, end, 2.2]) {
          assertNear(distanceOf(played.frame(`cube-${who}`, null, second).position, checkVaried.placed(who, { x: -0.15, y: 0.64, z: 0.65 })), 0, `${who} rests at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, back)), 0, `${who} returns`);
      },
    });
  });

  test("putDownAperture varies its opening, seating and release times under a manner", (): void => {
    const opening: IAutoMovieVector3 = { x: -0.15, y: 0.9, z: 0.65 };
    checkVaried({
      seconds: 2.2,
      props: PAIR.flatMap((who) => [table(who), cube(who, { ...TIP, y: TIP.y - 0.04 })]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "way/passes/arrival0", "tip"],
      act: (who, { passes, arrives, releases }, stop) => [AutoMovieMotionHandling.putDownAperture({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        grip: { a: onPart(who, "tip"), b: onPart(`cube-${who}`, "top"), hold: OPEN },
        through: [{ end: onPart(`cube-${who}`, "top"), target: worldAt(checkVaried.placed(who, opening)), arrives: passes, stance: UNSTATED }],
        place: { a: onTable(who, -0.15, 0), b: onPart(`cube-${who}`, "bottom"), clear: 0.05 },
        arrives, releases, opens: null, returns: null, stays: null, stance: UNSTATED,
      })],
      numbers: {
        passes: checkVaried.span(0.6, "begin", "way/passes/arrival0"),
        arrives: checkVaried.span(0.6, "way/passes/arrival0", "contact"),
        releases: checkVaried.span(0.2, "contact", "end"),
      },
      holds: (played, who) => {
        const joins = ["way/passes/arrival0", "contact", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `cube-${who}`, [null, "top"], joins);
        const through: number = checkVaried.secondOf(played, who, "way/passes/arrival0");
        const contact: number = checkVaried.secondOf(played, who, "contact");
        assertNear(distanceOf(played.frame(`cube-${who}`, "top", through).position, checkVaried.placed(who, opening)), 0, `${who} opening`);
        for (const second of [contact, 2.2]) {
          assertNear(distanceOf(played.frame(`cube-${who}`, null, second).position, checkVaried.placed(who, { x: -0.15, y: 0.64, z: 0.65 })), 0, `${who} rests at ${second}`);
        }
      },
    });
  });

  test("drawFromCarrier varies its draw and carry times under a manner while staying in its guide", (): void => {
    const surfaceTop: number = TIP.y - 0.08;
    const free: IAutoMovieVector3 = { x: 0, y: TIP.y + 0.16, z: TIP.z };
    const carried: IAutoMovieVector3 = { x: -0.15, y: TIP.y + 0.12, z: TIP.z - 0.1 };
    checkVaried({
      seconds: 2.0,
      props: PAIR.flatMap((who) => [
        placeBox({ id: `table-${who}`, half: { x: 0.4, y: surfaceTop / 2, z: 0.25 }, mass: null, at: checkVaried.placed(who, { x: 0, y: surfaceTop / 2, z: TIP.z }) }),
        cube(who, { x: 0, y: TIP.y - 0.04, z: TIP.z }),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "drawn", "tip"],
      act: (who, { drawn, carry }, stop) => [
        AutoMovieMotionHandling.drawFromCarrier({
          ...stop, id: checkVaried.actOf(who), from: STAGE_START,
          free: { end: onPart(`cube-${who}`, "top"), target: worldAt(checkVaried.placed(who, free)), arrives: drawn, stance: UNSTATED },
          carry: { end: onPart(`cube-${who}`, "top"), target: worldAt(checkVaried.placed(who, carried)), arrives: carry, stance: UNSTATED },
          guide: {
            a: onPart(`table-${who}`, "top"),
            b: { type: "offset", from: onPart(`cube-${who}`, "bottom"), by: { position: ORIGIN, rotation: turnedBy("z", 180) } },
            hold: { y: { type: "bounded", least: 0 } },
          },
        }),
        AutoMovieMotionContact.hold({
          id: `${who} holds`, from: STAGE_START, a: onPart(who, "tip"), b: onPart(`cube-${who}`, "top"), hold: OPEN, lasts: null, stance: UNSTATED,
        }),
      ],
      numbers: {
        drawn: checkVaried.span(0.7, "begin", "drawn"),
        carry: checkVaried.span(0.6, "drawn", "end"),
      },
      holds: (played, who) => {
        const joins = ["drawn", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `cube-${who}`, [null, "top"], joins);
        const drawn: number = checkVaried.secondOf(played, who, "drawn");
        const end: number = checkVaried.secondOf(played, who, "end");
        const mid = played.frame(`cube-${who}`, null, drawn / 2, "left").position;
        const origin = checkVaried.placed(who, { x: 0, y: 0, z: TIP.z });
        assertNear(AutoMovieGeometryMath.hypot(mid.x - origin.x, mid.z - origin.z), 0, `${who} stays in guide`);
        assertNear(distanceOf(played.frame(`cube-${who}`, "top", drawn, "left").position, checkVaried.placed(who, free)), 0, `${who} drawn`);
        assertNear(distanceOf(played.frame(`cube-${who}`, "top", end).position, checkVaried.placed(who, carried)), 0, `${who} carried`);
      },
    });
  });

  test.each([false, true])("ram varies its approach, drive, dwell and withdrawal times under a manner, driving a thing %s", (drives): void => {
    const mouth: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    const homePos: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.8 };
    const open = { z: { type: "open" }, ...OPEN } as const;
    // Half the thing is 0.04 m, so the tool meets it 0.06 m deep and leaves it 0.34 m deep.
    const lies: IAutoMovieVector3 = { ...mouth, z: 0.6 };
    const driven: IAutoMovieVector3 = { ...mouth, z: 0.84 };
    checkVaried({
      seconds: 2.5,
      props: drives ? PAIR.map((who) => placeBox({ id: `cube-${who}`, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: checkVaried.placed(who, lies), pull: 10 })) : [],
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } })),
      // What was driven home outlasts a cut on the way out. A cut before home leaves no deposit, which the plays of `ram` check.
      cut: drives ? ["leaves", "end", "tip"] : ["contact", "home", "tip"],
      act: (who, { arrives, home, dwell, out }, stop) => [AutoMovieMotionHandling.ram({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        guide: { a: worldAt(checkVaried.placed(who, mouth)), b: onPart(who, "tip"), hold: open },
        arrives, dwell, stance: UNSTATED,
        pushes: drives ? {
          guide: { a: worldAt(checkVaried.placed(who, mouth)), b: onPart(`cube-${who}`, "middle"), hold: {} }, along: "z",
          waits: 0.1, stays: 0.34, rows: [{ tool: 0.06, thing: 0.1 }, { tool: 0.3, thing: 0.34 }], holds: null,
        } : null,
        home: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, homePos)), arrives: home, stance: UNSTATED },
        out: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, mouth)), arrives: out, stance: UNSTATED },
      })],
      numbers: {
        arrives: checkVaried.span(0.6, "begin", "contact"),
        home: checkVaried.span(0.5, "contact", "home"),
        dwell: checkVaried.span(0.2, "home", "leaves"),
        out: checkVaried.span(0.4, "leaves", "end"),
      },
      holds: (played, who) => {
        const joins = ["contact", "home", "leaves", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        if (drives) assertActJoins(played, `cube-${who}`, [null, "top"], joins);
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const home: number = checkVaried.secondOf(played, who, "home");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const end: number = checkVaried.secondOf(played, who, "end");
        const axis = checkVaried.placed(who, mouth);
        for (const second of [contact, (contact + home) / 2, home, leaves, (leaves + end) / 2, end]) {
          const { x, y } = played.frame(who, "tip", second, "left").position;
          assertNear(AutoMovieGeometryMath.hypot(x - axis.x, y - axis.y), 0, `${who} stays in passage at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", contact).position, axis), 0, `${who} at the mouth`);
        assertNear(distanceOf(played.frame(who, "tip", home, "left").position, checkVaried.placed(who, homePos)), 0, `${who} home`);
        assertNear(distanceOf(played.frame(who, "tip", end).position, axis), 0, `${who} out`);
        if (!drives) return;
        const middleOf = (second: number): IAutoMovieVector3 => played.frame(`cube-${who}`, "middle", second, "left").position;
        assertNear(distanceOf(middleOf(contact), checkVaried.placed(who, lies)), 0, `${who} waits in the passage`);
        for (const second of [home, leaves, end]) assertNear(distanceOf(middleOf(second), checkVaried.placed(who, driven)), 0, `${who} is driven home at ${second}`);
        // Between the two the thing keeps the distance at which the tool meets it.
        for (const share of [0.5, 0.75]) {
          const second: number = contact + share * (home - contact);
          assertNear(middleOf(second).z - played.frame(who, "tip", second, "left").position.z, 0.04, `${who} drives it at ${second}`);
        }
      },
    });
  });

  test("feed varies its take, arrival and hold times under a manner while tracking the driving joint", (): void => {
    const into: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };
    const initial: IAutoMovieVector3 = { x: 1, y: 1.02, z: 0 };
    const key = (when: number, value: number) => ({ when, values: [{ of: "lift", value }] as const });
    checkVaried({
      seconds: 2.2, gravity: 0,
      props: PAIR.map((who) => cube(who, initial)),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN, values: { lift: 40 } })),
      cut: ["takes", "home", "tip"],
      act: (who, { takes, arrives, lasts }, stop) => [
        AutoMovieMotionHandling.feed({
          ...stop, id: checkVaried.actOf(who), from: STAGE_START,
          thing: onPart(`cube-${who}`), rest: worldAt(checkVaried.placed(who, initial)), into: worldAt(checkVaried.placed(who, into)),
          by: { type: "coordinate", coordinate: { body: who, of: "lift" } },
          hold: { x: { type: "open" }, y: { type: "held", value: 0.02 } },
          tracks: { x: [{ at: 40, value: 0 }, { at: 60, value: 0.04 }] },
          takes, arrives, lasts,
        }),
        AutoMovieMotionPosture.play({
          id: `${who} drives`, from: STAGE_START, body: who, pace: { type: "keyed" },
          keys: [key(0, 40), key(0.7, 40), key(1.5, 60)],
        }),
      ],
      numbers: {
        takes: checkVaried.span(0.5, "begin", "takes"),
        arrives: checkVaried.span(0.7, "takes", "home"),
        lasts: checkVaried.span(0.4, "home", "end"),
      },
      holds: (played, who) => {
        const joins = ["takes", "home", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `cube-${who}`, [null, "top"], joins);
        const takes: number = checkVaried.secondOf(played, who, "takes");
        const home: number = checkVaried.secondOf(played, who, "home");
        const end: number = checkVaried.secondOf(played, who, "end");
        assertNear(distanceOf(played.frame(`cube-${who}`, null, takes, "left").position, checkVaried.placed(who, initial)), 0, `${who} rests until take`);
        const stopped = played.frame(`cube-${who}`, null, home, "left").position;
        assertNear(stopped.y, initial.y, `${who} y at home`);
        assertNear(distanceOf(played.frame(`cube-${who}`, null, end, "left").position, stopped), 0, `${who} stays until end`);
      },
    });
  });

  test("bring varies its arrival and stay times under a manner while holding both marks", (): void => {
    const marks = [{ x: 0.1, y: 0.9, z: 0.6 }, { x: -0.1, y: 0.9, z: 0.6 }] as const;
    checkVaried({
      seconds: 2.2,
      props: PAIR.map((who) => placeReacher({ id: `other-${who}`, length: 0.5, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "way/brings0/arrival", "tip"],
      act: (who, { first, second, stays }, stop) => [AutoMovieMotionHandling.bring({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, stays,
        brings: [
          { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, marks[0])), arrives: first, stance: UNSTATED },
          { end: onPart(`other-${who}`, "tip"), target: worldAt(checkVaried.placed(who, marks[1])), arrives: second, stance: UNSTATED },
        ],
      })],
      numbers: {
        first: checkVaried.span(0.6, "begin", "way/brings0/arrival"),
        second: checkVaried.span(0.9, "begin", "brought"),
        stays: checkVaried.span(0.4, "brought", "end"),
      },
      holds: (played, who) => {
        const joins = ["way/brings0/arrival", "brought", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `other-${who}`, ["tip"], joins);
        const brought: number = checkVaried.secondOf(played, who, "brought");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [brought, end]) {
          assertNear(distanceOf(played.frame(who, "tip", second).position, checkVaried.placed(who, marks[0])), 0, `${who} first at ${second}`);
          assertNear(distanceOf(played.frame(`other-${who}`, "tip", second).position, checkVaried.placed(who, marks[1])), 0, `${who} second at ${second}`);
        }
      },
    });
  });

  test("pour varies its approach, tip, flow and righting times under a manner", (): void => {
    checkVaried({
      seconds: 3.2,
      props: PAIR.map(table),
      body: (who) => checkVaried.aside(who, { id: who, rig: { ...JUG, id: who }, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0.65 }, rotation: LEVEL } } }),
      cut: ["over", "tipped", "lip"],
      act: (who, { approach, tip, flow, right }, stop) => [AutoMovieMotionHandling.pour({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, lip: onPart(who, "lip"), mouth: onPart(`table-${who}`, "top"), gap: 0.2, stance: UNSTATED,
        upright: { turnX: { type: "held", value: 0 }, turnY: { type: "open" }, turnZ: { type: "open" } },
        tipped: { turnX: { type: "held", value: 70 }, turnY: { type: "open" }, turnZ: { type: "open" } },
        times: { approach, tip, flow, right },
      })],
      numbers: {
        approach: checkVaried.span(0.8, "begin", "over"),
        tip: checkVaried.span(0.5, "over", "tipped"),
        flow: checkVaried.span(0.6, "tipped", "rights"),
        right: checkVaried.span(0.4, "rights", "end"),
      },
      holds: (played, who) => {
        const joins = ["over", "tipped", "rights", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["lip"], joins);
        const over: number = checkVaried.secondOf(played, who, "over");
        const tipped: number = checkVaried.secondOf(played, who, "tipped");
        const rights: number = checkVaried.secondOf(played, who, "rights");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const [second, turn] of [[over, 0], [tipped, 70], [rights, 70], [end, 0]] as const) {
          const { position, rotation } = played.frame(who, "lip", second);
          assertNear(distanceOf(position, checkVaried.placed(who, { x: 0, y: 0.8, z: 0.65 })), 0, `${who} lip at ${second}`);
          assertNear((2 * AutoMovieGeometryMath.atan2(rotation.x, rotation.w) * 180) / Math.PI, turn, `${who} turn at ${second}`, 0.5);
        }
      },
    });
  });

  test("play varies its key contact and hold times under a manner", (): void => {
    checkVaried({
      seconds: 1.8,
      props: PAIR.map(table),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "way/key/contact0", "tip"],
      act: (who, { when, lasts }, stop) => [AutoMovieMotionHandling.play({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, supports: [], stance: UNSTATED,
        voices: [{ id: "key", end: onPart(who, "tip"), hold: OPEN, force: null, clear: 0.02, sites: [{ on: onTable(who, 0.1, 0), when, lasts }] }],
      })],
      numbers: {
        when: { ...checkVaried.span(0.8, "begin", "way/key/contact0"), spread: 0.2 },
        lasts: checkVaried.span(0.2, "way/key/contact0", "end"),
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "way/key/contact0");
        const end: number = checkVaried.secondOf(played, who, "end");
        const id = checkVaried.actOf(who);
        assertActJoins(played, who, ["tip"], [id + "/way/key/contact0", id + "/end"]);
        assertNear(played.second(id + "/way/key/leave0"), end, "last key release", 1e-12);
        for (const second of [contact, (contact + end) / 2, end])
          assertNear(distanceOf(played.frame(who, "tip", second).position, checkVaried.placed(who, { x: 0.1, y: 0.6, z: 0.65 })), 0, `${who} plays key at ${second}`);
      },
    });
  });
});
