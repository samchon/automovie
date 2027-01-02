import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingBody, IAutoMovieStagingGoal, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { armBase } from "../../internal/test/staging/armBase";
import { assertNear } from "../../internal/test/staging/assertNear";
import { assertOnlyMissed, drawForMisses } from "../../internal/test/staging/assertOnlyMissed";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
import { listMissed } from "../../internal/test/staging/listMissed";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";

useStageCompiler();

const tip = onPart("arm", "tip");
const ARM = { bodies: ["arm"], only: [{ body: "arm", part: "far" }] };
const AT = { turn: 0, lift: 10, bend: -70 } as const;
/** An arm of two bars of 0.5 m that begins 0.2 m behind the ball that it strikes. At its usual begin it would lie in the ball. */
const BEHIND = { lift: 60, bend: -120 } as const;
/** Where the tip of that arm is while its last bar comes down by 45 degrees. */
const MEETS: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 45, bend: -90 });
/** Ahead of the tip and above it lies the foremost point of the half ball of 0.02 m in which the bar ends. A ball of 0.06 m has the middle of its near face there. */
const STRUCK: IAutoMovieVector3 = { x: 0, y: MEETS.y + 0.02 * Math.SQRT1_2, z: MEETS.z + 0.02 * (1 - Math.SQRT1_2) + 0.03 };
/** Half of the height of what the ball lies on. */
const TEE: number = (STRUCK.y - 0.03) / 2;
const JOINTS = [
  { coordinate: { body: "arm", of: "lift" }, begins: 0.3, turn: 45, at: AT.lift, share: 0.7 },
  { coordinate: { body: "arm", of: "bend" }, begins: 0.2, turn: -130, at: AT.bend, share: 0.6 },
] as const;
const alone = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;
const small: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const away = (id: string): IAutoMovieStagingBody => placeBox({ id, half: small, mass: null, at: { x: 5, y: 1, z: 5 } });
const flag = (id: string, bend: number): readonly IAutoMovieStagingStatement[] => [AutoMovieMotionPosture.show({
  id, from: { type: "instant", id: "hit/met" }, bends: [{ coordinate: { body: "flag", of: "bend" }, value: bend }], arrives: 0.5, lasts: null,
})];

const goalsOf = (statement: IAutoMovieStagingStatement): readonly IAutoMovieStagingGoal[] =>
  statement.type === "goal" ? [statement] : statement.type === "group" ? statement.statements.flatMap(goalsOf) : [];

/** A body with more links, each on its own hinge 3 m and more aside of its base. None of them belongs to the act. */
function withDistant(body: IAutoMovieStagingBody, count: number, side: 1 | -1): IAutoMovieStagingBody {
  const { rig } = body;
  assert.ok(rig.type === "rig");
  const [base] = rig.links;
  assert.ok(base !== undefined);
  const level = { x: 0, y: 0, z: 0, w: 1 };
  const more = Array.from({ length: count }, (_, i) => ({ ...base, id: `other${i}`, solids: base.solids.map((solid) => ({ ...solid, id: `shape${i}` })) }));
  return {
    ...body,
    rig: {
      ...rig, links: [...rig.links, ...more],
      joints: [...(rig.joints ?? []), ...more.map(({ id }, i) => ({
        id: `joint${i}`, parent: base.id, child: id, frame: { rotation: level, position: { ...ORIGIN, x: side * (i + 3) } },
        motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction: { ...ORIGIN, y: 1 }, range: { least: -90, most: 90 }, rest: 0 }] },
      }))],
      // A place that projects by 1 m, so that nothing is touched there.
      sites: [...(rig.sites ?? []), { id: "spot", material: rig.materials![0]!.id, surface: { type: "point" as const }, on: { type: "link" as const, id: base.id, frame: { rotation: level, position: { ...ORIGIN, z: -1 } } } }],
    },
  };
}

describe("Something that is met with speed", (): void => {
  test.each([
    ["pass", true], ["pass", false], ["solid", true], ["solid", false],
  ] as const)("a blow of the law %s, whose links are named: %s, takes no more work for distant links", (law, named): void => {
    const at: IAutoMovieVector3 = reacherTip(0.5, AT);
    const [few, many] = [4, 8].map((count) => {
      const executed = new Map<string, number>();
      const compiler = new AutoMovieCompiler({
        observe: ({ type, name }) => {
          if (type === "execute" || type === "service") executed.set(name, (executed.get(name) ?? 0) + 1);
        },
      });
      try {
        const played = playActs({
          compiler, seconds: 2,
          bodies: [
            withDistant(placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), count, -1),
            withDistant(placeBox({ id: "pad", half: small, mass: null, at: { ...at, z: at.z + 1 } }), count, 1),
            placeBox({ id: "floor", half: small, mass: null, at: { ...ORIGIN, y: -small.y } }),
          ],
          statements: [AutoMovieMotionStrike.strike({
            id: "blow", from: STAGE_START, end: tip, target: onPart("pad", "spot"), speed: null, windup: { type: "joints", joints: JOINTS },
            between: named ? { a: ARM, b: { bodies: ["pad"], only: [{ body: "pad", part: "box" }] } } : { a: { bodies: ["arm"] }, b: { bodies: ["pad"] } },
            law: law === "pass" ? { type: law } : { type: law, depth: 0 }, preparation: 0.5, delivery: 0.4, finish: 0.4,
            ...alone, bearings: [{ type: "stays", end: onPart("arm", "post"), on: onPart("floor", "top") }],
          })],
        });
        const ways = [0, 0.3, 0.6, 0.8, 0.9, 1.2, 2].map((second) => played.frame("arm", "tip", second).position);
        return { ways, poses: executed.get("stagingCompilation.pose") ?? 0, approaches: executed.get("stagingCompilation.approach") ?? 0 };
      } finally {
        compiler.close();
      }
    });
    assert.ok(few !== undefined && many !== undefined);
    assertNear(distanceOf(few.ways[4]!, at), 0, "the tip at the spot");
    assert.deepEqual(many, few);
    assert.ok(few.poses > 0 && few.poses <= 2, `${few.poses} poses`);
    assert.ok(few.approaches > 0 && few.approaches <= 6, `${few.approaches} approaches`);
  });

  test("the stated turning point fixes the duration of a slide through contact", (): void => {
    const results = [];
    for (const axis of ["x", "z"] as const) {
      const id = axis === "x" ? "shuttle" : "piston";
      const scale = axis === "x" ? 2 : 1;
      const along = { ...ORIGIN, [axis]: 1 };
      const level = { x: 0, y: 0, z: 0, w: 1 };
      const body: IAutoMovieStagingBody = {
        id, fixed: true,
        start: { in: { type: "world" }, place: { position: ORIGIN, rotation: level },
          values: [{ of: "travel", value: 0.9 * scale }] },
        rig: {
          type: "rig", id, links: ["guide", "tip"].map((name) => ({ id: name, mass: null, solids: [] })),
          joints: [{
            id: "travel", parent: "guide", child: "tip", frame: { position: ORIGIN, rotation: level },
            motion: { type: "axes", axes: [{
              id: "along", motion: "slide", direction: along, rest: scale, range: { least: 0.1 * scale, most: 3 * scale },
            }] },
          }],
        },
      };
      for (const wanted of [3, 6.18]) {
        const { played, errors } = drawActs({
          seconds: 1.5, gravity: 0, bodies: axis === "x" ? [away("pad"), body] : [body, away("pad")],
          statements: [AutoMovieMotionStrike.strike({
            id: "press", from: STAGE_START, end: onPart(id, "tip"),
            target: worldAt({ ...ORIGIN, [axis]: scale }),
            // The shuttle states its direction at twice the unit length, which changes no speed.
            speed: { along: { ...ORIGIN, [axis]: scale }, value: wanted * scale, tolerance: 0.05 * scale },
            windup: { type: "place", turn: { ...ORIGIN, [axis]: -0.3 * scale } },
            between: { a: { bodies: [id] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
            preparation: 0.5, delivery: 0.15, finish: 0.5, ...alone,
          })],
        });
        const read = (second: number) => played.value(id, "travel", second) / scale;
        const speed = (read(0.6505) - read(0.6495)) / 0.001;
        const answers = played.report.statements.find(({ statement }) => statement.path.at(-1) === "speed")?.answers ?? [];
        const miss = answers.map(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible"
          ? Math.abs(outcome.remains.value) / scale : null);
        results.push({
          axis, wanted, speed, miss, start: played.second("press/turn"), end: played.second("press/contact"),
          samples: [0.5, 0.51, 0.55, 0.65].map(read), told: errors.map(({ kind, reason }) => `${kind}: ${reason}`),
        });
      }
    }
    // From rest at the turn it has 0.15 s for 0.3 m, so 3 m/s are in reach and 6.18 m/s are not.
    // Nobody requires the speed, so what is left of it stands in the answer of its statement and is no error.
    assert.ok(results.every(({ wanted, speed, miss, samples, start, end, told }) =>
      Math.abs(start - 0.5) <= 0.001 && Math.abs(end - 0.65) <= 0.001 &&
      Math.abs(samples[0]! - 0.7) <= 0.001 && Math.abs(samples[3]! - 1) <= 0.001 && samples[2]! > 0.71 &&
      told.length === 0 && (wanted === 3 ? Math.abs(speed - wanted) <= 0.05
        : speed > 2 && speed < 6.01 && miss.some((value) => value !== null && Math.abs(value - (wanted - speed)) <= 0.05))),
    JSON.stringify(results));
  });

  test("each joint turns at its own second and the end meets the target", (): void => {
    const target: IAutoMovieVector3 = reacherTip(0.55, AT);
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.55, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: tip, target: worldAt(target), speed: null, windup: { type: "joints", joints: JOINTS },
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
        id: "blow", from: STAGE_START, end: tip, target: worldAt(reacherTip(0.5, AT)), speed: null,
        // Fastest after 0.35 of its way, a bend of 60 degrees has to gain 120 / T within 0.35 T. That is 8571 deg/s2 for
        // 0.2 s, beyond the 7200 of the joint, and 2143 for 0.4 s.
        windup: { type: "joints", joints: [{ ...JOINTS[0], share: 1, peak }, { ...JOINTS[1], begins: 0.4, share: 1, peak }] },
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
        id: "blow", from: { ...STAGE_START, offset: 0.5 }, end: tip, target: worldAt({ x: 0, y: 0.7, z: 0.7 }), speed: null,
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.3, ...alone,
      })],
    });
    for (const second of [0, 0.25, 0.5]) assertNear(distanceOf(played.frame("arm", "tip", second).position, start), 0, `at ${second}`);
    assertNear(distanceOf(played.frame("arm", "tip", 1.1).position, { x: 0, y: 0.75, z: 0.45 }), 0, "turn");
  });

  test("a turning place, and a speed along one line", (): void => {
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: tip, target: worldAt(target), speed: { along: { x: 0, y: 0, z: 1 }, value: 1, tolerance: 0.05 },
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
        id: "blow", from: STAGE_START, end: onPart("club", "middle"), target: worldAt(reacherTip(0.5, AT)), speed: null,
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

  test("a weighted arm swings a ball forward at the speed reflected from the negative axis", () => {
    const base = armBase("swings", "arm", "solid");
    const target = { x: 0, y: 0.7, z: 0.7 };
    const played = playActs({
      seconds: 1.5,
      bodies: [
        base.floor, base.mount(placeReacher({ id: "arm", length: 0.5, at: ORIGIN })), away("pad"),
        placeBox({ id: "ball", half: small, mass: 0.2, at: reacherTip(0.5, { turn: 0, lift: 40, bend: -80 }) }),
      ],
      statements: [AutoMovieMotionStrike.swing({
        id: "swings", from: STAGE_START, end: onPart("ball", "middle"), target: worldAt(target),
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        speed: { along: { x: 0, y: 0, z: -1 }, reflect: "z", value: 1, tolerance: 0.05 },
        between: { a: { bodies: ["ball"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.6, delivery: 0.4, finish: 0.5, ...alone, bearings: [base.bearing], balanced: base.balanced, holds: null,
        grips: [{ a: tip, b: onPart("ball", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
      })],
    });
    base.check(played);
    assertNear(distanceOf(played.frame("ball", "middle", 1).position, target), 0, "the ball reaches its target");
    const index = played.motion.bodies.findIndex(({ id }) => id === "ball");
    const ball = played.reader.read({ second: 1, side: "left", rates: true }).bodies[index];
    assert.ok(ball?.type === "present" && ball.velocities);
    assertNear(ball.velocities[2]!, 1, "speed along positive Z", 0.05);
  });

  test.each([false, true])("a thrown thing reaches its place by weight alone, balanced %s", (balanced): void => {
    const target: IAutoMovieVector3 = { x: 0.2, y: 0.5, z: 2.2 };
    const base = balanced ? armBase("throws", "arm", "solid") : null;
    const arm = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
    const played = playActs({
      seconds: 2,
      bodies: [
        ...(base ? [base.mount(arm), base.floor] : [arm]),
        placeBox({ id: "ball", half: small, mass: 0.2, at: reacherTip(0.5, { turn: 0, lift: 40, bend: -80 }) }),
      ],
      statements: [AutoMovieMotionStrike.launch({
        id: "throws", from: STAGE_START, thrown: onPart("ball", "middle"), windup: { type: "joints", joints: JOINTS },
        grips: [{ a: tip, b: onPart("ball", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
        leaves: { type: "place", target: worldAt(target), arrives: 0.6 }, preparation: 0.5, delivery: 0.4, finish: 0.4, ...alone,
        bearings: base ? [base.bearing] : [], balanced: base?.balanced ?? [],
      })],
    });
    base?.check(played);
    assertNear(played.second("throws/release"), 0.9, "release");
    assertNear(played.second("throws/arrival"), 1.5, "arrival");
    const from: IAutoMovieVector3 = played.frame("ball", "middle", 0.9).position;
    assertNear(distanceOf(from, played.frame("arm", "tip", 0.9).position), 0, "in the grip at the release");
    assertNear(distanceOf(played.frame("ball", "middle", 1.5).position, target), 0, "target");
    // Half way in time a parabola stands g T^2 / 8 over the chord.
    const half: IAutoMovieVector3 = played.frame("ball", "middle", 1.2).position;
    assertNear(half.y, (from.y + target.y) / 2 + (9.81 * (0.6 * 0.6)) / 8, "height");
    assertNear(half.x, (from.x + target.x) / 2, "aside");
    assertNear(half.z, (from.z + target.z) / 2, "ahead");
  });

  test("a thing leaves what has struck it with the stated speed", (): void => {
    const played = playActs({
      seconds: 1.4,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN, values: BEHIND }), placeBox({ id: "ball", half: small, mass: 0.2, at: STRUCK }),
        placeBox({ id: "tee", half: { x: 0.02, y: TEE, z: 0.02 }, mass: null, at: { ...STRUCK, y: TEE } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "blow/contact" }, stance: UNSTATED }),
        AutoMovieMotionStrike.strike({
          id: "blow", from: STAGE_START, end: tip, target: worldAt(MEETS), speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: ARM, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.6, delivery: 0.4, finish: 0.3, ...alone,
        }),
        AutoMovieMotionStrike.send({
          id: "flies", from: { type: "instant", id: "blow/contact" }, thing: onPart("ball", "middle"),
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: 1.5 } }, speedTolerance: 0.05 },
        }),
      ],
    });
    assertNear(played.second("flies/end"), 1, "it leaves with the touch");
    assertNear(distanceOf(played.frame("ball", "middle", 0.9).position, STRUCK), 0, "it lies until then");
    const { y, z } = played.frame("ball", "middle", 1.2).position;
    assertNear(z, STRUCK.z + 1.5 * 0.2, "ahead", 0.011);
    assertNear(y, STRUCK.y - (9.81 * (0.2 * 0.2)) / 2, "height", 0.011);
  });

  test("the first touch decides what follows, and a miss is one of the answers", (): void => {
    const end: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.85 };
    const play = (pad: IAutoMovieStagingBody) => playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), pad, placeReacher({ id: "flag", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, until: { type: "instant", id: "hit/met" }, end: tip, target: worldAt(end), arrives: 1.5, stance: UNSTATED }),
        AutoMovieMotionStrike.outcomes({
          id: "hit", after: STAGE_START, latest: { type: "instant", id: "goes/arrival" },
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
      assertNear(distanceOf(touched.frame("arm", "tip", second).position, missed.frame("arm", "tip", second).position), 0, `before the touch at ${second}`);
    }
    for (const [label, run] of [["touched", touched], ["missed", missed]] as const) {
      assert.deepEqual(
        run.report.statements
          .filter(({ statement: { path } }) => path[0] === "hit" && path[1] !== "outcome")
          .map(({ statement: { path } }) => path),
        [["hit", "begin"], ["hit", "met"], ["hit", "end"]],
        `${label}: outcomes reports only its promised moments outside the taken branch`,
      );
      const unmet = run.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
      assert.deepEqual(
        unmet.map(({ statement: { path } }) => path),
        [["goes", "way", "arrives"]],
        `${label}: exact unmet statement paths across whole staging`,
      );
      for (const entry of unmet) {
        assert.ok(entry.answers.every(({ outcome }) => outcome.type === "untested"), `${label}: cut approach is untested, not missed`);
      }
    }
  });

  test("a blow comes to the attitude that is held and leaves an open direction to it", (): void => {
    const played = playActs({
      seconds: 1.8, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN, values: { turn: 30 } }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        // The target lies aside. The end may miss it sideways, and is not turned about the vertical.
        id: "blow", from: STAGE_START, end: tip, target: worldAt({ x: 0.4, y: 0.7, z: 0.7 }), hold: { x: { type: "open" }, turnY: { type: "held", value: 0 } },
        speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.5, delivery: 0.5, finish: 0.3, ...alone,
      })],
    });
    assertNear(played.value("arm", "turn", 1), 0, "it is not turned", 0.5);
    // Without a turn the arm lies in the plane of its post. Half a degree at 0.7 m is 6 mm.
    const { x, y, z } = played.frame("arm", "tip", 1).position;
    assertNear(x, 0, "aside", 0.0062);
    assertNear(distanceOf({ x: 0, y, z }, { x: 0, y: 0.7, z: 0.7 }), 0, "height and distance");
  });

  test("a blow is fastest where its approach states the peak", (): void => {
    const [early = 0, late = 0] = [0.35, 0.65].map((peak): number => playActs({
      seconds: 1.8, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: tip, target: worldAt({ x: 0, y: 0.7, z: 0.7 }), approach: { pace: { type: "eased", peak } },
        speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.5, delivery: 0.5, finish: 0.3, ...alone,
      })],
    }).frame("arm", "tip", 0.75).position.z);
    assert.ok(early > late + 0.01, `${early} and ${late} m half way in time`);
  });

  test("a swung thing that is held up to the contact falls behind it", (): void => {
    const start: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const clubStart: IAutoMovieVector3 = { x: start.x, y: start.y - 0.05, z: start.z };
    const topClear = { type: "offset" as const, from: onPart("club", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const swing = (peak: number) => playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad"),
        placeBox({ id: "club", half: small, mass: 0.5, at: clubStart }),
      ],
      statements: [AutoMovieMotionStrike.swing({
        id: "blow", from: STAGE_START, end: onPart("club", "middle"), target: worldAt(target),
        hold: { turnY: { type: "held", value: 0 } },
        approach: { pace: { type: "eased", peak } },
        speed: { along: { x: 0, y: 0, z: 1 }, value: 0.8, tolerance: 0.08 },
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.2 } },
        between: { a: { bodies: ["club"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
        holds: { type: "instant", id: "blow/contact" },
        grips: [{ a: tip, b: topClear, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
      })],
    });
    const played = swing(0.4);
    const late = swing(0.6);
    const middle = played.frame("club", "middle", 0.7).position.z;
    const delayed = late.frame("club", "middle", 0.7).position.z;
    assert.ok(middle > delayed + 0.001, `earlier peak reaches ${middle} m against ${delayed} m`);
    for (const motion of [played, late]) {
      const contact = motion.frame("club", "middle", 0.9);
      assertNear(distanceOf(contact.position, target), 0, "club meets target");
      const rotation = contact.rotation;
      const sine = Math.hypot(rotation.x, rotation.y, rotation.z);
      const turn = sine > 0 ? 2 * Math.atan2(sine, Math.abs(rotation.w)) * rotation.y / sine : 0;
      assertNear(turn, 0, "held vertical turn", Math.PI / 360);
      const rates = (["left", "right"] as const).map((side) => {
        const club = motion.reader.read({ second: 0.9, side, rates: true }).bodies[2];
        assert.ok(club?.type === "present" && club.velocities);
        assertNear(club.velocities[2]!, 0.8, "forward speed", 0.08);
        return club.velocities;
      });
      for (let axis = 0; axis < 6; ++axis)
        assertNear(rates[1]![axis]!, rates[0]![axis]!, `release rate ${axis}`, axis < 3 ? 0.01 : 0.5);
    }
    // After finite holds ends at contact (0.9 s), gravity separates the club from the tip.
    assert.ok(distanceOf(played.frame("club", "middle", 1.5).position, played.frame("arm", "tip", 1.5).position) > 0.05, "finite holds releases club after contact");
  });

  test("a machine swings what hangs on its hook", (): void => {
    const machine = placeExcavator({ id: "machine", at: ORIGIN, start: [6, 2.5, -40] });
    const restHook = playActs({ seconds: 0.1, gravity: 0, bodies: [machine], statements: [] }).frame("machine", "hook", 0).position;
    const swung = playActs({
      seconds: 5,
      bodies: [machine, away("pad"), placeBox({ id: "wrecking", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 50, at: restHook })],
      statements: [AutoMovieMotionStrike.swing({
        id: "dig", from: STAGE_START, end: onPart("wrecking", "middle"), target: worldAt({ x: 0, y: 2.5, z: 7 }),
        speed: null, windup: { type: "place", turn: { x: 0, y: 0, z: -0.5 } },
        between: { a: { bodies: ["wrecking"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        // The stick turns by 6.3 degrees and back by 6.51 at no more than 11.5 deg/s2. An eased pace does that in 2 and 2.04 s.
        preparation: 2.1, delivery: 2.1, finish: 0.5, ...alone, holds: null,
        grips: [{ a: onPart("machine", "hook"), b: onPart("wrecking", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
      })],
    });
    assertNear(distanceOf(swung.frame("wrecking", "middle", 4.2).position, { x: 0, y: 2.5, z: 7 }), 0, "second body swung held thing");
  });

  test("a grip on a thing that lies out of reach is told", (): void => {
    const missed = drawForMisses({
      seconds: 1.5,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN }), away("pad"), placeBox({ id: "club", half: small, mass: 0.5, at: { x: 0, y: 0.7, z: 3 } })],
      statements: [AutoMovieMotionStrike.swing({
        id: "badGrip", from: STAGE_START, end: onPart("club", "middle"), target: worldAt({ x: 0, y: 0.7, z: 0.6 }), speed: null,
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.1 } },
        between: { a: { bodies: ["club"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.4, delivery: 0.4, finish: 0.3, ...alone, holds: null,
        grips: [{ a: tip, b: onPart("club", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
      })],
    });
    assert.ok(isMissed(missed, "badGrip", "grip0"), "the grip is told");
    // Only the unreachable grip is missed, with a measured residual and the nearest swing played.
    assert.deepEqual(listMissed(missed.played), ["badGrip/grip0"], "only the unreachable grip is missed");
    assertOnlyMissed(missed, "m", "error", "badGrip/grip0");
    const grip = missed.played.report.statements.find(({ statement }) => statement.path.join("/") === "badGrip/grip0");
    const miss = grip?.answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible");
    assert.ok(miss && (miss.outcome.type === "nearest" || miss.outcome.type === "impossible"));
    const worst = miss.worst;
    assert.ok(typeof worst === "number", "the miss names its worst second");
    assert.equal(miss.outcome.remains.unit, "m");
    assert.ok(miss.outcome.remains.value > 0, `missed by ${miss.outcome.remains.value} m`);
    const gap = distanceOf(missed.played.frame("arm", "tip", worst).position, missed.played.frame("club", "middle", worst).position);
    assert.ok(gap > 0.001, `the tip is out of reach by ${gap} m`);
    assert.ok(gap > miss.outcome.remains.value, `the measured gap ${gap} m exceeds the ${miss.outcome.remains.value} m residual`);
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.6 };
    const before = distanceOf(missed.played.frame("arm", "tip", 0).position, target);
    const moved = distanceOf(missed.played.frame("arm", "tip", 0.9).position, missed.played.frame("arm", "tip", 0).position);
    const after = distanceOf(missed.played.frame("arm", "tip", 0.9).position, target);
    assert.ok(moved > 0.01, `the nearest swing still plays: the tip moves ${moved} m`);
    assert.ok(after < before, `the nearest swing brings the tip toward the target: ${before} -> ${after}`);
  });

  test("a thing that another statement grips is let go at its place with its speed", (): void => {
    const start: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const releasePlace: IAutoMovieVector3 = { x: 0, y: 0.75, z: 0.65 };
    const speedPlayed = playActs({
      seconds: 1.6,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "ball", half: small, mass: 0.2, at: start })],
      statements: [
        AutoMovieMotionContact.hold({
          id: "externalGrip", from: STAGE_START, a: tip, b: onPart("ball", "middle"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          lasts: { type: "instant", id: "throws/release" }, stance: UNSTATED,
        }),
        AutoMovieMotionStrike.launch({
          id: "throws", from: STAGE_START, thrown: onPart("ball", "middle"),
          grips: [],
          windup: { type: "place", turn: { x: 0, y: 0, z: -0.15 }, release: worldAt(releasePlace) },
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0.5, z: 1.5 }, angular: { x: 0, y: 90, z: 0 } }, speedTolerance: 0.1, turnTolerance: 10 },
          preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
        }),
      ],
    });
    assertNear(distanceOf(speedPlayed.frame("ball", "middle", 0.9).position, releasePlace), 0, "release place met");
    const release = speedPlayed.second("throws/release");
    assertNear(release, 0.9, "release clock", 1e-9);
    const released = (["left", "right"] as const).map((side) => {
      const ball = speedPlayed.reader.read({ second: release, side, rates: true }).bodies[1];
      assert.ok(ball?.type === "present" && ball.velocities);
      return Array.from(ball.velocities);
    });
    for (const [x, y, z, wx, wy, wz] of released) {
      assertNear(AutoMovieGeometryMath.hypot(wx!, wy! - 90, wz!), 0, "release spin " + JSON.stringify(released), 10);
      assertNear(AutoMovieGeometryMath.hypot(x!, y! - 0.5, z! - 1.5), 0, "release velocity " + JSON.stringify(released), 0.1);
    }
    assertNear(speedPlayed.frame("ball", "middle", 1.1).position.z, releasePlace.z + 1.5 * 0.2, "ball travels at release linear speed", 0.03);
  });

  test("a thing that joints throw from a stated place comes to its target in a held attitude", (): void => {
    const start: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const target: IAutoMovieVector3 = { x: 0, y: 0.6, z: 1.8 };
    const placePlayed = playActs({
      seconds: 2,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "ball", half: small, mass: 0.2, at: start })],
      statements: [AutoMovieMotionStrike.launch({
        id: "tosses", from: STAGE_START, thrown: onPart("ball", "middle"),
        windup: { type: "joints", joints: JOINTS, release: worldAt(reacherTip(0.5, AT)) },
        grips: [{ a: tip, b: onPart("ball", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
        leaves: { type: "place", target: worldAt(target), hold: { turnX: { type: "open" }, turnY: { type: "held", value: 0 }, turnZ: { type: "open" } }, arrives: 0.5 },
        preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
      })],
    });
    const arrival = placePlayed.frame("ball", "middle", 1.4);
    assertNear(distanceOf(arrival.position, target), 0, "place arrival with hold met");
    const { x, y, z, w } = arrival.rotation;
    const sine = AutoMovieGeometryMath.hypot(x, y, z);
    const angle = 2 * AutoMovieGeometryMath.atan2(sine, Math.abs(w));
    const aboutY = sine === 0 ? 0 : (angle * y * 180) / (Math.PI * sine);
    assertNear(aboutY, 0, "held Y component of the rotation vector", 0.5);
  });

  test("a throw whose release is out of reach is told", (): void => {
    const missed = drawActs({
      seconds: 1.6,
      bodies: [placeReacher({ id: "arm", length: 0.4, at: ORIGIN }), placeBox({ id: "ball", half: small, mass: 0.2, at: reacherTip(0.4, { turn: 0, lift: 40, bend: -80 }) })],
      statements: [AutoMovieMotionStrike.launch({
        id: "impossible", from: STAGE_START, thrown: onPart("ball", "middle"),
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.1 }, release: worldAt({ x: 0, y: 0.7, z: 3 }) },
        grips: [{ a: tip, b: onPart("ball", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
        leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: 2 } }, speedTolerance: 0.1 },
        preparation: 0.4, delivery: 0.4, finish: 0.3, ...alone,
      })],
    });
    assert.ok(isMissed(missed, "impossible", "leaves"), "the place of the release is told");
  });

  test("the place to which a thing is sent or thrown is a demand", (): void => {
    const leaves = { type: "place", target: worldAt({ x: 0, y: 0.5, z: 1.5 }), arrives: 0.5 } as const;
    const acts = [
      AutoMovieMotionStrike.send({ id: "sent", from: STAGE_START, thing: onPart("ball", "middle"), leaves }),
      AutoMovieMotionStrike.launch({
        id: "thrown", from: STAGE_START, thrown: onPart("ball", "middle"), grips: [], leaves,
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.1 }, release: worldAt({ x: 0, y: 0.7, z: 0 }) }, preparation: 0.4, delivery: 0.4, finish: 0.3, ...alone,
      }),
    ];
    for (const act of acts) {
      const goals = goalsOf(act).filter(({ required }) => required === true);
      assert.deepEqual(goals.map(({ id }) => id), ["arrives"], act.id);
    }
  });

  test("a sent thing comes to its place at its time", (): void => {
    // An upright face is pushed ahead, so the ball leaves level with 1.5 m/s and falls from rest.
    const flight: number = 0.3;
    const landAt: IAutoMovieVector3 = { x: 0, y: STRUCK.y - (9.81 * (flight * flight)) / 2, z: STRUCK.z + 1.5 * flight };
    const placeSent = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN, values: BEHIND }), placeBox({ id: "ball", half: small, mass: 0.2, at: STRUCK }),
        placeBox({ id: "tee", half: { x: 0.02, y: TEE, z: 0.02 }, mass: null, at: { ...STRUCK, y: TEE } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "blow/contact" }, stance: UNSTATED }),
        AutoMovieMotionStrike.strike({
          id: "blow", from: STAGE_START, end: tip, target: worldAt(MEETS), speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: ARM, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
        }),
        AutoMovieMotionStrike.send({
          id: "flies", from: { type: "instant", id: "blow/contact" }, thing: onPart("ball", "middle"),
          leaves: { type: "place", target: worldAt(landAt), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, arrives: flight },
        }),
      ],
    });
    assertNear(placeSent.second("flies/end"), 0.9 + flight, "place send ends at arrival");
    assertNear(distanceOf(placeSent.frame("ball", "middle", 0.9 + flight).position, landAt), 0, "sent thing reached target place");
  });

  test("a sent thing leaves with a stated speed and turning", (): void => {
    const spinSent = playActs({
      seconds: 2, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN, values: BEHIND }),
        placeBox({ id: "ball", half: small, mass: 0.2, at: STRUCK }),
        placeBox({ id: "tee", half: { x: 0.02, y: TEE, z: 0.02 }, mass: null, at: { ...STRUCK, y: TEE } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "blow/contact" }, stance: UNSTATED }),
        AutoMovieMotionStrike.strike({
          id: "blow", from: STAGE_START, end: tip, target: worldAt(MEETS), speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: ARM, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
        }),
        AutoMovieMotionStrike.send({
          id: "spins", from: { type: "instant", id: "blow/contact" }, thing: onPart("ball", "middle"),
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: 1 }, angular: { x: 0, y: 120, z: 0 } }, speedTolerance: 0.05, turnTolerance: 5 },
        }),
      ],
    });
    const contact = spinSent.second("spins/begin");
    const outgoing = spinSent.reader.read({ second: contact, side: "right", rates: true }).bodies[1];
    assert.ok(outgoing?.type === "present" && outgoing.velocities);
    const [x, y, z, wx, wy, wz] = outgoing.velocities;
    assertNear(AutoMovieGeometryMath.hypot(x!, y!, z! - 1), 0, "sent velocity", 0.05);
    assertNear(AutoMovieGeometryMath.hypot(wx!, wy! - 120, wz!), 0, "sent spin", 5);
    assertNear(spinSent.frame("ball", "middle", 1.4).position.z, STRUCK.z + 0.5, "linear speed met", 0.03);
    const { rotation: spinRot } = spinSent.frame("ball", "middle", 1.4);
    assertNear((2 * AutoMovieGeometryMath.acos(Math.min(1, Math.abs(spinRot.w))) * 180) / Math.PI, 60, "angular speed met", 5);
  });

  test("a thing that something holds does not leave, and that is told", (): void => {
    const middle: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    // A ball that is pinned to the world cannot leave with 5 m/s.
    const missed = drawActs({
      seconds: 1, gravity: 0,
      bodies: [placeBox({ id: "ball", half: small, mass: 0.2, at: middle })],
      statements: [
        AutoMovieMotionContact.hold({ id: "pinned", from: STAGE_START, a: worldAt(middle), b: onPart("ball", "middle"), lasts: null, stance: UNSTATED }),
        AutoMovieMotionStrike.send({
          id: "stuck", from: { ...STAGE_START, offset: 0.3 }, thing: onPart("ball", "middle"),
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: 5 } }, speedTolerance: 0.05 },
        }),
      ],
    });
    assert.ok(isMissed(missed, "stuck", "leavesWith"), "the speed is told");
    const pinned = missed.played.reader.read({ second: 0.3, side: "right", rates: true }).bodies[0];
    assert.ok(pinned?.type === "present" && pinned.velocities);
    assertNear(pinned.velocities[2]!, 0, "the attachment holds the ball", 0.001);
    const gaps = missed.played.report.statements.filter(({ statement }) => statement.path.join("/") === "stuck/way/leavesWith")
      .flatMap(({ answers }) => answers.flatMap(({ outcome }) =>
        (outcome.type === "nearest" || outcome.type === "impossible") && outcome.remains.unit === "m/s" ? [outcome.remains.value] : []));
    assertNear(Math.max(...gaps), 5, "missing departure speed", 0.001);
  });

  test("of two things that are touched at once the first listed one decides", (): void => {
    const played = meetTwo({ first: 0.78, second: 0.78, after: 0 });
    assertNear(played.value("flag", "bend", 3), -25, "the answer to the first", 0.5);
  });

  test("the only thing in the way decides, and not before the search begins", (): void => {
    const played = meetTwo({ first: null, second: 0.82, after: 0.5 });
    assert.ok(played.second("hit/met") >= 0.5, `it meets at ${played.second("hit/met")}`);
    assertNear(played.value("flag", "bend", 3), -110, "the answer to the second", 0.5);
  });
});

/** Whether the report says that one statement of an act is not met. */
const isMissed = ({ played }: ReturnType<typeof drawActs>, act: string, id: string): boolean => {
  const address = id === "grip0" ? [act, id] : [act, "way", id];
  const own = played.report.statements.filter(({ statement: { path } }) =>
    path.length === address.length && path.every((name, index) => name === address[index]));
  assert.equal(own.length, 1, JSON.stringify(address));
  return own[0]!.answers.some(({ outcome }) =>
    (outcome.type === "nearest" || outcome.type === "impossible") && Math.abs(outcome.remains.value) > 0);
};

/** An arm goes ahead until it meets one of two pads, each at its distance or away. */
function meetTwo(props: { readonly first: number | null; readonly second: number; readonly after: number }) {
  const pad = (id: string, z: number | null): IAutoMovieStagingBody => z === null ? away(id)
    : placeBox({ id, half: { x: 0.2, y: 0.2, z: 0.08 }, mass: null, at: { x: 0, y: 0.7, z } });
  return playActs({
    seconds: 3,
    bodies: [
      placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), pad("padA", props.first), pad("padB", props.second),
      placeReacher({ id: "flag", length: 0.3, at: { x: 3, y: 0, z: 0 } }),
    ],
    statements: [
      AutoMovieMotionReach.bring({
        id: "goes", from: STAGE_START, until: { type: "instant", id: "hit/met" }, end: tip, target: worldAt({ x: 0, y: 0.7, z: 0.85 }), arrives: 1.5, stance: UNSTATED,
      }),
      AutoMovieMotionStrike.outcomes({
        id: "hit", after: { ...STAGE_START, offset: props.after }, latest: { type: "instant", id: "goes/arrival" },
        cases: [
          { id: "first", a: ARM, b: { bodies: ["padA"] }, statements: flag("upFirst", -25) },
          { id: "second", a: ARM, b: { bodies: ["padB"] }, statements: flag("upSecond", -110) },
        ],
        otherwise: flag("down", -140),
      }),
    ],
  });
}

test("a successful touch starts the selected branch at rest before the deadline", () => {
  const played = meetTwo({ first: null, second: 0.82, after: 0.5 });
  const met = played.second("hit/met");
  assert.ok(met >= 0.5 && met < 1.5);
  const events = played.motion.events.filter(({ kind }) => kind === "instant")
    .map(({ second, statement }) => ({ second, path: statement.path.join("/") }));
  const edge = (name: string) => events.find(({ path }) => path.endsWith(name));
  assert.ok(!events.some(({ path }) => path.includes("upFirst") || path.includes("down")));
  const begin = edge("upSecond/begin");
  const arrival = edge("upSecond/arrival");
  assert.ok(begin && arrival, JSON.stringify(events));
  assertNear(begin.second, met, "branch starts at contact", 1e-9);
  assertNear(arrival.second, met + 0.5, "branch finishes its bend", 1e-9);
  for (const [second, angle] of [[met, -80], [arrival.second, -110]] as const) {
    for (const side of ["left", "right"] as const) {
      assertNear(played.value("flag", "bend", second, undefined, side), angle, "bend", 0.5);
      const flag = played.reader.read({ second, side, rates: true }).bodies[3];
      assert.ok(flag?.type === "present" && flag.rates);
      assertNear(flag.rates[2]!, 0, "flag at rest", 0.001);
    }
  }
  const middle = played.reader.read({ second: met + 0.25, rates: true }).bodies[3];
  assert.ok(middle?.type === "present" && middle.rates && middle.rates[2]! < 0);
});

test("the turning point of a throw goes along with the drawn place and attitude of its release", () => {
  const place: IAutoMovieVector3 = { x: 0, y: 0.75, z: 0.65 };
  const [distance, angle, back] = [0.02, 6, 0.15];
  const ways = [7, 19].map((seed) => {
    const played = playActs({
      seconds: 1.3,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({ id: "ball", half: small, mass: 0.2, at: reacherTip(0.5, { turn: 0, lift: 40, bend: -80 }) }),
      ],
      statements: [AutoMovieMotionStrike.launch({
        id: "throws", from: STAGE_START, thrown: onPart("ball", "middle"),
        grips: [{ a: tip, b: onPart("ball", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
        windup: {
          type: "place", turn: { ...ORIGIN, z: -back },
          release: {
            type: "offset", from: { type: "world" }, by: { position: place, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            scatter: { seed, distance: { x: distance, y: distance, z: distance }, angle: { x: angle, y: angle, z: 0 } },
          },
        },
        leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0.5, z: 1.5 } }, speedTolerance: 0.1 },
        preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
      })],
    });
    const [turn, release] = [0.5, 0.9].map((second) => played.frame("ball", "middle", second, "left").position) as [IAutoMovieVector3, IAutoMovieVector3];
    for (const axis of ["x", "y", "z"] as const) assertNear(release[axis], place[axis], `drawn release along ${axis}`, distance + 0.001);
    assert.ok(distanceOf(release, place) > 0.002, "the release is drawn");
    // Two draws would part the points by up to twice the scatter on each axis.
    assertNear(distanceOf(turn, release), back, "the turning point stands off from the drawn release", 0.002);
    const way = { x: turn.x - release.x, y: turn.y - release.y, z: turn.z - release.z };
    const lean = AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(way.x, way.y), -way.z) * 180 / Math.PI;
    // Each point may be off by a millimetre, which is 0.8 degrees over 0.15 m.
    assert.ok(lean <= angle * Math.SQRT2 + 0.8, `${lean} degrees aside`);
    return way;
  });
  assert.ok(distanceOf(ways[0]!, ways[1]!) > 0.002, `the attitude is drawn as well: ${JSON.stringify(ways)}`);
});

test("a sent box keeps its held attitude across a weightless flight", () => {
  const start = { x: 0, y: 1, z: 0 };
  const played = playActs({
    seconds: 1, gravity: 0, bodies: [placeBox({ id: "box", half: small, mass: 0.2, at: start })],
    statements: [
      AutoMovieMotionContact.hold({
        id: "pinned", from: STAGE_START, a: worldAt(start), b: onPart("box", "middle"),
        lasts: { type: "instant", id: "send/begin" }, stance: UNSTATED,
      }),
      AutoMovieMotionStrike.send({
        id: "send", from: { ...STAGE_START, offset: 0.25 }, thing: onPart("box", "middle"),
        leaves: { type: "place", target: worldAt({ ...start, z: 0.5 }), hold: {}, arrives: 0.5 },
      }),
    ],
  });
  for (const second of [0.25, 0.5, 0.75]) {
    const pose = played.frame("box", "middle", second);
    assertNear(distanceOf(pose.position, { ...start, z: second - 0.25 }), 0, "level flight", 0.0003);
    assertNear(2 * AutoMovieGeometryMath.acos(Math.min(1, Math.abs(pose.rotation.w))), 0, "attitude", Math.PI / 360);
  }
});
