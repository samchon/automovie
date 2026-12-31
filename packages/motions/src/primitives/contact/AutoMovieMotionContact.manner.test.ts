import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { rotatedBy } from "../../internal/test/staging/rotatedBy";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "./AutoMovieMotionContact";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const PAIR = ["named", "beside"] as const;
const arm = (id: checkVaried.Who): IAutoMovieStagingBody => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) });

/** A table of its own for each, 0.6 m high. */
const TABLES: readonly IAutoMovieStagingBody[] = PAIR.map((who) =>
  placeBox({ id: `table of ${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: placed(who, { x: 0, y: 0.3, z: 0.65 }) }));
const onTable = (who: checkVaried.Who, x: number): IAutoMovieFrameReference =>
  ({ type: "offset", from: onPart(`table of ${who}`, "top"), by: { position: { x, y: 0, z: 0 }, rotation: LEVEL } });

/** Whether the arm touches a place of the world at a moment of its act. */
function touches(played: Required<IPlayedActs>, who: checkVaried.Who, second: number, place: IAutoMovieVector3, what: string): void {
  assertNear(distanceOf(played.frame(who, "tip", second, "left").position, placed(who, place)), 0, `${who} ${what}`);
}

/** The pose goes on across the moments of the act, and so do its rates where no contact changes. */
const joins = (played: Required<IPlayedActs>, who: checkVaried.Who, ...moments: readonly string[]): void =>
  assertJoined(played, who, ["tip"], moments.map((moment) => `${actOf(who)}/${moment}`));

/** The two lengths of an act with the moments `begin`, `contact` and `end`. */
const LENGTHS = { arrives: span(0.8, "begin", "contact"), lasts: span(0.6, "contact", "end") };

/** The arm is at the place from its contact to its end. */
function stays(played: Required<IPlayedActs>, who: checkVaried.Who, place: IAutoMovieVector3): void {
  const [contact, end] = [secondOf(played, who, "contact"), secondOf(played, who, "end")];
  for (const share of [0, 0.5, 1]) touches(played, who, contact + share * (end - contact), place, `is there at ${share} of its time`);
  joins(played, who, "contact", "end");
}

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
  test("a manner varies when a hold begins and how long it lasts", (): void => {
    const place: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.6 };
    checkVaried({
      seconds: 2, body: arm, numbers: LENGTHS,
      act: (who, { arrives, lasts }) => [AutoMovieMotionContact.hold({
        id: actOf(who), from: STAGE_START, a: onPart(who, "tip"), b: worldAt(placed(who, place)), hold: OPEN, arrives, lasts, stance: UNSTATED,
      })],
      holds: (played, who) => stays(played, who, place),
    });
  });

  test("a manner varies when a site rests on another one and for how long", (): void => {
    checkVaried({
      seconds: 2, props: TABLES, body: arm, numbers: LENGTHS,
      act: (who, { arrives, lasts }) => [AutoMovieMotionContact.rest({
        id: actOf(who), from: STAGE_START, a: onTable(who, -0.1), b: onPart(who, "tip"), hold: OPEN, arrives, lasts, stance: UNSTATED,
      })],
      holds: (played, who) => stays(played, who, { x: -0.1, y: 0.6, z: 0.65 }),
    });
  });

  test("a manner varies when an end bears and for how long, and the body goes from one stated pose to the next", (): void => {
    checkVaried({
      seconds: 2.6, props: TABLES, body: arm, numbers: LENGTHS,
      act: (who, { arrives, lasts }) => {
        const pose = (turn: number) => ({ ...UNSTATED, joints: [{ body: who, ramp: 0.2, pace: { type: "keyed" as const }, keys: [{ before: 0, values: [{ of: "turn", value: turn }] as const }] as const }] });
        // The place on the table is open, so nothing but the pose says how far the arm is turned.
        const ends = [{ a: onPart(`table of ${who}`, "top"), b: onPart(who, "tip"), hold: { ...OPEN, x: { type: "open" as const }, z: { type: "open" as const } } }] as const;
        return [
          AutoMovieMotionContact.bear({ id: actOf(who), from: STAGE_START, ends, arrives, lasts, balanced: [], pose: pose(8) }),
          AutoMovieMotionContact.bear({ id: `${who} leans on`, from: at(`${actOf(who)}/end`), ends, arrives: 0.4, lasts: null, balanced: [], pose: pose(-8) }),
        ];
      },
      holds: (played, who) => {
        const [contact, end] = [secondOf(played, who, "contact"), secondOf(played, who, "end")];
        for (const second of [contact, end, played.second(`${who} leans on/contact`)])
          assertNear(played.frame(who, "tip", second, "left").position.y, 0.6, `${who} on the table at ${second}`);
        assertNear(played.value(who, "turn", contact), 8, `${who} takes the first pose`, 0.501);
        assertNear(played.value(who, "turn", played.second(`${who} leans on/contact`)), -8, `${who} takes the second pose`, 0.501);
        joins(played, who, "contact", "end");
      },
    });
  });

  test("a manner varies when a thing is taken and how long both and then one hold it", (): void => {
    const lies: IAutoMovieVector3 = { x: 0.15, y: 0.64, z: 0.6 };
    checkVaried({
      seconds: 2.5, gravity: 0, body: arm,
      props: PAIR.map((who) => placeBox({ id: `cube of ${who}`, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: placed(who, lies) })),
      numbers: { arrives: span(0.8, "begin", "contact"), overlap: span(0.3, "contact", "parts"), lasts: span(0.6, "parts", "end") },
      act: (who, { arrives, overlap, lasts }) => [
        AutoMovieMotionContact.handOver({
          id: actOf(who), from: STAGE_START, giver: null, arrives, overlap, lasts, place: null, stance: UNSTATED,
          receiver: { a: onPart(who, "tip"), b: { type: "offset", from: onPart(`cube of ${who}`, "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: LEVEL } }, hold: OPEN },
        }),
        AutoMovieMotionContact.hold({
          id: `${who} waits`, from: STAGE_START, a: worldAt(placed(who, lies)), b: onPart(`cube of ${who}`), lead: 0, lasts: at(`${actOf(who)}/parts`), stance: UNSTATED,
        }),
      ],
      holds: (played, who) => {
        const moments = ["contact", "parts", "end"];
        for (const name of moments) {
          const second = secondOf(played, who, name);
          const { x, y, z } = played.frame(`cube of ${who}`, "top", second, "left").position;
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, { x, y: y + 0.02, z }), 0, `${who} has the thing at its ${name}`);
        }
        joins(played, who, ...moments);
        assertJoined(played, `cube of ${who}`, [null], moments.map((name) => `${actOf(who)}/${name}`));
      },
    });
  });

  test("a manner varies when a touch begins to wander and how long it takes", (): void => {
    checkVaried({
      seconds: 2.5, props: TABLES, body: arm,
      numbers: { arrives: span(0.9, "begin", "contact"), lasts: span(1, "contact", "end") },
      act: (who, { arrives, lasts }) => [AutoMovieMotionContact.slide({
        id: actOf(who), from: STAGE_START, a: onPart(`table of ${who}`, "top"), b: onPart(who, "tip"), arrives, lasts, stance: UNSTATED,
        hold: { ...OPEN, x: { type: "open" }, y: { type: "held", value: 0 }, z: { type: "open" } },
        way: { points: [{ place: { x: -0.1, y: 0, z: 0 } }, { place: { x: 0.2, y: 0, z: -0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
      holds: (played, who) => {
        const [contact, end] = [secondOf(played, who, "contact"), secondOf(played, who, "end")];
        touches(played, who, contact, { x: -0.1, y: 0.6, z: 0.65 }, "begins at the first point");
        touches(played, who, end, { x: 0.2, y: 0.6, z: 0.6 }, "ends at the last point");
        // An eased pace is half way on a straight way at half its time.
        touches(played, who, (contact + end) / 2, { x: 0.05, y: 0.6, z: 0.625 }, "is half way in the middle");
        // With the speed peak centred, the three cubics change jerk at b and 1-b.
        // Integrate the first two pieces from zero speed and acceleration.
        const b = (7 - Math.sqrt(17)) / 16;
        const quarter = (0.25 ** 3 - (0.25 - b) ** 3 / (1 - 2 * b)) / (b * (1 - b));
        for (const [time, share] of [[0.25, quarter], [0.75, 1 - quarter]] as const) {
          touches(played, who, contact + time * (end - contact),
            { x: -0.1 + 0.3 * share, y: 0.6, z: 0.65 - 0.05 * share }, "follows the eased pace");
        }
        joins(played, who, "contact", "end");
      },
    });
  });

  test("a manner varies when an end comes to its places and how long it stays there, and it stands off between them", (): void => {
    checkVaried({
      seconds: 2.5, props: TABLES, body: arm,
      numbers: { first: span(0.8, "begin", "contact0"), next: span(0.5, "leave0", "contact1"), stays: { ...span(0.2, "contact0", "leave0"), spread: 0.08 } },
      act: (who, { first, next, stays: rests }) => [AutoMovieMotionContact.press({
        id: actOf(who), from: STAGE_START, end: onPart(who, "tip"), hold: OPEN, force: null, clear: 0.03,
        sites: [{ on: onTable(who, -0.1), when: first, lasts: rests }, { on: onTable(who, 0.1), when: next, lasts: 0.2 }],
      })],
      holds: (played, who) => {
        touches(played, who, secondOf(played, who, "contact0"), { x: -0.1, y: 0.6, z: 0.65 }, "touches the first place");
        touches(played, who, secondOf(played, who, "contact1"), { x: 0.1, y: 0.6, z: 0.65 }, "touches the second place");
        const between = (secondOf(played, who, "leave0") + secondOf(played, who, "contact1")) / 2;
        assertNear(played.frame(who, "tip", between).position.y, 0.63, `${who} stands off by the stated way`, 0.01);
        joins(played, who, "contact0", "leave0", "contact1", "leave1");
      },
    });
  });

  test("a manner varies how far and how fast a joint is driven, and the end goes with it", (): void => {
    checkVaried({
      seconds: 2.6, body: arm,
      props: PAIR.map((who) => ({
        id: `lever of ${who}`, rig: { ...LEVER, id: `lever of ${who}` }, fixed: true,
        start: { in: { type: "world" as const }, place: { position: placed(who, { x: -0.2, y: 0.8, z: 0.7 }), rotation: LEVEL }, values: [{ of: "hinge", value: 0 }] },
      })),
      numbers: {
        arrives: span(0.8, "begin", "contact"), when: span(0.9, "contact", "value0"),
        value: { mean: 40, spread: 12, error: 0.501, read: (played, who) => played.value(`lever of ${who}`, "hinge", secondOf(played, who, "value0")) },
      },
      act: (who, { arrives, value, when }) => [AutoMovieMotionContact.drive({
        id: actOf(who), from: STAGE_START, a: onPart(who, "tip"), b: onPart(`lever of ${who}`, "handle"), hold: OPEN, arrives, lasts: 0.2, stance: UNSTATED,
        coordinate: { body: `lever of ${who}`, of: "hinge" }, values: [{ value, when }], pace: { type: "eased" },
      })],
      holds: (played, who) => {
        const contact = secondOf(played, who, "contact");
        for (const second of [0, contact / 2, contact]) assertNear(played.value(`lever of ${who}`, "hinge", second), 0, `the lever of ${who} rests at ${second}`, 0.501);
        const moments = ["contact", "value0", "end"];
        for (const name of moments) {
          const second = secondOf(played, who, name);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`lever of ${who}`, "handle", second, "left").position), 0, `${who} is at the handle at ${name}`);
        }
        joins(played, who, ...moments);
        assertJoined(played, `lever of ${who}`, ["handle"], moments.map((name) => `${actOf(who)}/${name}`));
      },
    });
  });

  test.each([1, -1])("a manner varies how long a wheel rolls, and it turns by way over radius (direction %i)", (direction): void => {
    const turn = rotatedBy("x", direction * 1.5 / AutoMovieGeometryQuaternion.DEG2RAD);
    checkVaried({
      seconds: 2.2, props: TABLES,
      body: (who) => ({
        id: who, rig: { ...WHEEL, id: `wheel of ${who}` },
        start: { in: { type: "world" as const }, place: { position: placed(who, { x: 0, y: 0.7, z: 0.65 - direction * 0.1 }), rotation: LEVEL } },
      }),
      numbers: { lasts: span(1, "begin", "end") },
      act: (who, { lasts }) => [AutoMovieMotionContact.roll({
        id: actOf(who), from: STAGE_START, a: onPart(`table of ${who}`, "top"), b: onPart(who, "roll"), lasts,
        way: { points: [{ place: { x: 0, y: 0.1, z: -direction * 0.1 } }, { place: { x: 0, y: 0.1, z: direction * 0.05 } }], attitude: { type: "free" }, pace: { type: "eased" } },
      })],
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        const start = played.frame(who, null, secondOf(played, who, "begin")).position;
        for (const side of ["left", "right"] as const) {
          const { position, rotation } = played.frame(who, null, end, side);
          assertNear(position.z - start.z, direction * 0.15, `${who} signed travel on the ${side}`);
          assertNear(position.z, 0.65 + direction * 0.05, `${who} reaches the end of the way`);
          assertNear(position.y, 0.7, `${who} stays on table`);
          assertNear(AutoMovieGeometryQuaternion.angle(rotation, turn), 0, `${who} full orientation on the ${side}`, 0.5 * AutoMovieGeometryQuaternion.DEG2RAD);
        }
        assertJoined(played, who, [null], [`${actOf(who)}/end`]);
      },
    });
  });
});

test("a varied hold meets the table in the joint pose of its stance", (): void => {
  checkVaried({
    seconds: 2, props: TABLES, body: arm,
    numbers: { ...LENGTHS, turn: { mean: 10, spread: 4, error: 0.501, read: (played, who) => played.value(who, "turn", secondOf(played, who, "contact")) } },
    act: (who, { arrives, lasts, turn }) => [AutoMovieMotionContact.hold({
      id: actOf(who), from: STAGE_START, a: onPart(`table of ${who}`, "top"), b: onPart(who, "tip"), arrives, lasts,
      // The place on the table is open, so nothing but the stance says how far the arm is turned.
      hold: { ...OPEN, x: { type: "open" }, z: { type: "open" } },
      stance: { ...UNSTATED, joints: [{ body: who, ramp: 0.2, pace: { type: "keyed" }, keys: [{ before: 0, values: [{ of: "turn", value: turn }] }] }] },
    })],
    holds: (played, who) => {
      for (const name of ["contact", "end"])
        assertNear(played.frame(who, "tip", secondOf(played, who, name), "left").position.y, 0.6, `${who} on the table at its ${name}`);
      joins(played, who, "contact", "end");
    },
  });
});

test("a second bearing joins while the first still holds", (): void => {
  checkVaried({
    seconds: 2.6, props: TABLES, body: arm, numbers: LENGTHS,
    act: (who, { arrives, lasts }) => {
      const pose = (turn: number) => ({ ...UNSTATED, joints: [{ body: who, ramp: 0.2, pace: { type: "keyed" as const }, keys: [{ before: 0, values: [{ of: "turn", value: turn }] as const }] as const }] });
      // The place on the table is open, so nothing but the pose says how far the arm is turned.
      const ends = [{ a: onPart(`table of ${who}`, "top"), b: onPart(who, "tip"), hold: { ...OPEN, x: { type: "open" as const }, z: { type: "open" as const } } }] as const;
      return [
        AutoMovieMotionContact.bear({ id: actOf(who), from: STAGE_START, ends, arrives, lasts, balanced: [], pose: pose(8) }),
        AutoMovieMotionContact.bear({ id: `${who} leans on`, from: at(`${actOf(who)}/end`, -0.45), ends, arrives: 0.4, lasts: null, balanced: [], pose: pose(-8) }),
      ];
    },
    holds: (played, who) => {
      const [contact, end] = [secondOf(played, who, "contact"), secondOf(played, who, "end")];
      for (const second of [contact, end, played.second(`${who} leans on/contact`)])
        assertNear(played.frame(who, "tip", second, "left").position.y, 0.6, `${who} on the table at ${second}`);
      assertNear(played.value(who, "turn", contact), 8, `${who} takes the first pose`, 0.501);
      assertNear(played.value(who, "turn", played.second(`${who} leans on/contact`)), -8, `${who} takes the second pose`, 0.501);
      joins(played, who, "contact", "end");
      assertJoined(played, who, ["tip"], [`${who} leans on/contact`]);
      assertNear(played.second(`${who} leans on/contact`), end - 0.05, "overlap", 1e-9);
    },
  });
});
