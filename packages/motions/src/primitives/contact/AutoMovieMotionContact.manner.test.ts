import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "./AutoMovieMotionContact";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const PAIR = ["named", "beside"] as const;
const SECOND = 0.001001;

/** Metres along +X between the one that the manner names and the one beside it. */
const xOf = (who: checkManner.Who): number => (who === "named" ? 0 : 3);
const beside = (who: checkManner.Who, { x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: xOf(who) + x, y, z });
const arm = (id: checkManner.Who): IAutoMovieStagingBody => placeReacher({ id, length: 0.5, at: beside(id, ORIGIN) });

/** A table of its own for each, 0.6 m high. */
const TABLES: readonly IAutoMovieStagingBody[] = PAIR.map((who) =>
  placeBox({ id: `table of ${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: beside(who, { x: 0, y: 0.3, z: 0.65 }) }));
const onTable = (who: checkManner.Who, x: number): IAutoMovieFrameReference =>
  ({ type: "offset", from: onPart(`table of ${who}`, "top"), by: { position: { x, y: 0, z: 0 }, rotation: LEVEL } });

/** Whether the arm touches a place of the world at a moment of its act. */
function touches(played: Required<IPlayedActs>, who: checkManner.Who, second: number, place: IAutoMovieVector3, what: string): void {
  assertNear(distanceOf(played.frame(who, "tip", second, "left").position, beside(who, place)), 0, `${who} ${what}`);
}

/** The two lengths of an act with the moments `begin`, `contact` and `end`. */
function lengthsOf(played: Required<IPlayedActs>, act: string): { readonly arrives: number; readonly lasts: number } {
  const [contact, end] = [played.second(`${act}/contact`), played.second(`${act}/end`)];
  return { arrives: contact, lasts: end - contact };
}

const LENGTHS = { arrives: { mean: 0.8, spread: 0.2, error: SECOND }, lasts: { mean: 0.6, spread: 0.2, error: SECOND } };

/** A lever of 0.3 m that turns about the vertical, with a handle at its end. */
const LEVER: IAutoMovieRig = {
  type: "rig", id: "lever",
  links: [{ id: "base", mass: null, solids: [] }, { id: "rod", mass: { mass: 1, centre: { x: 0.15, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: ORIGIN }, solids: [] }],
  joints: [{
    id: "hinge", parent: "base", child: "rod", frame: { position: ORIGIN, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 120 }, rest: 0 }] },
  }],
  sites: [{ id: "handle", surface: { type: "point" }, on: { type: "link", id: "rod", frame: { position: { x: 0.3, y: 0, z: 0 }, rotation: LEVEL } } }],
};

/** A wheel of 10 cm radius whose tread rolls about its X axis. */
const WHEEL: IAutoMovieRig = {
  type: "rig", id: "wheel", materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
  links: [{
    id: "rim", mass: { mass: 2, centre: ORIGIN, moments: { x: 0.008, y: 0.008, z: 0.008 }, products: ORIGIN },
    solids: [{ kind: "sphere", id: "tread", material: "rubber", radius: 0.1, transform: { position: ORIGIN, rotation: LEVEL } }],
  }],
  sites: [{
    id: "roll", material: "rubber", rolls: { x: 1, y: 0, z: 0 }, surface: { type: "solid", solid: "tread" },
    on: { type: "link", id: "rim", frame: { position: ORIGIN, rotation: LEVEL } },
  }],
};

describe("AutoMovieMotionContact under a manner", (): void => {
  test("a manner draws when a hold begins and how long it lasts", (): void => {
    const place: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.6 };
    checkManner({
      seconds: 2, body: arm, drawn: LENGTHS,
      act: (who, { arrives, lasts }) => [AutoMovieMotionContact.hold({
        id: `${who} holds`, from: STAGE_START, a: onPart(who, "tip"), b: worldAt(beside(who, place)), hold: OPEN, arrives, lasts, stance: UNSTATED,
      })],
      read: (played, who) => lengthsOf(played, `${who} holds`),
      holds: (played, who) => {
        const { arrives, lasts } = lengthsOf(played, `${who} holds`);
        for (const share of [0, 0.5, 1]) touches(played, who, arrives + share * lasts, place, `holds at ${share} of its time`);
      },
    });
  });

  test("a manner draws when a site rests on another one and for how long", (): void => {
    const place: IAutoMovieVector3 = { x: -0.1, y: 0.6, z: 0.65 };
    checkManner({
      seconds: 2, props: TABLES, body: arm, drawn: LENGTHS,
      act: (who, { arrives, lasts }) => [AutoMovieMotionContact.rest({
        id: `${who} rests`, from: STAGE_START, a: onTable(who, -0.1), b: onPart(who, "tip"), hold: OPEN, arrives, lasts, stance: UNSTATED,
      })],
      read: (played, who) => lengthsOf(played, `${who} rests`),
      holds: (played, who) => {
        const { arrives, lasts } = lengthsOf(played, `${who} rests`);
        for (const share of [0, 0.5, 1]) touches(played, who, arrives + share * lasts, place, `rests at ${share} of its time`);
      },
    });
  });

  test("a manner draws when an end bears and for how long", (): void => {
    const place: IAutoMovieVector3 = { x: 0.1, y: 0.6, z: 0.65 };
    checkManner({
      seconds: 2, props: TABLES, body: arm, drawn: LENGTHS,
      act: (who, { arrives, lasts }) => [AutoMovieMotionContact.bear({
        id: `${who} leans`, from: STAGE_START, ends: [{ a: onTable(who, 0.1), b: onPart(who, "tip"), hold: OPEN }], arrives, lasts, balanced: [], pose: UNSTATED,
      })],
      read: (played, who) => lengthsOf(played, `${who} leans`),
      holds: (played, who) => {
        const { arrives, lasts } = lengthsOf(played, `${who} leans`);
        for (const share of [0, 0.5, 1]) touches(played, who, arrives + share * lasts, place, `bears at ${share} of its time`);
      },
    });
  });

  test("a manner draws when a thing is taken and how long both and then one hold it", (): void => {
    const lies: IAutoMovieVector3 = { x: 0.15, y: 0.64, z: 0.6 };
    checkManner({
      seconds: 2.5, gravity: 0, body: arm,
      props: PAIR.map((who) => placeBox({ id: `cube of ${who}`, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: beside(who, lies) })),
      drawn: { ...LENGTHS, overlap: { mean: 0.3, spread: 0.1, error: SECOND } },
      act: (who, { arrives, overlap, lasts }) => [
        AutoMovieMotionContact.handOver({
          id: `${who} takes`, from: STAGE_START, giver: null, arrives, overlap, lasts, place: null, stance: UNSTATED,
          receiver: { a: onPart(who, "tip"), b: { type: "offset", from: onPart(`cube of ${who}`, "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: LEVEL } }, hold: OPEN },
        }),
        AutoMovieMotionContact.hold({
          id: `${who} waits`, from: STAGE_START, a: worldAt(beside(who, lies)), b: onPart(`cube of ${who}`), lead: 0, lasts: { type: "instant", id: `${who} takes/parts` }, stance: UNSTATED,
        }),
      ],
      read: (played, who) => {
        const [contact, parts, end] = ["contact", "parts", "end"].map((name) => played.second(`${who} takes/${name}`)) as [number, number, number];
        return { arrives: contact, overlap: parts - contact, lasts: end - parts };
      },
      holds: (played, who) => {
        for (const name of ["contact", "parts", "end"]) {
          const second = played.second(`${who} takes/${name}`);
          const { x, y, z } = played.frame(`cube of ${who}`, "top", second, "left").position;
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, { x, y: y + 0.02, z }), 0, `${who} has the thing at its ${name}`);
        }
      },
    });
  });

  test("a manner draws when a touch begins to wander and how long it takes", (): void => {
    checkManner({
      seconds: 2.5, props: TABLES, body: arm,
      drawn: { arrives: { mean: 0.9, spread: 0.2, error: SECOND }, lasts: { mean: 1, spread: 0.2, error: SECOND } },
      act: (who, { arrives, lasts }) => [AutoMovieMotionContact.slide({
        id: `${who} wipes`, from: STAGE_START, a: onPart(`table of ${who}`, "top"), b: onPart(who, "tip"), arrives, lasts, stance: UNSTATED,
        hold: { ...OPEN, x: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "open" } },
        way: { points: [{ place: { x: -0.1, y: 0, z: 0 } }, { place: { x: 0.2, y: 0, z: -0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
      read: (played, who) => lengthsOf(played, `${who} wipes`),
      holds: (played, who) => {
        const { arrives, lasts } = lengthsOf(played, `${who} wipes`);
        touches(played, who, arrives, { x: -0.1, y: 0.6, z: 0.65 }, "begins at the first point");
        touches(played, who, arrives + lasts, { x: 0.2, y: 0.6, z: 0.6 }, "ends at the last point");
        assertNear(played.frame(who, "tip", arrives + lasts / 2).position.y, 0.6, `${who} stays on the surface`);
      },
    });
  });

  test("a manner draws when an end comes to its places and how long it stays there", (): void => {
    checkManner({
      seconds: 2.5, props: TABLES, body: arm,
      drawn: { first: { mean: 0.8, spread: 0.2, error: SECOND }, next: { mean: 0.5, spread: 0.1, error: SECOND }, stays: { mean: 0.2, spread: 0.08, error: SECOND } },
      act: (who, { first, next, stays }) => [AutoMovieMotionContact.press({
        id: `${who} types`, from: STAGE_START, end: onPart(who, "tip"), hold: OPEN, force: null, clear: 0.03,
        sites: [{ on: onTable(who, -0.1), when: first, lasts: stays }, { on: onTable(who, 0.1), when: next, lasts: 0.2 }],
      })],
      read: (played, who) => {
        const [first, leaves, next] = ["contact0", "leave0", "contact1"].map((name) => played.second(`${who} types/${name}`)) as [number, number, number];
        return { first, next: next - leaves, stays: leaves - first };
      },
      holds: (played, who) => {
        touches(played, who, played.second(`${who} types/contact0`), { x: -0.1, y: 0.6, z: 0.65 }, "touches the first place");
        touches(played, who, played.second(`${who} types/contact1`), { x: 0.1, y: 0.6, z: 0.65 }, "touches the second place");
      },
    });
  });

  test("a manner draws how far and how fast a joint is driven, and the end goes with it", (): void => {
    checkManner({
      seconds: 2.6, body: arm,
      props: PAIR.map((who) => ({
        id: `lever of ${who}`, rig: { ...LEVER, id: `lever of ${who}` }, fixed: true,
        start: { in: { type: "world" as const }, place: { position: beside(who, { x: -0.2, y: 0.8, z: 0.7 }), rotation: LEVEL }, values: [{ of: "hinge", value: 0 }] },
      })),
      drawn: { arrives: { mean: 0.8, spread: 0.2, error: SECOND }, value: { mean: 40, spread: 12, error: 0.501 }, when: { mean: 0.9, spread: 0.2, error: SECOND } },
      act: (who, { arrives, value, when }) => [AutoMovieMotionContact.drive({
        id: `${who} pulls`, from: STAGE_START, a: onPart(who, "tip"), b: onPart(`lever of ${who}`, "handle"), hold: OPEN, arrives, lasts: 0.2, stance: UNSTATED,
        coordinate: { body: `lever of ${who}`, of: "hinge" }, values: [{ value, when }], pace: { type: "eased" },
      })],
      read: (played, who) => {
        const [contact, reached] = [played.second(`${who} pulls/contact`), played.second(`${who} pulls/value0`)];
        return { arrives: contact, value: played.value(`lever of ${who}`, "hinge", reached), when: reached - contact };
      },
      holds: (played, who) => {
        for (const name of ["contact", "value0", "end"]) {
          const second = played.second(`${who} pulls/${name}`);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`lever of ${who}`, "handle", second, "left").position), 0, `${who} is at the handle at ${name}`);
        }
      },
    });
  });

  test.each([1, -1])("a manner draws how long a wheel rolls, and it turns by way over radius (direction %i)", (direction): void => {
    const turn = rotatedBy("x", direction * 1.5 / AutoMovieGeometryQuaternion.DEG2RAD);
    checkManner({
      seconds: 2.2, props: TABLES,
      body: (who) => ({
        id: who, rig: { ...WHEEL, id: `wheel of ${who}` },
        start: { in: { type: "world" as const }, place: { position: beside(who, { x: 0, y: 0.7, z: 0.65 - direction * 0.1 }), rotation: LEVEL } },
      }),
      drawn: { lasts: { mean: 1, spread: 0.2, error: SECOND } },
      act: (who, { lasts }) => [AutoMovieMotionContact.roll({
        id: `${who} rolls`, from: STAGE_START, a: onPart(`table of ${who}`, "top"), b: onPart(who, "roll"), lasts,
        way: { points: [{ place: { x: 0, y: 0.1, z: -direction * 0.1 } }, { place: { x: 0, y: 0.1, z: direction * 0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
      read: (played, who) => ({ lasts: played.second(`${who} rolls/end`) - played.second(`${who} rolls/begin`) }),
      holds: (played, who) => {
        const end = played.second(`${who} rolls/end`);
        const start = played.frame(who, null, played.second(`${who} rolls/begin`)).position;
        for (const side of ["left", "right"] as const) {
          const { position, rotation } = played.frame(who, null, end, side);
          assertNear(position.z - start.z, direction * 0.15, `${who} signed travel on the ${side}`);
          assertNear(position.z, 0.65 + direction * 0.05, `${who} reaches the end of the way`);
          assertNear(position.y, 0.7, `${who} stays on table`);
          assertNear(AutoMovieGeometryQuaternion.angle(rotation, turn), 0, `${who} full orientation on the ${side}`, 0.5 * AutoMovieGeometryQuaternion.DEG2RAD);
        }
      },
    });
  });
});
