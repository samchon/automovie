import type { IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { onPart } from "../../internal/test/staging/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const tip = onPart("arm", "tip");
const ARM = { bodies: ["arm"], only: [{ body: "arm", part: "far" }] };
const AT = { turn: 0, lift: 10, bend: -70 } as const;
const JOINTS = [
  { coordinate: { body: "arm", of: "lift" }, begins: 0.3, turn: 45, at: AT.lift, share: 0.7 },
  { coordinate: { body: "arm", of: "bend" }, begins: 0.2, turn: -130, at: AT.bend, share: 0.6 },
] as const;
const alone = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;
const small: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const away = (id: string): IAutoMovieStagingBody => placeBox({ id, half: small, mass: null, at: { x: 5, y: 1, z: 5 } });
const flag = (id: string, bend: number): readonly IAutoMovieStagingStatement[] => [AutoMovieMotionPosture.show({
  id, location, from: { type: "instant", id: "hit/met" }, bends: [{ coordinate: { body: "flag", of: "bend" }, value: bend }], arrives: 0.5, lasts: null,
})];

describe("Something that is met with speed", (): void => {
  test.each([0.4, 0.55])("each joint turns at its own second and the end meets the target, with bars of %d m", (length): void => {
    const target: IAutoMovieVector3 = reacherTip(length, AT);
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", location, from: STAGE_START, end: tip, target: worldAt(target), speed: null, windup: { type: "joints", joints: JOINTS },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.5, delivery: 0.4, finish: 0.4, ...alone,
      })],
    });
    for (const [name, second] of [["turn", 0.5], ["contact", 0.9], ["end", 1.3]] as const) assertNear(played.second(`blow/${name}`), second, name);
    assertNear(distanceOf(played.frame("arm", "tip", 0.9).position, target), 0, "target");
    // The target is where the stated joints bring the end, so nothing corrects them.
    assertNear(played.value("arm", "lift", 0.6), 45, "turn of the lift", 0.5);
    assertNear(played.value("arm", "bend", 0.7), -130, "turn of the bend", 0.5);
    // It goes through and does not stop there.
    assert.ok(played.value("arm", "bend", 0.95) > AT.bend + 1);
  });

  test("a joint may be fastest early or late in its movement", (): void => {
    const half = ([0.35, 0.65] as const).map((peak): number => playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", location, from: STAGE_START, end: tip, target: worldAt(reacherTip(0.5, AT)), speed: null,
        windup: { type: "joints", joints: [{ ...JOINTS[0], share: 1, peak }, { ...JOINTS[1], share: 1, peak }] },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.5, delivery: 0.4, finish: 0.4, ...alone,
      })],
    }).value("arm", "lift", 0.75));
    // The lift goes down from its turn at 0.6 to its value at 0.9.
    const [early = 0, late = 0] = half;
    assert.ok(early < late - 0.5, `${early} and ${late} degrees half way in time`);
  });

  test("a blow with a turning place changes nothing before it begins", (): void => {
    const start: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", location, from: { ...STAGE_START, offset: 0.5 }, end: tip, target: worldAt({ x: 0, y: 0.7, z: 0.7 }), speed: null,
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.3, ...alone,
      })],
    });
    for (const second of [0, 0.25, 0.5]) assertNear(distanceOf(played.frame("arm", "tip", second).position, start), 0, `at ${second}`, 1e-6);
    assertNear(distanceOf(played.frame("arm", "tip", 1.1).position, { x: 0, y: 0.75, z: 0.45 }), 0, "turn");
  });

  test("a turning place, and a speed along one line", (): void => {
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", location, from: STAGE_START, end: tip, target: worldAt(target), speed: { along: { x: 0, y: 0, z: 1 }, value: 1, tolerance: 0.05 },
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" }, ...alone,
        // Its moments may come from elsewhere, such as from beats.
        preparation: { ...STAGE_START, offset: 0.6 }, delivery: { ...STAGE_START, offset: 1 }, finish: { ...STAGE_START, offset: 1.5 },
      })],
    });
    for (const [name, second] of [["turn", 0.6], ["contact", 1], ["end", 1.5]] as const) assertNear(played.second(`blow/${name}`), second, name);
    assertNear(distanceOf(played.frame("arm", "tip", 0.6).position, { x: 0, y: 0.75, z: 0.45 }), 0, "turn");
    assertNear(distanceOf(played.frame("arm", "tip", 1).position, target), 0, "target");
    const speed: number = (played.frame("arm", "tip", 1.0005).position.z - played.frame("arm", "tip", 0.9995).position.z) / 0.001;
    assertNear(speed, 1, "speed", 0.06);
  });

  test("a held thing is swung and stays in its grip", (): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad"),
        placeBox({ id: "club", half: small, mass: 0.5, at: reacherTip(0.5, { turn: 0, lift: 40, bend: -80 }) }),
      ],
      statements: [AutoMovieMotionStrike.swing({
        id: "blow", location, from: STAGE_START, end: onPart("club", "middle"), target: worldAt(reacherTip(0.5, AT)), speed: null,
        windup: { type: "joints", joints: JOINTS }, between: { a: { bodies: ["club"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.5, delivery: { ...STAGE_START, offset: 0.9 }, finish: 0.4, ...alone, holds: null,
        grips: [{ a: tip, b: onPart("club", "middle"), hold: { turnX: { type: "kept", at: STAGE_START }, turnY: { type: "kept", at: STAGE_START }, turnZ: { type: "kept", at: STAGE_START } } }],
      })],
    });
    for (const second of [0, 0.3, 0.6, 0.9, 1.2, 2]) {
      assertNear(distanceOf(played.frame("club", "middle", second).position, played.frame("arm", "tip", second).position), 0, `grip at ${second}`);
    }
    assertNear(distanceOf(played.frame("club", "middle", 0.9).position, reacherTip(0.5, AT)), 0, "target");
    // Each joint comes to its turn at its own time before the moment that is named.
    assertNear(played.value("arm", "lift", 0.6), 45, "turn of the lift", 0.5);
    assertNear(played.value("arm", "bend", 0.7), -130, "turn of the bend", 0.5);
  });

  test("a thrown thing reaches its place by weight alone", (): void => {
    const target: IAutoMovieVector3 = { x: 0.2, y: 0.5, z: 2.2 };
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({ id: "ball", half: small, mass: 0.2, at: reacherTip(0.5, { turn: 0, lift: 40, bend: -80 }) }),
      ],
      statements: [AutoMovieMotionStrike.launch({
        id: "throws", location, from: STAGE_START, thrown: onPart("ball", "middle"), windup: { type: "joints", joints: JOINTS },
        grips: [{ a: tip, b: onPart("ball", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
        leaves: { type: "place", target: worldAt(target), arrives: 0.6 }, preparation: 0.5, delivery: 0.4, finish: 0.4, ...alone,
      })],
    });
    assertNear(played.second("throws/release"), 0.9, "release");
    assertNear(played.second("throws/arrival"), 1.5, "arrival");
    const from: IAutoMovieVector3 = played.frame("ball", "middle", 0.9).position;
    assertNear(distanceOf(from, played.frame("arm", "tip", 0.9).position), 0, "in the grip at the release");
    assertNear(distanceOf(played.frame("ball", "middle", 1.5).position, target), 0, "target");
    // Half way in time a parabola stands g T^2 / 8 over the chord.
    const half: IAutoMovieVector3 = played.frame("ball", "middle", 1.2).position;
    assertNear(half.y, (from.y + target.y) / 2 + (9.81 * 0.6 ** 2) / 8, "height");
    assertNear(half.x, (from.x + target.x) / 2, "aside");
    assertNear(half.z, (from.z + target.z) / 2, "ahead");
  });

  test("a thing leaves what has struck it with the stated speed", (): void => {
    const middle: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const played = playActs({
      seconds: 1.4,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "ball", half: small, mass: 0.2, at: middle }),
        placeBox({ id: "tee", half: { x: 0.02, y: 0.335, z: 0.02 }, mass: null, at: { ...middle, y: 0.335 } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", location, from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "blow/contact" }, stance: UNSTATED }),
        AutoMovieMotionStrike.strike({
          id: "blow", location, from: STAGE_START, end: tip, target: worldAt({ ...middle, z: middle.z - small.z }), speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: ARM, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.6, delivery: 0.4, finish: 0.3, ...alone,
        }),
        AutoMovieMotionStrike.send({
          id: "flies", location, from: { type: "instant", id: "blow/contact" }, thing: onPart("ball", "middle"),
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: 1.5 } }, speedTolerance: 0.05 },
        }),
      ],
    });
    assertNear(played.second("flies/end"), 1, "it leaves with the touch");
    assertNear(distanceOf(played.frame("ball", "middle", 0.9).position, middle), 0, "it lies until then");
    const { y, z } = played.frame("ball", "middle", 1.2).position;
    assertNear(z, middle.z + 1.5 * 0.2, "ahead", 0.011);
    assertNear(y, middle.y - (9.81 * 0.2 ** 2) / 2, "height", 0.011);
  });

  test("the first touch decides what follows, and a miss is one of the answers", (): void => {
    const end: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.85 };
    const play = (pad: IAutoMovieStagingBody) => playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), pad, placeReacher({ id: "flag", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionReach.bring({ id: "goes", location, from: STAGE_START, until: { type: "instant", id: "hit/met" }, end: tip, target: worldAt(end), arrives: 1.5, stance: UNSTATED }),
        AutoMovieMotionStrike.outcomes({
          id: "hit", location, after: STAGE_START, latest: { type: "instant", id: "goes/arrival" },
          cases: [{ id: "touched", a: ARM, b: { bodies: ["pad"] }, statements: flag("up", -20) }], otherwise: flag("down", -140),
        }),
      ],
    });
    // The pad begins 15 cm before the end of the way.
    const touched = play(placeBox({ id: "pad", half: { x: 0.2, y: 0.2, z: 0.1 }, mass: null, at: { x: 0, y: 0.7, z: 0.8 } }));
    const missed = play(away("pad"));
    assertNear(missed.second("hit/met"), 1.5, "a miss ends with the planned moment");
    assertNear(distanceOf(missed.frame("arm", "tip", 1.5).position, end), 0, "the whole way");
    assertNear(missed.value("flag", "bend", 3), -140, "the answer to a miss", 0.5);
    const met: number = touched.second("hit/met");
    assert.ok(met < 1.5, `it touches at ${met}`);
    assertNear(touched.value("flag", "bend", 3), -20, "the answer to the touch", 0.5);
    for (const second of [0.2 * met, 0.6 * met, 0.99 * met]) {
      assertNear(distanceOf(touched.frame("arm", "tip", second).position, missed.frame("arm", "tip", second).position), 0, `before the touch at ${second}`, 1e-12);
    }
  });
});
