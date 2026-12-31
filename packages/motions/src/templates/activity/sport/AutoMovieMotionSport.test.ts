import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { deliveryStand } from "../../../internal/test/staging/deliveryStand";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawnAbout } from "../../../internal/test/staging/drawnAbout";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { sharedDraws } from "../../../internal/test/staging/sharedDraws";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionSport } from "./AutoMovieMotionSport";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const STANDS = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;

describe("A thing that is hit", (): void => {
  describe("a ball on a tee", () => {
    const middle: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    // Level at 1.5 m/s, it falls for 0.3 s.
    const target: IAutoMovieVector3 = { x: 0, y: middle.y - (9.81 * 0.3 * 0.3) / 2, z: middle.z + 0.45 };
    // The tip's +Y points along the bar. Its round cap touches the flat face on the
    // world Z axis, so put the cap centre one radius behind that face at contact.
    const radius = 0.02;
    const cap = shifted(onPart("arm", "tip"), { y: -radius });
    const face = middle.z - 0.03;
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
    const stand = deliveryStand("hits/hits", "hits/contact");
    const arm = placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 }, values: { lift: 60, bend: -120 } });
    const hit = (peak?: number) => playActs({
      seconds: 2,
      bodies: [
        // The tip begins 0.2 m behind the ball. At its usual begin the far bar would lie 0.028 m within it.
        ...(peak === undefined ? [arm] : [{ ...stand.bodies[0]!, start: arm.start }, ...stand.bodies.slice(1)]),
        placeBox({ id: "ball", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.2, at: middle }),
        placeBox({ id: "tee", half: { x: 0.02, y: 0.335, z: 0.02 }, mass: null, at: { ...middle, y: 0.335 } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "hits/contact" }, stance: UNSTATED }),
        AutoMovieMotionSport.implementHit({
          id: "hits", from: STAGE_START, end: cap, target: worldAt({ ...middle, z: face - radius }),
          // 2 m/s behind 0.25 m in 0.4 s is late by itself. Only a hit without a stated speed leaves the peak to its pace.
          speed: peak === undefined ? { along: { x: 0, y: 0, z: 1 }, value: 2, tolerance: 0.05 } : null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.6, delivery: 0.4, finish: 0.3,
          grips: [], holds: null, struck: onPart("ball", "middle"), leaves: { type: "place", target: worldAt(target), arrives: 0.3 }, goes: null, raises: [],
          ...(peak === undefined ? STANDS : { ...stand.stance, hold: { turnY: { type: "held" as const, value: 0 } }, approach: { pace: { type: "eased" as const, peak } } }),
          returns: [{ end: onPart("arm", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
        }),
      ],
    }, ({ motion, reader, report }) => JSON.stringify({
      impacts: motion.events.filter(({ kind }) => kind === "impact"),
      pairs: report.pairs.filter(({ a, b }) => a === "ball" || b === "ball"),
      atContact: (["left", "right"] as const).map((side) =>
        reader.read({ second: 1, side, rates: true }).bodies.map((one) => one.type === "present"
          ? { rates: one.rates?.slice(), root: one.velocities?.slice(0, 6) } : null)),
    }));

    test("the supported arm changes approach while holding the same plane and landing", () => {
      const early = hit(0.35);
      const late = hit(0.65);
      for (const supported of [early, late]) {
        stand.check(supported);
        assertNear(supported.value("arm", "turn", 1), 0, "held in the plane of the post", 0.5);
        assertNear(distanceOf(supported.frame("ball", "middle", 1.3).position, target), 0, "same landing");
      }
      assert.ok(early.frame("arm", "tip", 0.8).position.z > late.frame("arm", "tip", 0.8).position.z + 0.01);
    });

    test("it lies until the hit, reaches its place by weight alone, and the end that hit it comes back", (): void => {
      const played = hit();
      const along = (body: string, part: string, side: "left" | "right"): number => velocityAt(played, body, part, played.second("hits/contact"), side).z;
      assertNear(along("ball", "middle", "left"), 0, "the ball lies until the hit");
      assertNear(along("ball", "middle", "right"), 1.5, "level speed of the flight", 0.01);
      assertNear(along("arm", "tip", "left"), 2, "the end comes with its stated speed", 0.0501);
      // Neither side springs back, so behind the hit the end goes on as fast as the ball.
      assertNear(along("arm", "tip", "right"), along("ball", "middle", "right"), "the end gives up speed to the ball", 0.05);
      for (const [name, second] of [["turn", 0.6], ["contact", 1], ["finish", 1.3], ["arrival", 1.3], ["end", 1.8]] as const) assertNear(played.second(`hits/${name}`), second, name);
      for (const second of [0, 0.5, 0.99]) assertNear(distanceOf(played.frame("ball", "middle", second).position, middle), 0, `it lies at ${second}`);
      const pose = played.pose("arm", 1, "left");
      const tip = pose("tip").position;
      const elbow = pose("far").position;
      // Independent from the site's rotation, along the 0.5 m bar.
      const front = tip.z + radius * (1 - (tip.z - elbow.z) / 0.5);
      assertNear(front, face, "the cap meets the face");
      assertNear(distanceOf(played.frame("ball", "middle", 1.3).position, target), 0, "target");
      assertNear(distanceOf(played.frame("arm", "tip", 1.8).position, back), 0, "back");
      assertActJoins(played, "arm", [null, "tip"], ["hits/turn", "hits/contact", "hits/finish", "hits/end"]);
      assertActJoins(played, "ball", [null], ["hits/turn", "hits/contact"]);
    });
  });

  test.each([null, { type: "instant", id: "hits/finish" }] as const)("covers speed leaves, held implement grips until %o, body goes course, and raised ends", (holds): void => {
    const middle: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    // The bat is held clear of the bar, 0.06 m on along it.
    const level = { turn: 0, lift: 40, bend: -80 };
    const pitch = ((level.lift + level.bend) * Math.PI) / 180;
    const hand = reacherTip(0.5, level);
    const startClub: IAutoMovieVector3 = { x: 0, y: hand.y + 0.06 * AutoMovieGeometryMath.sin(pitch), z: hand.z + 0.06 * AutoMovieGeometryMath.cos(pitch) };
    const up: IAutoMovieVector3 = { x: 1, y: 0.95, z: 0.5 };
    const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
    const played = playActs({
      seconds: 2.2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
        placeReacher({ id: "other", length: 0.5, at: { x: 1, y: 0, z: 0 } }),
        placeBox({ id: "bat", half: { x: 0.02, y: 0.02, z: 0.02 }, mass: 0.3, at: startClub }),
        placeBox({ id: "ball", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.2, at: middle }),
        placeBox({ id: "tee", half: { x: 0.02, y: 0.335, z: 0.02 }, mass: null, at: { ...middle, y: 0.335 } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "hits/contact" }, stance: UNSTATED }),
        AutoMovieMotionSport.implementHit({
          id: "hits", from: STAGE_START, end: onPart("bat", "middle"), target: worldAt({ ...middle, z: middle.z - 0.05 }),
          speed: { along: { x: 0, y: 0, z: 1 }, value: 2, tolerance: 0.05 }, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.2 } },
          between: { a: { bodies: ["bat"] }, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 },
          preparation: 0.5, delivery: { type: "instant", id: "hits/goes/plant" }, finish: 0.3,
          grips: [{ a: shifted(onPart("arm", "tip"), { y: 0.06 }), b: onPart("bat", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
          holds,
          struck: onPart("ball", "middle"),
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: 1.5 } }, speedTolerance: 0.08 },
          goes: { beats: [beat("stride", 0.5), beat("plant", 0.4)], contacts: [], balanced: [] },
          raises: [{ end: onPart("other", "tip"), target: worldAt(up), arrives: 0.4, stance: UNSTATED }],
          ...STANDS, returns: [],
        }),
      ],
    });
    assertNear(played.second("hits/goes/plant"), 0.9, "goes beat");
    assertNear(played.second("hits/contact"), 0.9, "contact driven by goes beat");
    assertNear(distanceOf(played.frame("arm", "tip", 0.9).position, played.frame("bat", "middle", 0.9).position), 0.06, "bat held in grip");
    assertNear(distanceOf(played.frame("other", "tip", 0.9).position, up), 0, "raised end held up");
    assertNear(played.frame("ball", "middle", 1.1).position.z, middle.z + 1.5 * 0.2, "ball leaves with stated speed", 0.025);
    const along = (body: string, side: "left" | "right"): number => velocityAt(played, body, "middle", played.second("hits/contact"), side).z;
    const [before, after] = [along("bat", "left"), along("bat", "right")];
    assertNear(along("ball", "left"), 0, "the ball lies until the hit");
    assertNear(along("ball", "right"), 1.5, "the ball has its stated speed at once", 0.0801);
    // Neither material springs back, so the bat goes on as fast as the ball. It gives up speed for that.
    assertNear(after, along("ball", "right"), `the bat came with ${before}`, 0.0801);
    assert.ok(before > after + 0.05, `the bat slows from ${before} to ${after}`);
    for (const body of ["arm", "bat", "ball"]) assertActJoins(played, body, [null], ["hits/turn", "hits/contact", "hits/finish"]);
    // While it is held the bat stays with the arm. Let go, it falls.
    const apart = (second: number): number => distanceOf(played.frame("arm", "tip", second).position, played.frame("bat", "middle", second).position);
    assertNear(apart(1.15), 0.06, "the bat is held until the finish");
    if (holds === null) assertNear(apart(1.7), 0.06, "the bat stays held");
    else assert.ok(apart(1.7) > 0.3, `the bat is let go, ${apart(1.7)} m away`);
  });

  test("a drawn end calls off the swing and the flight at one moment, and the steps and the grip go on", (): void => {
    const act = AutoMovieMotionSport.implementHit({
      id: "hits", from: STAGE_START, until: { ...STAGE_START, offset: drawnAbout(0.7) },
      end: onPart("bat", "middle"), target: onPart("ball", "middle"), speed: null, windup: { type: "place", turn: { x: 0, y: 0, z: -0.2 } },
      between: { a: { bodies: ["bat"] }, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.5, delivery: 0.4, finish: 0.3,
      grips: [{ a: onPart("arm", "tip"), b: onPart("bat", "middle") }], holds: null, struck: onPart("ball", "middle"),
      leaves: { type: "place", target: worldAt({ x: 0, y: 0.3, z: 1.2 }), arrives: 0.3 },
      goes: { beats: [{ name: "stride", arrives: 0.5, sets: null, turns: null, root: null, named: [], joints: [], free: [] }], contacts: [], balanced: [] },
      raises: [], ...STANDS, returns: [],
    });
    assert.deepEqual(sharedDraws(act), new Map([[0.7, "@Sport/cut.offset"]]));
    const end = findStatement(act, "way", "group").until;
    assert.ok(end !== undefined);
    for (const part of ["hits/way", "hits/hits/way"]) assert.deepEqual(findStatement(act, part, "group").until, end, part);
    assert.equal(findStatement(act, "goes/way", "group").until, undefined);
    assert.equal(findStatement(act, "hits/hits/grip0", "relation").during.to, null);
  });
});
