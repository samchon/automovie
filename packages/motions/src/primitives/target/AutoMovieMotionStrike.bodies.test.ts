import type { IAutoMovieStagingBody, IAutoMovieStagingMeetingLaw, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPlacedModel } from "../../internal/test/staging/IPlacedModel";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_LOCATION as location } from "../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertInRange } from "../../internal/test/staging/assertInRange";
import { assertNear } from "../../internal/test/staging/assertNear";
import { compileActs } from "../../internal/test/staging/compileActs";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { onPart } from "../../internal/test/staging/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeHorse } from "../../internal/test/staging/placeHorse";
import { placePerson } from "../../internal/test/staging/placePerson";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { turnedBy } from "../../internal/test/staging/turnedBy";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ground: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 5, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const pad: IAutoMovieStagingBody = placeBox({ id: "pad", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: null, at: { x: 20, y: 1, z: 20 } });
const alone = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;

/** Metres within which an end meets its target and a foothold stays. */
const MET: number = 0.005;

const LENGTH: number = 0.5;
const AT = { turn: 0, lift: 10, bend: -70 } as const;
const JOINTS = [
  { coordinate: { body: "arm", of: "lift" }, begins: 0.3, turn: 45, at: AT.lift, share: 0.7 },
  { coordinate: { body: "arm", of: "bend" }, begins: 0.2, turn: -130, at: AT.bend, share: 0.6 },
] as const;
const PLACE: IAutoMovieVector3 = reacherTip(LENGTH, AT);

/** Half of the edge of what the arm strikes. The nearest face lies at the target. */
const HALF: number = 0.06;
const ball = (from: IAutoMovieVector3 = PLACE): IAutoMovieStagingBody =>
  placeBox({ id: "pad", half: { x: HALF, y: HALF, z: HALF }, mass: 1, at: { ...from, z: from.z + HALF } });

/** An arm that strikes at 0.9 seconds, where its joints bring the tip. */
function blow(props: {
  readonly struck: IAutoMovieStagingBody;
  readonly law: IAutoMovieStagingMeetingLaw;
  readonly beside?: readonly IAutoMovieStagingStatement[];
} & Partial<Pick<AutoMovieMotionStrike.IStrike, "speed" | "until" | "free">>): Parameters<typeof playActs>[0] {
  const { struck, law, beside = [], speed = null, free = [], until } = props;
  return {
    seconds: 2.5, gravity: 0, bodies: [placeReacher({ id: "arm", length: LENGTH, at: ORIGIN }), struck],
    statements: [
      AutoMovieMotionStrike.strike({
        id: "blow", location, from: STAGE_START, end: onPart("arm", "tip"), target: worldAt(PLACE), speed, windup: { type: "joints", joints: JOINTS },
        between: { a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] }, b: { bodies: ["pad"] } }, law,
        preparation: 0.5, delivery: 0.4, finish: 0.4, ...alone, free, ...(until === undefined ? {} : { until }),
      }),
      ...beside,
    ],
  };
}

/** Metres per second of the struck thing, away from the arm. */
const leaving = (played: IPlayedActs, second: number): number =>
  (played.frame("pad", null, second + 0.005).position.z - played.frame("pad", null, second).position.z) / 0.005;

/** A wish of the author about the struck thing. */
const wished = (id: string, second: number, aim: Partial<Extract<Extract<IAutoMovieStagingStatement, { type: "goal" }>["aim"], { type: "frame" }>>): IAutoMovieStagingStatement => ({
  type: "goal", id, location, when: { type: "moment", at: { type: "instant", id: "blow/contact", offset: second } },
  aim: {
    type: "frame", in: { type: "world" }, frame: onPart("pad"),
    hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, ...aim,
  },
});

describe("One blow on bodies of every kind", (): void => {
  test("the teeth of an excavator turn and arrive as the closed form says", (): void => {
    const [radius, height, pitch] = [8, 1, -60];
    const target = {
      type: "offset" as const, from: { type: "world" as const },
      by: { position: { x: 0, y: height, z: radius }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const played = playActs({
      seconds: 6, bodies: [placeExcavator({ id: "machine", at: ORIGIN, start: [7, 1.5, pitch] }), pad],
      statements: [AutoMovieMotionStrike.strike({
        id: "digs", location, from: STAGE_START, end: onPart("machine", "teeth"), target, speed: { along: { x: 0, y: 0, z: 1 }, value: 0.5, tolerance: 0.05 },
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.5 } }, between: { a: { bodies: ["machine"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 2, delivery: 2, finish: 1, ...alone,
        // The pitch of the bucket is the author's, at the turn and at the contact.
        free: ["turn", "contact"].map((id) => ({
          type: "goal" as const, id: `pitch-${id}`, location, when: { type: "moment" as const, at: { type: "instant" as const, id: `digs/${id}` } },
          aim: {
            type: "frame" as const, frame: onPart("machine", "teeth"), in: { type: "offset" as const, from: { type: "world" as const }, by: { position: ORIGIN, rotation: turnedBy("x", -pitch) } },
            hold: { x: { type: "open" as const }, y: { type: "open" as const }, z: { type: "open" as const }, turnY: { type: "open" as const }, turnZ: { type: "open" as const }, turnX: { type: "held" as const, value: 0 } },
          },
        })),
      })],
    });
    // Three hinges have one pose for a place and a pitch, by the law of cosines.
    for (const [second, ahead] of [[2, radius - 0.5], [4, radius]] as const) {
      for (const [joint, value] of Object.entries(excavatorPose(ahead, height, pitch))) assertNear(played.value("machine", joint, second), value, `${joint} at ${second}`, 0.6);
    }
    const speed: number = (played.frame("machine", "teeth", 4.0005).position.z - played.frame("machine", "teeth", 3.9995).position.z) / 0.001;
    assertNear(speed, 0.5, "speed", 0.06);
    assertInRange(played, "machine", 2, 5);
  });

  test.each([0, 0.1, 0.2, 0.4])("a person strikes from a front foot that stands %d m further ahead", (ahead): void => {
    const placed: IPlacedModel = placePerson({ id: "person", person: "m-average", at: ORIGIN });
    const h: number = placed.height;
    const rest: IPlayedActs = playActs({ seconds: 0.1, gravity: 0, bodies: [placed.body], declarations: [placed.declaration], statements: [] });
    const [front, rear] = [rest.frame("person", "leftSole", 0).position, rest.frame("person", "rightSole", 0).position];
    const foothold: IAutoMovieVector3 = { ...front, y: 0, z: front.z + ahead };
    const target: IAutoMovieVector3 = { x: -0.15 * h, y: 1.3 * h, z: 0.6 * h };
    const played = playActs({
      seconds: 1.6, bodies: [ground, placed.body, pad], declarations: [placed.declaration],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", location, from: STAGE_START, end: onPart("person", "rightPalm"), target: worldAt(target), speed: null,
        windup: { type: "joints", joints: [
          { coordinate: { body: "person", of: "rightUpperArm", axis: "x" }, begins: 0.3, turn: -20, at: 65, share: 0.7 },
          { coordinate: { body: "person", of: "rightLowerArm", axis: "flexion" }, begins: 0.2, turn: 110, at: 40, share: 0.7 },
        ] },
        between: { a: { bodies: ["person"] }, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.4, ...alone,
        bearings: [
          { type: "on", end: onPart("person", "leftSole"), on: worldAt(foothold), since: ahead === 0 ? STAGE_START : { type: "instant", id: "blow/turn" }, until: null },
          { type: "on", end: onPart("person", "rightSole"), on: worldAt({ ...rear, y: 0 }), since: STAGE_START, until: null },
        ],
      })],
    });
    assertNear(distanceOf(played.frame("person", "leftSole", 1).position, foothold), 0, "front foot", MET);
    assertNear(distanceOf(played.frame("person", "rightSole", 1).position, { ...rear, y: 0 }), 0, "rear foot", MET);
    assertNear(distanceOf(played.frame("person", "rightPalm", 1).position, target), 0, "target", MET);
    assertInRange(played, "person", 0.6, 1.4);
  });

  test("a horse kicks behind it while three hooves stand", (): void => {
    const placed: IPlacedModel = placeHorse({ id: "horse", horse: "horse", at: ORIGIN });
    const hoof: IAutoMovieVector3 = playActs({ seconds: 0.1, gravity: 0, bodies: [placed.body], declarations: [placed.declaration], statements: [] }).frame("horse", "leftHind", 0).position;
    const target: IAutoMovieVector3 = { x: hoof.x, y: hoof.y + 0.35 * placed.height, z: hoof.z - 0.5 * placed.height };
    const stands = ["leftFore", "rightFore", "rightHind"] as const;
    const played = playActs({
      seconds: 1.4, bodies: [ground, placed.body, pad], declarations: [placed.declaration],
      statements: [AutoMovieMotionStrike.strike({
        id: "kick", location, from: STAGE_START, end: onPart("horse", "leftHind"), target: worldAt(target), speed: { along: { x: 0, y: 0, z: -1 }, value: 4, tolerance: 0.3 },
        windup: { type: "place", turn: { x: 0, y: 0, z: 0.4 } }, between: { a: { bodies: ["horse"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.6, delivery: 0.2, finish: 0.4, ...alone,
        bearings: stands.map((end) => ({ type: "stays" as const, end: onPart("horse", end), on: onPart("ground", "top") })),
      })],
    });
    assertNear(distanceOf(played.frame("horse", "leftHind", 0.8).position, target), 0, "target", MET);
    for (const end of stands) assertNear(distanceOf(played.frame("horse", end, 0.8).position, played.frame("horse", end, 0).position), 0, `${end} stands`, MET);
    const speed: number = (played.frame("horse", "leftHind", 0.7995).position.z - played.frame("horse", "leftHind", 0.8005).position.z) / 0.001;
    assertNear(speed, 4, "speed", 0.31);
  });

  test("what the touch does is the author's choice, and nothing before it changes", (): void => {
    const [pass, dead, lively, stick] = ([{ type: "pass" }, { type: "solid", rebound: 0 }, { type: "solid", rebound: 1 }, { type: "stick" }] as const)
      .map((law) => playActs(blow({ struck: ball(), law })));
    assert.ok(pass && dead && lively && stick);
    for (const played of [dead, lively, stick]) {
      for (const second of [0.2, 0.5, 0.7, 0.85]) {
        for (const [body, part] of [["arm", "tip"], ["pad", null]] as const) {
          assert.deepEqual(played.frame(body, part, second), pass.frame(body, part, second), `${body} at ${second}`);
        }
      }
    }
    // What is passed through stays where it was.
    assertNear(distanceOf(pass.frame("pad", null, 2).position, pass.frame("pad", null, 0).position), 0, "it stays");
    assertNear(distanceOf(pass.frame("arm", "tip", 0.9).position, PLACE), 0, "the tip goes on", MET);
    const [slow, fast] = [leaving(dead, 0.905), leaving(lively, 0.905)];
    assert.ok(slow > 0, `it leaves at ${slow}`);
    // The push of an impact grows with one and the share of the speed that returns.
    assertNear(fast / slow, 2, "the push with a whole rebound against that without one", 0.05);
    const held = (second: number): number => distanceOf(stick.frame("arm", "tip", second).position, stick.frame("pad", null, second).position);
    for (const second of [1.2, 2, 2.5]) assertNear(held(second), held(1), `it sticks at ${second}`, MET);
  });

  test("a wish on what is struck states the speed of the blow", (): void => {
    const law = { type: "solid", rebound: 0.5 } as const;
    const quick = wished("quick", 0, { velocity: { linear: { x: 0, y: 0, z: 1 } }, speedTolerance: 0.05 });
    assertNear(leaving(playActs(blow({ struck: ball(), law, beside: [quick] })), 0.91), 1, "speed", 0.06);
    // Nothing acts on it behind the touch, so it goes 0.8 m in one second.
    const aim: IAutoMovieVector3 = { ...PLACE, z: PLACE.z + HALF + 0.8 };
    const sent = playActs(blow({ struck: ball(), law, beside: [wished("there", 1, { in: worldAt(aim), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } })] }));
    assertNear(distanceOf(sent.frame("pad", null, 1.9).position, aim), 0, "place", MET);
    const both = compileActs(blow({ struck: ball(), law, beside: [quick], speed: { along: { x: 0, y: 0, z: 1 }, value: 6, tolerance: 0.05 } }));
    assert.ok(!both.success, "two speeds of one touch are met");
    const conflict = both.errors.find(({ kind }) => kind === "conflict");
    assert.ok(conflict !== undefined, JSON.stringify(both.errors));
    for (const id of ["quick", "speed"]) assert.ok(JSON.stringify(conflict).includes(id), `${id} is not named: ${JSON.stringify(conflict)}`);
  });

  test("a wind-up is seen from any pose before it", (): void => {
    const act = blow({ struck: pad, law: { type: "pass" } });
    const played = playActs({ ...act, bodies: [placeReacher({ id: "arm", length: LENGTH, at: ORIGIN, values: { turn: 0, lift: 30, bend: -115 } }), pad] });
    for (const { coordinate: { of }, begins, turn } of JOINTS) {
      assertNear(played.value("arm", of, 0.9 - begins), turn, `${of} at its turn`, 0.5);
      // The fastest joint makes 60 degrees and more within 0.2 seconds, and never a step.
      for (let step = 0; step < 1300; step++) {
        const way: number = Math.abs(played.value("arm", of, (step + 1) / 1000) - played.value("arm", of, step / 1000));
        assert.ok(way < 1, `${of} jumps by ${way} degrees at ${step / 1000}`);
      }
    }
    assertInRange(played, "arm", 0.6, 1.3);
  });

  test("a wish for speed takes no joint out of its spread", (): void => {
    for (const speed of [null, { along: { x: 0, y: 0, z: 1 }, value: 3, tolerance: 0.1 }]) {
      const played = playActs(blow({
        struck: pad, law: { type: "pass" }, speed,
        free: [{
          type: "goal", id: "bends", location, when: { type: "moment", at: { type: "instant", id: "blow/contact" } },
          aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "arm", of: "bend" } }, within: { least: AT.bend - 3, most: AT.bend + 3 }, tolerance: 0.5 },
        }],
      }));
      assertNear(played.value("arm", "bend", 0.9), AT.bend, speed === null ? "without a speed" : "with a speed", 3.51);
    }
  });

  test("a blow that is called off is the same until then and no longer", (): void => {
    const law = { type: "pass" } as const;
    const whole = playActs(blow({ struck: pad, law }));
    // Half of the delivery.
    const cut = playActs(blow({ struck: pad, law, until: { type: "instant", id: "start", offset: 0.7 } }));
    for (const second of [0.1, 0.4, 0.6, 0.699]) assert.deepEqual(cut.frame("arm", "tip", second), whole.frame("arm", "tip", second), `at ${second}`);
    assertNear(distanceOf(whole.frame("arm", "tip", 0.9).position, PLACE), 0, "the whole blow", MET);
    assert.ok(distanceOf(cut.frame("arm", "tip", 0.9).position, PLACE) > 0.05);
  });

  test("something that comes in between stops the blow", (): void => {
    const face: number = PLACE.z - 0.1;
    const guard: IAutoMovieStagingBody = placeBox({ id: "pad", half: { x: 0.3, y: 0.5, z: 0.02 }, mass: null, at: { ...PLACE, z: face + 0.02 } });
    const [stopped, free] = [guard, pad].map((struck) => playActs(blow({ struck, law: { type: "solid", rebound: 0 } })));
    assert.ok(stopped && free);
    const last: number = 0.9;
    let nearest: number = -Infinity;
    for (let step = 0; step <= 250; step++) nearest = Math.max(nearest, stopped.frame("arm", "tip", step / 100).position.z);
    assertNear(nearest, face, "it ends at the guard", 0.002);
    // No other way is sought: until the touch it is the way of the free blow.
    for (const second of [0.2, 0.5, 0.65]) assertNear(distanceOf(stopped.frame("arm", "tip", second).position, free.frame("arm", "tip", second).position), 0, `way at ${second}`);
    assertNear(distanceOf(free.frame("arm", "tip", last).position, PLACE), 0, "the free blow", MET);
  });
});
