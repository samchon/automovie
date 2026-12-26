import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsSolveOrder,
  AutoMovieKinematicsStagingOpening,
  AutoMovieKinematicsStagingReading,
  AutoMovieKinematicsStatementReads,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { drawActs } from "../../internal/test/staging/drawActs";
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

describe("Something that is met with speed", (): void => {
  test("a named strike follows its two frames and support independently of distant links", (): void => {
    const at = reacherTip(0.5, AT);
    // The spot is on a projecting frame so that no collision can intervene.
    const extend = (body: IAutoMovieStagingBody, count: number, side: number): IAutoMovieStagingBody => {
      const { rig } = body;
      assert.ok(rig.type === "rig");
      const base = rig.links[0]!;
      const more = Array.from({ length: count }, (_, i) => ({
        ...base, id: `other${i}`,
        solids: base.solids.map((solid) => ({ ...solid, id: `shape${i}` })),
      }));
      return { ...body, rig: {
        ...rig,
        links: [...rig.links, ...more],
        joints: [...(rig.joints ?? []), ...more.map(({ id }, i) => ({
          id: `joint${i}`, parent: base.id, child: id,
          frame: { rotation: { x: 0, y: 0, z: 0, w: 1 }, position: { ...ORIGIN, x: side * (i + 3) } },
          motion: { type: "axes" as const, axes: [{
            id: "turn", motion: "turn" as const, direction: { ...ORIGIN, y: 1 }, range: { least: -90, most: 90 }, rest: 0,
          }] },
        }))],
        sites: [...(rig.sites ?? []), ...(side > 0 ? [{
          id: "spot", material: "wood", surface: { type: "point" as const },
          on: { type: "link" as const, id: base.id, frame: {
            rotation: { x: 0, y: 0, z: 0, w: 1 }, position: { ...ORIGIN, z: -1 },
          } },
        }] : [])],
      } };
    };
    const rounds = [];
    for (const law of ["pass", "solid"] as const) for (const named of [true, false]) {
      const pair = [4, 8].map((n) => {
        const blow = AutoMovieMotionStrike.strike({
          id: "blow", from: STAGE_START, end: tip, target: onPart("pad", "spot"), speed: null,
          windup: { type: "joints", joints: JOINTS }, preparation: 0.5, delivery: 0.4, finish: 0.4,
          between: named ? { a: ARM, b: { bodies: ["pad"], only: [{ body: "pad", part: "box" }] } }
            : { a: { bodies: ["arm"] }, b: { bodies: ["pad"] } },
          law: law === "pass" ? { type: law } : { type: law, depth: 0 },
          ...alone, bearings: [{ type: "stays", end: onPart("arm", "post"), on: onPart("floor", "top") }],
        });
        const staging: IAutoMovieStaging = {
          type: "staging", id: "strike", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
          gravity: { ...ORIGIN, y: -9.81 }, clearance: null, end: { type: "instant", id: "close" }, report: [],
          bodies: [
            extend(placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), n, -1),
            extend(placeBox({ id: "pad", half: small, mass: null, at: { ...at, z: at.z + 1 } }), n, 1),
            placeBox({ id: "floor", half: small, mass: null, at: { ...ORIGIN, y: -small.y } }),
          ],
          statements: [
            { type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } },
            { type: "instant", id: "close", at: { type: "second", second: 2 } }, blow,
          ],
        };
        const read = AutoMovieKinematicsStagingOpening.read({
          staging, rig: () => assert.fail("inline rigs"),
          passes: {
            admitRig: (_, props) => AutoMovieKinematicsRigAdmission.admit(props),
            readStaging: (_, props) => AutoMovieKinematicsStagingReading.read(props),
            findReads: (_, props) => AutoMovieKinematicsStatementReads.find(props),
          },
        });
        assert.ok(read.success, read.success ? "" : JSON.stringify(read.errors));
        const { reads, staging: resolved } = read.value;
        const arrives = resolved.statements.flatMap(({ statement }, i) =>
          statement.type === "goal" && statement.aim.type === "frame" ? [reads.statements[i]!] : []);
        const goals = arrives.map(({ ends, may }) => ({
          frames: ends.map(({ body, target }) => [body, target]),
          moves: may.map(({ body, root, coordinates }) => [body, root, [...coordinates]]),
        }));
        const active = resolved.statements.flatMap(({ statement }, i) =>
          statement.type === "goal" || statement.type === "relation" || statement.type === "meeting" ? [i] : []);
        const order = AutoMovieKinematicsSolveOrder.order({
          staging: resolved, reads, active: Int32Array.from(active), open: null, rows: new Int32Array(0),
        });
        assert.ok(order.success);
        const parts = order.value.parts.map(({ unknowns }) =>
          unknowns.map(({ body, root, coordinates }) => [body, root, [...coordinates]]));
        const executed = new Map<string, number>();
        const compiler = new AutoMovieCompiler({ observe: ({ type, name }) => {
          if (type === "execute" || type === "service") executed.set(name, (executed.get(name) ?? 0) + 1);
        } });
        try {
          const result = compiler.staging.compile({ staging });
          assert.ok(result.value !== null);
          const findings = result.success ? [] : result.errors.map(({ producer, reason }) => [producer, reason]);
          const bearings = resolved.statements.filter(({ statement }) => statement.type === "relation").length;
          const counts = Object.fromEntries(executed);
          return { goals, parts, findings, bearings, counts };
        } finally {
          compiler.close();
        }
      });
      rounds.push(pair);
    }
    for (const pair of rounds) {
      for (const { goals, parts, bearings, findings, counts } of pair) {
        assert.equal(goals.length, 1);
        assert.equal(bearings, 1);
        assert.deepEqual(goals[0]!.frames, [[1, true], [0, false]]);
        // The frame reads the root. Only the solve order can exclude its fixed motion.
        assert.deepEqual(goals[0]!.moves, [[0, true, [0, 1, 2]]]);
        assert.deepEqual(parts, [[[0, false, [0, 1, 2]]]]);
        assert.deepEqual(findings, []);
        assert.ok(counts["stagingCompilation.pose"]! > 0 && counts["stagingCompilation.pose"]! <= 2);
        assert.ok(counts["stagingCompilation.approach"]! > 0 && counts["stagingCompilation.approach"]! <= 6);
      }
      assert.deepEqual(pair[0], pair[1]);
    }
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
      for (const explicit of [false, true]) for (const wanted of [3, 6.18]) {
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
            ...(explicit ? { approach: { from: { type: "instant" as const, id: "press/turn" } } } : {}),
          })],
        });
        const read = (second: number) => played.value(id, "travel", second) / scale;
        const speed = (read(0.6505) - read(0.6495)) / 0.001;
        const answers = played.report.statements.find(({ statement }) => statement.path.at(-1) === "speed")?.answers ?? [];
        const miss = answers.map(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible"
          ? Math.abs(outcome.remains.value) / scale : null);
        results.push({
          axis, explicit, wanted, speed, miss, start: played.second("press/turn"), end: played.second("press/contact"),
          samples: [0.5, 0.51, 0.55, 0.65].map(read), errors: errors.map(({ kind, producer }) => [kind, producer]),
        });
      }
    }
    assert.ok(results.every(({ wanted, speed, miss, samples, start, end, errors }) =>
      errors.length === 0 && Math.abs(start - 0.5) <= 0.001 && Math.abs(end - 0.65) <= 0.001 &&
      Math.abs(samples[0]! - 0.7) <= 0.001 && Math.abs(samples[3]! - 1) <= 0.001 &&
      (wanted === 3 ? Math.abs(speed - wanted) <= 0.05
        : speed > 2 && speed < 6.01 && miss.some((value) => value !== null && Math.abs(value - (wanted - speed)) <= 0.05))),
    JSON.stringify(results));
  });

  test("a frame target at the keyed pose leaves each joint's peak and follow-through intact", (): void => {
    const results = [];
    for (const [name, length] of [["arm", 0.4], ["linkage", 0.55]] as const) {
      const arm = placeReacher({ id: name, length, at: ORIGIN });
      const pad = away("pad");
      const target = reacherTip(length, AT);
      const bodies = name === "arm" ? [arm, pad] : [pad, arm];
      for (const timing of ["declared", "base", "same"] as const) {
        const samples = [0.35, 0.65, null].map((peak) => {
          const joint = (index: 0 | 1) => ({
            ...JOINTS[index], coordinate: { ...JOINTS[index].coordinate, body: name },
            ...(peak === null ? {} : { peak, share: 1 }),
          });
          const joints = [joint(0), joint(1)] as const;
          const group = AutoMovieMotionStrike.strike({
            id: "blow", from: STAGE_START, end: onPart(name, "tip"), target: worldAt(target), speed: null,
            windup: { type: "joints", joints },
            between: { a: { bodies: [name], only: [{ body: name, part: "far" }] }, b: { bodies: ["pad"] } },
            law: { type: "pass" }, preparation: 0.5, delivery: 0.4, finish: 0.4, ...alone,
            ...(timing === "same" ? { approach: { own: joints.map(({ coordinate, share }) => ({
              coordinate, pace: { type: "eased" as const, passes: share, ...(peak === null ? {} : { peak }) },
            })) } } : {}),
          });
          // The control leaves the goal, bases and clock in place. Only its approach is absent.
          const control = (one: IAutoMovieStagingStatement): IAutoMovieStagingStatement => {
            if (one.type === "group") return { ...one, statements: one.statements.map(control) };
            if (one.type !== "goal" || one.aim.type !== "frame") return one;
            const { approach: _approach, ...goal } = one;
            return goal;
          };
          const { played, errors } = drawActs({
            seconds: 2, bodies, statements: [timing === "base" ? control(group) : group],
          });
          const contact = played.second("blow/contact");
          return {
            peak, contact, turn: played.second("blow/turn"), stop: played.second("blow/end"),
            lift: played.value(name, "lift", 0.75), bend: played.value(name, "bend", 0.95),
            gap: distanceOf(played.frame(name, "tip", 0.9).position, target),
            errors: errors.map(({ producer, kind }) => [producer, kind]),
          };
        });
        results.push({ name, timing, samples });
      }
    }
    assert.ok(results.every(({ samples }) =>
      samples[0]!.lift < samples[1]!.lift - 0.5 && samples[2]!.bend > AT.bend + 1 &&
      samples.every(({ contact, turn, stop, gap, errors }) =>
        Math.abs(contact - 0.9) <= 0.001 && Math.abs(turn - 0.5) <= 0.001 &&
        Math.abs(stop - 1.3) <= 0.001 && gap <= 0.001 && errors.length === 0)), JSON.stringify(results));
  });

  test.each([0.4, 0.55])("each joint turns at its own second and the end meets the target, with bars of %d m", (length): void => {
    const target: IAutoMovieVector3 = reacherTip(length, AT);
    const played = playActs({
      seconds: 2, bodies: [placeReacher({ id: "arm", length, at: ORIGIN }), away("pad")],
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

  test("a thrown thing reaches its place by weight alone", (): void => {
    const target: IAutoMovieVector3 = { x: 0.2, y: 0.5, z: 2.2 };
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({ id: "ball", half: small, mass: 0.2, at: reacherTip(0.5, { turn: 0, lift: 40, bend: -80 }) }),
      ],
      statements: [AutoMovieMotionStrike.launch({
        id: "throws", from: STAGE_START, thrown: onPart("ball", "middle"), windup: { type: "joints", joints: JOINTS },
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
        AutoMovieMotionContact.rest({ id: "lies", from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "blow/contact" }, stance: UNSTATED }),
        AutoMovieMotionStrike.strike({
          id: "blow", from: STAGE_START, end: tip, target: worldAt({ ...middle, z: middle.z - small.z }), speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: ARM, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.6, delivery: 0.4, finish: 0.3, ...alone,
        }),
        AutoMovieMotionStrike.send({
          id: "flies", from: { type: "instant", id: "blow/contact" }, thing: onPart("ball", "middle"),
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
    // An uninterrupted miss (no until cutting goes at latest) leaves zero unmet statements across the whole staging.
    const cleanMiss = playActs({
      seconds: 3, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad"), placeReacher({ id: "flag", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, end: tip, target: worldAt(end), arrives: 1.5, stance: UNSTATED }),
        AutoMovieMotionStrike.outcomes({
          id: "hit", after: STAGE_START, latest: { type: "instant", id: "goes/arrival" },
          cases: [{ id: "touched", a: ARM, b: { bodies: ["pad"] }, statements: flag("up", -20) }], otherwise: flag("down", -140),
        }),
      ],
    });
    assert.deepEqual(
      cleanMiss.report.statements
        .filter(({ statement: { path } }) => path[0] === "hit" && path[1] !== "outcome")
        .map(({ statement: { path } }) => path),
      [["hit", "begin"], ["hit", "met"], ["hit", "end"]],
      "uninterrupted miss: outcomes reports only its promised moments",
    );
    assert.deepEqual(
      cleanMiss.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")),
      [],
      "uninterrupted miss: zero unmet statements across whole staging",
    );
  });

  test("strike covers hold and approach", (): void => {
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const early = playActs({
      seconds: 1.8, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: tip, target: worldAt(target),
        hold: { turnY: { type: "held", value: 0 } },
        approach: { pace: { type: "eased", peak: 0.35 } },
        speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.5, delivery: 0.5, finish: 0.3, ...alone,
      })],
    });
    const late = playActs({
      seconds: 1.8, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad")],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: tip, target: worldAt(target),
        hold: { turnY: { type: "held", value: 0 } },
        approach: { pace: { type: "eased", peak: 0.65 } },
        speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
        between: { a: ARM, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.5, delivery: 0.5, finish: 0.3, ...alone,
      })],
    });
    assertNear(distanceOf(early.frame("arm", "tip", 1).position, target), 0, "target met with hold");
    assertNear(early.value("arm", "turn", 1), 0, "hold keeps turnY at 0", 0.5);
    assert.ok(early.frame("arm", "tip", 0.75).position.z > late.frame("arm", "tip", 0.75).position.z + 0.01, "approach peak shifts mid-delivery progress");
  });

  test("swing covers finite holds, hold, approach, speed, second body, and unkept grip finding", (): void => {
    const start: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const clubStart: IAutoMovieVector3 = { x: start.x, y: start.y - 0.05, z: start.z };
    const topClear = { type: "offset" as const, from: onPart("club", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const target: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const played = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("pad"),
        placeBox({ id: "club", half: small, mass: 0.5, at: clubStart }),
      ],
      statements: [AutoMovieMotionStrike.swing({
        id: "blow", from: STAGE_START, end: onPart("club", "middle"), target: worldAt(target),
        hold: { turnY: { type: "held", value: 0 } },
        approach: { pace: { type: "eased", peak: 0.4 } },
        speed: { along: { x: 0, y: 0, z: 1 }, value: 0.8, tolerance: 0.08 },
        windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.2 } },
        between: { a: { bodies: ["club"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
        holds: { type: "instant", id: "blow/contact" },
        grips: [{ a: tip, b: topClear, hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
      })],
    });
    assertNear(distanceOf(played.frame("club", "middle", 0.9).position, target), 0, "club meets target");
    // After finite holds ends at contact (0.9 s), gravity separates the club from the tip.
    assert.ok(distanceOf(played.frame("club", "middle", 1.5).position, played.frame("arm", "tip", 1.5).position) > 0.05, "finite holds releases club after contact");

    // Second body kind: excavator swinging a held bucket weight.
    const machine = placeExcavator({ id: "machine", at: ORIGIN, start: [6, 2.5, -40] });
    const restHook = playActs({ seconds: 0.1, gravity: 0, bodies: [machine], statements: [] }).frame("machine", "hook", 0).position;
    const swung = playActs({
      seconds: 4,
      bodies: [machine, away("pad"), placeBox({ id: "wrecking", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 50, at: restHook })],
      statements: [AutoMovieMotionStrike.swing({
        id: "dig", from: STAGE_START, end: onPart("wrecking", "middle"), target: worldAt({ x: 0, y: 2.5, z: 7 }),
        speed: null, windup: { type: "place", turn: { x: 0, y: 0, z: -0.5 } },
        between: { a: { bodies: ["wrecking"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 1.5, delivery: 1.5, finish: 0.5, ...alone, holds: null,
        grips: [{ a: onPart("machine", "hook"), b: onPart("wrecking", "middle"), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } }],
      })],
    });
    assertNear(distanceOf(swung.frame("wrecking", "middle", 3).position, { x: 0, y: 2.5, z: 7 }), 0, "second body swung held thing", 0.02);

    const missed = drawActs({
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
    assert.ok(missed.errors.length > 0 || missed.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "unkept grip must report a finding");
  });

  test("a gripped end passes through the turn and the release in their own frames", (): void => {
    const grip = {
      a: tip, b: onPart("ball", "middle"),
      hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
    } as const;
    const origin = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const release = { x: 0, y: 0.75, z: 0.65 };
    const results = [];
    for (const external of [true, false]) for (const pull of [0.15, 0.075]) {
      const group = AutoMovieMotionStrike.launch({
        id: "throws", from: STAGE_START, thrown: grip.b, grips: external ? [] : [grip],
        windup: { type: "place", turn: { ...ORIGIN, z: -pull }, release: worldAt(release) },
        leaves: { type: "speed", in: { type: "world" }, velocity: {
          linear: { x: 0, y: 0.5, z: 1.5 }, angular: { ...ORIGIN, y: 90 },
        }, speedTolerance: 0.1, turnTolerance: 10 },
        preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
      });
      const holder = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
      const ball = placeBox({ id: "ball", half: small, mass: 0.2, at: origin });
      for (const approach of ["declared", "turn", "place"] as const) {
        const alter = (one: IAutoMovieStagingStatement): IAutoMovieStagingStatement => {
          if (one.type === "group") return { ...one, statements: one.statements.map(alter) };
          if (one.type !== "goal" || (one.id !== "leaves" && one.id !== "leavesWith")) return one;
          if (approach === "place" && one.id === "leavesWith") return one;
          return { ...one, approach: { ...one.approach, from: { type: "instant", id: "../turn" } } };
        };
        const { played, errors } = drawActs({
          seconds: 1.6, bodies: external ? [holder, ball] : [ball, holder],
          statements: [
            ...(external ? [AutoMovieMotionContact.hold({
              id: "externalGrip", from: STAGE_START, ...grip,
              lasts: { type: "instant", id: "throws/release" }, stance: UNSTATED,
            })] : []),
            approach === "declared" ? group : alter(group),
          ],
        });
        const place = (second: number) => played.frame("ball", "middle", second).position;
        const gaps = [0.5, 0.7, 0.9].map((second) => distanceOf(played.frame("arm", "tip", second, "left").position, place(second)));
        const missed = played.report.statements.flatMap(({ statement, answers }) =>
          answers.flatMap(({ part, outcome }) => outcome.type === "met" ? [] : [[
            statement.path.at(-1), part, outcome.type, "remains" in outcome ? outcome.remains.value : null,
          ]]));
        results.push({
          external, pull, approach, gaps, missed,
          clock: [played.second("throws/turn"), played.second("throws/release")],
          turn: distanceOf(place(0.5), { ...release, z: release.z - pull }),
          gap: distanceOf(place(0.9), release), after: place(1.1).z,
          z: [0.5, 0.7, 0.9].map((second) => place(second).z),
          speed: (place(0.901).z - place(0.9).z) / 0.001,
          errors: errors.map(({ kind, producer }) => [kind, producer]),
        });
      }
    }
    assert.ok(results.every(({ turn, gap, gaps, after, clock, speed, errors }) =>
      turn <= 0.001001 && gap <= 0.001001 && gaps.every((value) => value <= 0.001001) &&
      Math.abs(after - (release.z + 1.5 * 0.2)) <= 0.03 && Math.abs(speed - 1.5) <= 0.1 &&
      Math.abs(clock[0]! - 0.5) <= 0.001 && Math.abs(clock[1]! - 0.9) <= 0.001 && errors.length === 0),
    JSON.stringify(results));
  });

  test("launch covers speed leaves with tolerances, place windup, release, empty grips, place hold, and impossible throw finding", (): void => {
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
    assertNear(speedPlayed.frame("ball", "middle", 1.1).position.z, releasePlace.z + 1.5 * 0.2, "ball travels at release linear speed", 0.03);

    // Place leaves with explicit hold attitude and explicit release on joints windup.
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
    assertNear(distanceOf(placePlayed.frame("ball", "middle", 1.4).position, target), 0, "place arrival with hold met");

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
    assert.ok(missed.errors.length > 0 || missed.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "impossible throw must report a finding");
  });

  test("send covers place leaves with hold/arrives, turnTolerance, and impossible speed finding", (): void => {
    const middle: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    const landAt: IAutoMovieVector3 = { x: 0, y: 0.5, z: 1.5 };
    const placeSent = playActs({
      seconds: 2,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), placeBox({ id: "ball", half: small, mass: 0.2, at: middle }),
        placeBox({ id: "tee", half: { x: 0.02, y: 0.335, z: 0.02 }, mass: null, at: { ...middle, y: 0.335 } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "blow/contact" }, stance: UNSTATED }),
        AutoMovieMotionStrike.strike({
          id: "blow", from: STAGE_START, end: tip, target: worldAt({ ...middle, z: middle.z - small.z }), speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: ARM, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
        }),
        AutoMovieMotionStrike.send({
          id: "flies", from: { type: "instant", id: "blow/contact" }, thing: onPart("ball", "middle"),
          leaves: { type: "place", target: worldAt(landAt), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, arrives: 0.5 },
        }),
      ],
    });
    assertNear(placeSent.second("flies/end"), 1.4, "place send ends at arrival");
    assertNear(distanceOf(placeSent.frame("ball", "middle", 1.4).position, landAt), 0, "sent thing reached target place", 0.02);

    // Speed with angular velocity & turnTolerance after a strike off the tee.
    const spinSent = playActs({
      seconds: 2, gravity: 0,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: ORIGIN }),
        placeBox({ id: "ball", half: small, mass: 0.2, at: middle }),
        placeBox({ id: "tee", half: { x: 0.02, y: 0.335, z: 0.02 }, mass: null, at: { ...middle, y: 0.335 } }),
      ],
      statements: [
        AutoMovieMotionContact.rest({ id: "lies", from: STAGE_START, a: onPart("tee", "top"), b: onPart("ball", "bottom"), lasts: { type: "instant", id: "blow/contact" }, stance: UNSTATED }),
        AutoMovieMotionStrike.strike({
          id: "blow", from: STAGE_START, end: tip, target: worldAt({ ...middle, z: middle.z - small.z }), speed: null, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: ARM, b: { bodies: ["ball"] } }, law: { type: "solid", depth: 0 }, preparation: 0.5, delivery: 0.4, finish: 0.3, ...alone,
        }),
        AutoMovieMotionStrike.send({
          id: "spins", from: { type: "instant", id: "blow/contact" }, thing: onPart("ball", "middle"),
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: 1 }, angular: { x: 0, y: 120, z: 0 } }, speedTolerance: 0.05, turnTolerance: 5 },
        }),
      ],
    });
    assertNear(spinSent.frame("ball", "middle", 1.4).position.z, middle.z + 0.5, "linear speed met", 0.03);
    const { rotation: spinRot } = spinSent.frame("ball", "middle", 1.4);
    assertNear((2 * Math.acos(Math.min(1, Math.abs(spinRot.w))) * 180) / Math.PI, 60, "angular speed met", 5);

    // A ball held pinned to world cannot leave at 5 m/s -> reports an unmet leavesWith finding.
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
    assert.ok(missed.errors.length > 0 || missed.played.report.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met")), "impossible send speed must report a finding");
  });

  test("outcomes covers multiple cases, tie-breaking order, and after later than start", (): void => {
    const end: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.85 };
    const sharedPad = (id: string, z: number) => placeBox({ id, half: { x: 0.2, y: 0.2, z: 0.08 }, mass: null, at: { x: 0, y: 0.7, z } });

    // Two pads at the same z: first listed case wins when both touch at once.
    const tie = playActs({
      seconds: 3,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), sharedPad("padA", 0.78), sharedPad("padB", 0.78), placeReacher({ id: "flag", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, until: { type: "instant", id: "hit/met" }, end: tip, target: worldAt(end), arrives: 1.5, stance: UNSTATED }),
        AutoMovieMotionStrike.outcomes({
          id: "hit", after: STAGE_START, latest: { type: "instant", id: "goes/arrival" },
          cases: [
            { id: "first", a: ARM, b: { bodies: ["padA"] }, statements: flag("upFirst", -25) },
            { id: "second", a: ARM, b: { bodies: ["padB"] }, statements: flag("upSecond", -110) },
          ],
          otherwise: flag("down", -140),
        }),
      ],
    });
    assertNear(tie.value("flag", "bend", 3), -25, "first listed case wins simultaneous touch", 0.5);

    // Second case wins when first pad is away, and `after` later than start ignores earlier touch.
    const secondWins = playActs({
      seconds: 3,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), away("padA"), sharedPad("padB", 0.82), placeReacher({ id: "flag", length: 0.3, at: { x: 3, y: 0, z: 0 } })],
      statements: [
        AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, until: { type: "instant", id: "hit/met" }, end: tip, target: worldAt(end), arrives: 1.5, stance: UNSTATED }),
        AutoMovieMotionStrike.outcomes({
          id: "hit", after: { ...STAGE_START, offset: 0.5 }, latest: { type: "instant", id: "goes/arrival" },
          cases: [
            { id: "first", a: ARM, b: { bodies: ["padA"] }, statements: flag("upFirst", -25) },
            { id: "second", a: ARM, b: { bodies: ["padB"] }, statements: flag("upSecond", -110) },
          ],
          otherwise: flag("down", -140),
        }),
      ],
    });
    assert.ok(secondWins.second("hit/met") >= 0.5, "hit/met cannot precede after");
    assertNear(secondWins.value("flag", "bend", 3), -110, "second case wins when first does not touch", 0.5);
    for (const [label, run] of [["tie", tie], ["secondWins", secondWins]] as const) {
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
        assert.ok(entry.answers.every(({ outcome }) => outcome.type === "untested"), `${label}: interrupted approach is untested, not missed`);
      }
    }
  });
});
