import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieRigLink, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionHandling } from "./AutoMovieMotionHandling";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const PAIR = ["named", "beside"] as const;
const onTable = (who: checkVaried.Who, x: number, z: number): IAutoMovieFrameReference =>
  ({ type: "offset", from: onPart(`table-${who}`, "top"), by: { position: { x, y: 0, z }, rotation: LEVEL } });
const table = (who: checkVaried.Who) => placeBox({ id: `table-${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.3, z: 0.65 }) });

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
  test("ram varies its approach, drive, dwell and withdrawal times under a manner", (): void => {
    const mouth: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    const homePos: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.8 };
    const open = { z: { type: "open" }, ...OPEN } as const;
    checkVaried({
      seconds: 2.5,
      props: [],
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.6, at: ORIGIN, values: { lift: 95, bend: -140 } })),
      act: (who, { arrives, home, dwell, out }) => [AutoMovieMotionHandling.ram({
        id: checkVaried.actOf(who), from: STAGE_START,
        guide: { a: worldAt(checkVaried.placed(who, mouth)), b: onPart(who, "tip"), hold: open },
        arrives, dwell, stance: UNSTATED,
        pushes: null,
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
