import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieDeclaration, IAutoMovieHumanInput, IAutoMovieModelDeclaration, IAutoMovieRigLink, IAutoMovieStagedMotion, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingMeetingLaw, IAutoMovieStagingNumber, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsClearanceMeasuring, AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsTouchFinding } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test, vi } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { during } from "../../internal/statement/during";
import { HORSE_INPUTS } from "../../internal/test/staging/HORSE_INPUTS";
import type { IPlacedModel } from "../../internal/test/staging/IPlacedModel";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_GRAVITY } from "../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { STAGED_PEOPLE } from "../../internal/test/staging/STAGED_PEOPLE";
import { assertInRange } from "../../internal/test/staging/assertInRange";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { excavatorPose } from "../../internal/test/staging/excavatorPose";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeExcavator } from "../../internal/test/staging/placeExcavator";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { reacherTip } from "../../internal/test/staging/reacherTip";
import { turnedBy } from "../../internal/statement/turnedBy";
import { worldAt } from "../../internal/test/staging/worldAt";
import type { IAutoMovieMotionWindupJoints } from "../act/IAutoMovieMotionWindupJoints";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionStrike } from "./AutoMovieMotionStrike";

interface IActProps {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly declarations?: readonly IAutoMovieDeclaration[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly seconds?: number;
  readonly gravity?: number;
  readonly report?: NonNullable<IAutoMovieStaging["report"]>;
}

let suiteCompiler: AutoMovieCompiler;
let averagePerson: IPlacedModel;
let averageFront: IAutoMovieVector3;
let averageRear: IAutoMovieVector3;

function isPlain(data: unknown): boolean {
  if (Array.isArray(data)) return data.every(isPlain);
  if (typeof data === "number") return Number.isFinite(data);
  if (typeof data !== "object" || data === null) return data === null || typeof data === "string" || typeof data === "boolean";
  return Object.getPrototypeOf(data) === Object.prototype && Object.values(data).every(isPlain);
}

function compileActs({ bodies, declarations = [], statements, seconds, gravity = STAGE_GRAVITY, report = [] }: IActProps) {
  assert.ok(isPlain(statements), "a builder returned something that is no plain data");
  const staging: IAutoMovieStaging = {
    type: "staging", id: "acts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    gravity: { x: 0, y: -gravity, z: 0 }, clearance: null, ...(seconds === undefined ? {} : { end: { type: "instant", id: "close" } }), report, bodies,
    statements: [
      { type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } },
      ...(seconds === undefined ? [] : [{ type: "instant" as const, id: "close", at: { type: "second" as const, second: seconds } }]),
      ...statements,
    ],
  };
  const declared = suiteCompiler.staging.replace(declarations);
  if (!declared.success) assert.fail(JSON.stringify(declared));
  return suiteCompiler.staging.compile({ staging });
}

function drawActs(props: IActProps) {
  const compiled = compileActs(props);
  if (compiled.value === null) assert.fail(JSON.stringify(compiled));
  const { motion, report }: { readonly motion: IAutoMovieStagedMotion; readonly report: IPlayedActs["report"] } = compiled.value;
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  const frame: IPlayedActs["frame"] = (id, part, second, side = "right") => {
    const index: number = motion.bodies.findIndex((body) => body.id === id);
    const rig = motion.bodies[index]?.rig;
    assert.ok(rig !== undefined, `no body ${id}`);
    const sample = player.value.read({ second, side }).bodies[index];
    assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
    const on = rig.rig.sites?.find((site) => site.id === part)?.on;
    const link: number = part === null ? 0 : rig.links.findIndex((one) => one.id === (on?.id ?? part));
    assert.ok(link >= 0 && on?.type !== "loose", `${id} has no ${part}`);
    const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = sample.frames.subarray(7 * link, 7 * link + 7);
    const pose = { position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } };
    return on === undefined ? pose : AutoMovieGeometryRigidTransform.prepareCompose(pose)(on.frame);
  };
  const played: IPlayedActs = {
    motion, report, frame,
    second: (name) => {
      const found = motion.instants.find(({ statement }) => statement.path.join("/") === name)?.second;
      assert.ok(typeof found === "number", `${name} has no second`);
      return found;
    },
    value: (id, joint, second, axis) => {
      const index: number = motion.bodies.findIndex((body) => body.id === id);
      const all = motion.bodies[index]?.rig.coordinates ?? [];
      const named = all.filter((coordinate) => coordinate.of === joint && (axis === undefined || coordinate.axis === axis));
      assert.equal(named.length, 1, `${id} has ${named.length} coordinates ${joint} ${axis ?? ""}`);
      const place: number = all.indexOf(named[0]!);
      const sample = player.value.read({ second }).bodies[index];
      assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
      return sample.values[place] ?? assert.fail(joint);
    },
  };
  return { played, errors: compiled.success ? [] : compiled.errors };
}

function playActs(props: IActProps): IPlayedActs {
  const { played, errors } = drawActs(props);
  assert.deepEqual(errors, []);
  return played;
}

function placePersonInSuite(person: keyof typeof STAGED_PEOPLE): IPlacedModel {
  const declaration: IAutoMovieHumanInput = { type: "human", id: "person", ...AutoMovieHumanParameters.fromRecord(STAGED_PEOPLE[person]) };
  const rig = suiteCompiler.model.product(declaration, { type: "rig" });
  if (!rig.success) assert.fail(JSON.stringify(rig));
  const heel = rig.value.ends?.find((end) => end.id === "leftHeel");
  assert.ok(heel !== undefined, `${person} has no heel`);
  const height: number = -heel.rest.position.y;
  return {
    declaration, height,
    body: { id: "person", rig: { type: "reference", target: "human", id: "person" }, start: { in: { type: "world" }, place: { position: { x: 0, y: height, z: 0 }, rotation: turnedBy("y", 0) }, values: [] } },
  };
}

function placeHorseInSuite(horse: "horse" | "cob"): IPlacedModel {
  const declaration: IAutoMovieModelDeclaration = AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS[horse], id: "horse" }, 3);
  const entity = suiteCompiler.model.product(declaration, { type: "entity" });
  if (!entity.success) assert.fail(JSON.stringify(entity));
  const root = entity.value?.root.frame ?? { position: ORIGIN, rotation: turnedBy("y", 0) };
  return {
    declaration, height: root.position.y,
    body: { id: "horse", rig: { type: "reference", target: "model", id: "horse" }, start: { in: { type: "world" }, place: root } },
  };
}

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
  readonly joints?: IAutoMovieMotionWindupJoints["joints"];
  readonly place?: IAutoMovieVector3;
} & Partial<Pick<AutoMovieMotionStrike.IStrike, "speed" | "until" | "free">>): Parameters<typeof playActs>[0] {
  const { struck, law, beside = [], joints = JOINTS, place = PLACE, speed = null, free = [], until } = props;
  return {
    seconds: 2.5, gravity: 0, bodies: [placeReacher({ id: "arm", length: LENGTH, at: ORIGIN }), struck],
    statements: [
      AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: onPart("arm", "tip"), target: worldAt(place), speed, windup: { type: "joints", joints },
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
  type: "goal", id, when: { type: "moment", at: { type: "instant", id: "blow/contact", offset: second } },
  aim: {
    type: "frame", in: { type: "world" }, frame: onPart("pad"),
    hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } }, ...aim,
  },
});

describe("One blow on bodies of every kind", (): void => {
  beforeAll((): void => {
    suiteCompiler = new AutoMovieCompiler();
    averagePerson = placePersonInSuite("m-average");
    const rest: IPlayedActs = playActs({ seconds: 0.1, gravity: 0, bodies: [averagePerson.body], declarations: [averagePerson.declaration], statements: [] });
    averageFront = rest.frame("person", "leftSole", 0).position;
    averageRear = rest.frame("person", "rightSole", 0).position;
  });

  afterAll((): void => {
    suiteCompiler.close();
  });

  test("closing speed at the wall is read on the approaching side of the actual pair", (): void => {
    const arm = placeReacher({ id: "arm", length: LENGTH, at: ORIGIN, values: { lift: 45, bend: -130 } });
    const observe = (lead: number, reverse: boolean) => {
      const face: number = PLACE.z - lead;
      const guard = placeBox({ id: "pad", half: { x: 0.3, y: 0.5, z: 0.02 }, mass: null, at: { ...PLACE, z: face + 0.02 } });
      const input = blow({ struck: guard, law: { type: "solid", rebound: 0 } });
      const probes: number[][] = [];
      const locate = AutoMovieKinematicsTouchFinding.find;
      const find = vi.spyOn(AutoMovieKinematicsTouchFinding, "find").mockImplementation((timed, props) => {
        const { passes } = timed;
        return locate({ ...timed, passes: {
          ...passes,
          placeFrames: (query) => {
            const result = passes.placeFrames(query);
            const index = query.frames.findIndex((item) =>
              item.type === "fixed" && item.body === Number(reverse) && item.link === 3);
            if (result.success && index >= 0 && query.frames.length === 2) {
              const { at, velocity } = result.value[index]!;
              assert.ok(velocity);
              const cap = AutoMovieGeometryRigidTransform.prepareCompose(at)({
                position: { x: 0, y: 0, z: LENGTH - 0.02 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
              }).position;
              const { angular, linear } = velocity;
              // The nearest point of the cap is along Z. Its Z speed follows from the centre.
              const rate = linear.z + AutoMovieGeometryMath.radians(1) * (
                angular.x * (cap.y - at.position.y) - angular.y * (cap.x - at.position.x));
              probes.push([face - cap.z - 0.02, rate, linear.z, angular.x, cap.y - PLACE.y]);
            }
            return result;
          },
        } }, props);
      });
      try {
        const { played, errors } = drawActs({ ...input, bodies: reverse ? [guard, arm] : [arm, guard] });
        const rounds = find.mock.calls.map(([timed, props], i) => ({
          active: timed.requests.length, closes: [...props.ends()], missed: props.measured
            .filter(({ clearance }) => clearance.answer === "below").map(({ clearance }) => clearance.least),
          fresh: find.mock.results[i]?.type === "return"
            ? find.mock.results[i].value.fresh.map(({ touch, remains }) => [touch.second, remains.value]) : [],
        }));
        return { lead, reverse, probes, rounds, errors: errors.map(({ kind }) => kind),
          hits: played.motion.events.filter(({ kind }) => kind === "impact").map(({ second, speed }) => [second, speed]) };
      } finally {
        find.mockRestore();
      }
    };
    const cases = [0.1, 0.13].flatMap((lead) => [observe(lead, false), observe(lead, true)]);
    const report = JSON.stringify(cases);
    for (const { probes, rounds, hits } of cases) {
      assert.ok(probes.some(([, rate]) => rate! > 0), report);
      assert.ok(rounds.some(({ fresh }) => fresh.length > 0), report);
      assert.ok(hits.length > 0, report);
    }
  });

  test("two impacts need a separation, and rebound belongs to the contact point", (): void => {
    const observe = (rebound: number, friction?: number) => {
      const { played, errors } = drawActs(blow({
        struck: ball(), law: { type: "solid", rebound, ...(friction !== undefined && { friction }) },
      }));
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: played.motion }).value;
      const events = played.motion.events.filter(({ kind }) => kind === "impact");
      const axisGap = (t: number): number => {
        const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(played.frame("pad", null, t));
        const point = AutoMovieGeometryRigidTransform.preparePoint(played.frame("arm", "far", t));
        const a = local(point({ x: 0, y: 0, z: 0.02 }));
        const b = local(point({ x: 0, y: 0, z: LENGTH - 0.02 }));
        // A positive projection separates the entire capsule and the rotating box.
        return Math.max(...(["x", "y", "z"] as const).flatMap((axis) =>
          [Math.min(a[axis], b[axis]), -Math.max(a[axis], b[axis])])) - HALF - 0.02;
      };
      const contacts = events.map(({ second, normal, point, bodies, speed, impulse }, index) => {
        assert.ok(point && normal);
        const at = (side: "left" | "right") => {
          const sample = reader.read({ second, side, rates: true });
          const projected = (body: number): number => {
            const state = sample.bodies[body];
            assert.ok(state?.type === "present" && state.velocities);
            const link = body === 0 ? 3 : 0;
            const [x = 0, y = 0, z = 0] = state.frames.subarray(7 * link);
            const [vx = 0, vy = 0, vz = 0, a = 0, b = 0, c = 0] = state.velocities.subarray(6 * link);
            const unit = AutoMovieGeometryMath.radians(1);
            return normal.x * (vx + unit * (b * (point.z - z) - c * (point.y - y))) +
              normal.y * (vy + unit * (c * (point.x - x) - a * (point.z - z))) +
              normal.z * (vz + unit * (a * (point.y - y) - b * (point.x - x)));
          };
          return projected(bodies[0]!) - projected(bodies[1]!);
        };
        const previous = events[index - 1];
        const separation = previous === undefined ? null : Math.max(...Array.from({ length: 63 }, (_, i) =>
          axisGap(previous.second + (second - previous.second) * (i + 1) / 64)));
        return { second, speed, before: at("left"), after: at("right"), separation,
          impulse: impulse?.z, offset: point.y - played.frame("pad", null, second).position.y };
      });
      return { rebound, friction, contacts, leaving: leaving(played, 0.905), errors: errors.map(({ kind }) => kind) };
    };
    const cases = [undefined, 0].flatMap((friction) => [0, 0.3, 1].map((e) => observe(e, friction)));
    const report = JSON.stringify(cases);
    for (const { rebound, contacts, errors } of cases) {
      assert.deepEqual(errors, [], report);
      assert.ok(contacts.length > 0, report);
      for (const { separation, before, after } of contacts) {
        assert.ok(separation === null || separation > 0, report);
        assert.ok(before > 0 && Math.abs(after + rebound * before) <= 0.001, report);
      }
    }
  });

  test("laying a new sticking relation leaves its incoming joint curves and the first contact intact", (): void => {
    const times = [0.2, 0.5, 0.7, 0.85];
    const observe = (law: IAutoMovieStagingMeetingLaw) => {
      const find = vi.spyOn(AutoMovieKinematicsTouchFinding, "find");
      try {
        const { played, errors } = drawActs(blow({ struck: ball(), law }));
        const rounds = find.mock.calls.map(([timed, props], i) => {
          const joint = timed.staging.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === "bend");
          assert.ok(joint >= 0);
          const motion = times.map((second) => {
            const piece = props.pieces.find((p) => p.body === 0 && p.interval.start <= second && second < p.interval.end);
            assert.ok(piece);
            const curve = piece.coordinates[joint];
            if (!curve) return [piece.still[joint], 0, null, null];
            const value = new Float64Array(1), rate = new Float64Array(1);
            AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", value, rate);
            const next = curve.times.findIndex((t) => t > second);
            return [value[0], rate[0], curve.times[next - 1], curve.times[next]];
          });
          return {
            motion, existing: props.touches.map(({ second }) => second),
            found: find.mock.results[i]?.type === "return"
              ? find.mock.results[i].value.fresh.map(({ touch }) => touch.second) : [],
          };
        });
        return {
          rounds, errors: errors.map(({ kind }) => kind),
          bend: times.map((t) => played.value("arm", "bend", t)),
          events: played.motion.events.filter(({ kind }) => kind === "impact").map(({ second }) => second),
        };
      } finally {
        find.mockRestore();
      }
    };
    const free = observe({ type: "pass" }), fixed = observe({ type: "stick" });
    const report = JSON.stringify({ free, fixed });
    assert.deepEqual(fixed.errors, [], report);
    assert.deepEqual(fixed.bend, free.bend, report);
    assert.deepEqual(fixed.events, fixed.rounds[0]!.found, report);
  });

  test("an independent goal well after contact cannot turn into a strike from empty space", (): void => {
    const law = { type: "solid", rebound: 0.5 } as const;
    const wish = { ...PLACE, z: PLACE.z + HALF + 0.8 };
    const there = wished("there", 1, { in: worldAt(wish), hold: {
      turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
    } });
    const late: IAutoMovieStagingStatement = {
      type: "meeting", id: "after", a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] },
      b: { bodies: ["pad"] }, law: { type: "pass" },
      during: during({ type: "instant", id: "blow/contact", offset: 0.95 }, null),
    };
    const answers = [[there], [there, late]].map((beside) => {
      const { played, errors } = drawActs(blow({ struck: ball(), law, beside }));
      const contact = played.second("blow/contact");
      const goal = contact + 1;
      return {
        contact, goal, z: played.frame("pad", null, goal).position.z,
        separation: distanceOf(played.frame("arm", "tip", goal).position, played.frame("pad", null, goal).position),
        events: played.motion.events.filter(({ kind }) => kind === "impact").map(({ second, speed }) => [second, speed]),
        issues: errors.map(({ kind, reason }) => [kind, reason]),
      };
    });
    const report = JSON.stringify(answers);
    for (const { z, goal, events, issues } of answers) {
      assert.ok(events.every(([at]) => at !== goal), report);
      assert.deepEqual(issues, [], report);
      assert.ok(Math.abs(z - wish.z) <= MET, report);
    }
  });

  test("the forward and reversed fixed pair both announce the crossing of the face", (): void => {
    const face = PLACE.z - 0.1;
    const guard = placeBox({ id: "pad", half: { x: 0.3, y: 0.5, z: 0.02 }, mass: null, at: { ...PLACE, z: face + 0.02 } });
    const arm = placeReacher({ id: "arm", length: LENGTH, at: ORIGIN, values: { lift: 45, bend: -130 } });
    const input = blow({ struck: guard, law: { type: "solid", rebound: 0 } });
    const changes = [false, true].map((reverse) => {
      const sampled: number[][] = [];
      const placed: number[][] = [];
      const locate = AutoMovieKinematicsTouchFinding.find;
      const find = vi.spyOn(AutoMovieKinematicsTouchFinding, "find").mockImplementation((timed, props) => {
        const { passes } = timed;
        return locate({ ...timed, passes: {
          ...passes,
          sweepTree: (query) => {
            const outcome = passes.sweepTree(query);
            const link = query.rig.links.findIndex(({ id }) => id === "far");
            if (outcome.success && link >= 0 && query.want.links?.includes(link)) {
              const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] =
                outcome.value.frames.subarray(7 * link, 7 * link + 7);
              const radius = 0.02;
              const head = AutoMovieGeometryRigidTransform.prepareCompose({
                position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw },
              })({ position: { x: 0, y: 0, z: LENGTH - radius }, rotation: { x: 0, y: 0, z: 0, w: 1 } }).position;
              const row = [head.x, head.y - PLACE.y, face - (head.z + radius)];
              if (query.want.velocities) placed.push(row);
              else sampled.push(row);
            }
            return outcome;
          },
        } }, props);
      });
      try {
        const { played, errors } = drawActs({ ...input, bodies: reverse ? [guard, arm] : [arm, guard] });
        const gap = (t: number) => {
          const tip = played.frame("arm", "tip", t).position;
          const elbow = played.frame("arm", "far", t).position;
          return face - (tip.z + 0.02 * (1 - (tip.z - elbow.z) / LENGTH));
        };
        const passes = find.mock.calls.map(([timed, props], index) => ({
          begin: props.begin, requests: timed.requests.length, body: timed.staging.bodies.map(({ id }) => id),
          below: props.measured.flatMap(({ clearance: c }) => c.answer !== "below" ? [] : [{
            a: c.a, b: c.b, statement: c.statement, start: c.interval.start, worst: c.worst,
          }]),
          fresh: find.mock.results[index]?.type === "return"
            ? find.mock.results[index].value.fresh.map(({ touch, remains }) => [touch.second, remains.value]) : [],
        }));
        const times = [0.7, 0.8, 0.85, 0.9, 0.95];
        return {
          reverse, passes, sampled, placed, errors: errors.map(({ kind }) => kind),
          events: played.motion.events.filter(({ kind }) => kind === "impact").map(({ second }) => second),
          travel: times.map((t) => [t, gap(t - 0.001), gap(t), gap(t + 0.001)]),
        };
      } finally {
        find.mockRestore();
      }
    });
    assert.ok(changes.every(({ passes, events }) =>
      passes.some(({ fresh }) => fresh.length > 0) && events.length > 0), JSON.stringify(changes));
  });

  test("the declared start distinguishes an initial overlap from a later crossing", (): void => {
    const face = PLACE.z - 0.1;
    const centre = { ...PLACE, z: face + 0.02 };
    const half = { x: 0.3, y: 0.5, z: 0.02 };
    const guard = placeBox({ id: "pad", half, mass: null, at: centre });
    const law = { type: "solid", rebound: 0 } as const;
    const observations = [undefined, { lift: 45, bend: -130 }].map((values) => {
      const arm = placeReacher({ id: "arm", length: LENGTH, at: ORIGIN, ...(values && { values }) });
      const find = vi.spyOn(AutoMovieKinematicsTouchFinding, "find");
      try {
        const { played, errors } = drawActs({ ...blow({ struck: guard, law }), bodies: [arm, guard] });
        const { frame } = played;
        const elbow = frame("arm", "far", 0).position;
        const tip = frame("arm", "tip", 0).position;
        // Test the centre line inside the cylindrical part, excluding both hemispheres.
        const share = (centre.z - elbow.z) / (tip.z - elbow.z);
        const y = elbow.y + share * (tip.y - elbow.y);
        const x = elbow.x + share * (tip.x - elbow.x);
        const overlap = 0.02 < share * LENGTH && share * LENGTH < LENGTH - 0.02 &&
          Math.abs(x - centre.x) < half.x && Math.abs(y - centre.y) < half.y;
        const z = Array.from({ length: 251 }, (_, i) => frame("arm", "tip", i / 100).position.z);
        return {
          overlap, face, tip, elbow, share, x, y, errors: errors.map(({ kind, value }) => [kind, value]),
          peak: Math.max(...z), afterTurn: Math.max(...z.slice(50)), turn: z[50], end: z[250],
          impacts: played.motion.events.filter(({ kind }) => kind === "impact").map(({ second }) => second),
          passes: find.mock.calls.map(([, { measured }], i) => ({
            below: measured.flatMap(({ clearance: c }) => c.answer === "below"
              ? [[c.interval.start, c.interval.end, c.worst, c.least]] : []),
            fresh: find.mock.results[i]?.type === "return"
              ? find.mock.results[i].value.fresh.map(({ touch, remains }) => [touch.second, remains.value])
              : null,
          })),
        };
      } finally {
        find.mockRestore();
      }
    });
    const report = JSON.stringify(observations);
    assert.deepEqual(observations.map(({ overlap }) => overlap), [true, false], report);
    assert.ok(observations[0]!.tip.z > face && observations[1]!.tip.z < face, report);
    assert.ok(observations.every(({ turn }) => turn! < face), report);
    assert.ok(observations.every(({ afterTurn }) => Math.abs(afterTurn - face) <= 0.002), report);
  });

  test("a requested departure and conflicting speeds can each be judged through the end", (): void => {
    const law = { type: "solid", rebound: 0.5 } as const;
    const quick = wished("quick", 0, { velocity: { linear: { x: 0, y: 0, z: 1 } }, speedTolerance: 0.05 });
    const aim = { ...PLACE, z: PLACE.z + HALF + 0.8 };
    const there = wished("there", 1, { in: worldAt(aim), hold: {
      turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
    } });
    const speed = { along: { x: 0, y: 0, z: 1 }, value: 6, tolerance: 0.05 };
    const answers = [
      { beside: [quick] }, { beside: [there] }, { beside: [quick], speed },
    ].map((input) => {
      const { played, errors } = drawActs(blow({ struck: ball(), law, ...input }));
      const { frame } = played;
      const at = played.second("blow/contact");
      const conflict = errors.find(({ kind }) => kind === "conflict");
      return {
        at, speed: leaving(played, at + 0.01), miss: distanceOf(frame("pad", null, at + 1).position, aim),
        before: [0, 0.2, 0.5, 0.85].map((t) => frame("pad", null, t).position.z),
        errors: errors.map(({ kind, value, reason }) => [kind, value, reason]),
        names: ["quick", "speed"].map((id) => conflict !== undefined && JSON.stringify(conflict).includes(id)),
      };
    });
    const report = JSON.stringify(answers);
    assert.ok(answers[0]!.errors.length === 0 && Math.abs(answers[0]!.speed - 1) <= 0.06, report);
    assert.ok(answers[1]!.errors.length === 0 && answers[1]!.miss <= MET, report);
    assert.deepEqual(answers[2]!.names, [true, true], report);
  });

  test("the first encounter decides the response and leaves every earlier pose unchanged", (): void => {
    const pass = playActs(blow({ struck: ball(), law: { type: "pass" } }));
    const face = PLACE.z - 0.1;
    const guard = placeBox({ id: "pad", half: { x: 0.3, y: 0.5, z: 0.02 }, mass: null, at: { ...PLACE, z: face + 0.02 } });
    const quick = wished("quick", 0, { velocity: { linear: { x: 0, y: 0, z: 1 } }, speedTolerance: 0.05 });
    const aim = { ...PLACE, z: PLACE.z + HALF + 0.8 };
    const there = wished("there", 1, { in: worldAt(aim), hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } });
    const cases: readonly (readonly [string, Parameters<typeof blow>[0]])[] = [
      ["dead", { struck: ball(), law: { type: "solid", rebound: 0 } }],
      ["soft", { struck: ball(), law: { type: "solid", rebound: 0.3 } }],
      ["lively", { struck: ball(), law: { type: "solid", rebound: 1 } }],
      ["stick", { struck: ball(), law: { type: "stick" } }],
      ["speed", { struck: ball(), law: { type: "solid", rebound: 0.5 }, beside: [quick] }],
      ["place", { struck: ball(), law: { type: "solid", rebound: 0.5 }, beside: [there] }],
      ["guard", { struck: guard, law: { type: "solid", rebound: 0 } }],
    ];
    const results = cases.map(([name, input]) => {
      const find = vi.spyOn(AutoMovieKinematicsTouchFinding, "find");
      const measure = vi.spyOn(AutoMovieKinematicsClearanceMeasuring, "measure");
      try {
        const { played, errors } = drawActs(blow(input));
        const { motion, frame } = played;
        const earlier = input.struck === guard ? [0.2, 0.5, 0.65] : [0.2, 0.5, 0.7, 0.85];
        const moved = earlier.flatMap((t) => {
          const shift = distanceOf(frame("arm", "tip", t).position, pass.frame("arm", "tip", t).position);
          const drift = input.struck === guard ? 0 : distanceOf(frame("pad", null, t).position, pass.frame("pad", null, t).position);
          return shift === 0 && drift === 0 ? [] : [[t, shift, drift]];
        });
        const impacts = motion.events.filter(({ kind }) => kind === "impact");
        const until = impacts[0]?.second ?? 0.9;
        const pad = motion.bodies[1]!;
        const first = motion.curves[pad.placements[0]!.place]!;
        const fastest = Math.max(...Array.from({ length: 251 }, (_, i) => frame("arm", "tip", i / 100).position.z));
        const gap = (second: number): number => distanceOf(frame("arm", "tip", second).position, frame("pad", null, second).position);
        const speed = leaving(played, 0.905);
        const met = name === "guard" ? Math.abs(fastest - face) <= 0.002
          : name === "place" ? distanceOf(frame("pad", null, 1.9).position, aim) <= MET
          : name === "speed" ? Math.abs(leaving(played, 0.91) - 1) <= 0.06
          : name === "stick" ? [1.2, 2, 2.5].every((t) => Math.abs(gap(t) - gap(1)) <= MET)
          : speed > 0;
        return {
          name, speed, met, moved, errors: errors.map(({ kind, value }) => [kind, value]),
          impacts: impacts.map(({ second, normal, point, impulse, speed }) => [second, normal?.z, point?.z, impulse?.z, speed]),
          measured: measure.mock.calls.length,
          meetings: find.mock.calls.map(([, { measured, touches }]) => [
            touches.map(({ second }) => second),
            measured.filter(({ clearance }) => clearance.answer === "below").map(({ clearance }) => [clearance.least, clearance.worst]),
          ]),
          before: Array.from(first.coefficients.subarray(4, 12)), until, fastest,
          around: [until - 0.001, until, until + 0.001, 0.9].map((t) => frame("arm", "tip", t).position.z),
        };
      } finally {
        measure.mockRestore();
        find.mockRestore();
      }
    });
    const slow = results[0]!.speed;
    const ratios = [results[1]!.speed / slow, results[2]!.speed / slow];
    const failures = results.filter(({ moved, errors, met, impacts }) =>
      moved.length > 0 || errors.length > 0 || !met || impacts.length !== 1);
    assert.ok(failures.length === 0 && Math.abs(ratios[0]! - 1.3) <= 0.05 && Math.abs(ratios[1]! - 2) <= 0.05,
      JSON.stringify({ results, ratios }));
  });

  test("the teeth of an excavator turn and arrive as the closed form says", (): void => {
    const [radius, height, pitch] = [8, 1, -60];
    const target = {
      type: "offset" as const, from: { type: "world" as const },
      by: { position: { x: 0, y: height, z: radius }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const played = playActs({
      seconds: 6, bodies: [placeExcavator({ id: "machine", at: ORIGIN, start: [7, 1.5, pitch] }), pad],
      statements: [AutoMovieMotionStrike.strike({
        id: "digs", from: STAGE_START, end: onPart("machine", "teeth"), target, speed: { along: { x: 0, y: 0, z: 1 }, value: 0.5, tolerance: 0.05 },
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.5 } }, between: { a: { bodies: ["machine"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 2, delivery: 2, finish: 1, ...alone,
        // The pitch of the bucket is the author's, at the turn and at the contact.
        free: ["turn", "contact"].map((id) => ({
          type: "goal" as const, id: `pitch-${id}`, when: { type: "moment" as const, at: { type: "instant" as const, id: `digs/${id}` } },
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
    const placed: IPlacedModel = averagePerson;
    const h: number = placed.height;
    const [front, rear] = [averageFront, averageRear];
    const foothold: IAutoMovieVector3 = { ...front, y: 0, z: front.z + ahead };
    const target: IAutoMovieVector3 = { x: -0.15 * h, y: 1.3 * h, z: 0.6 * h };
    const played = playActs({
      seconds: 1.6, bodies: [ground, placed.body, pad], declarations: [placed.declaration],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: onPart("person", "rightPalm"), target: worldAt(target), speed: null,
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

  test("a person keeps its movement at the speed that this gives, and one that asks for more is told", (): void => {
    const placed: IPlacedModel = averagePerson;
    const ways = [
      { of: "rightUpperArm", axis: "x", begins: 0.3, turn: -20, at: 65, share: 0.7 },
      { of: "rightLowerArm", axis: "flexion", begins: 0.2, turn: 110, at: 40, share: 0.7 },
    ] as const;
    const [first, second] = ([["leftSole", averageFront], ["rightSole", averageRear]] as const).map(([end, position]) =>
      ({ type: "on" as const, end: onPart("person", end), on: worldAt({ ...position, y: 0 }), since: STAGE_START, until: null }));
    assert.ok(first !== undefined && second !== undefined);
    const scene = { seconds: 1.6, bodies: [ground, placed.body, pad], declarations: [placed.declaration] };
    // The movement of the joints by itself: where it brings the palm, and how fast.
    const base = playActs({
      ...scene,
      statements: [
        AutoMovieMotionContact.bear({
          id: "stands", from: STAGE_START, lasts: null, balanced: [], pose: UNSTATED,
          ends: [{ a: first.on, b: first.end }, { a: second.on, b: second.end }],
        }),
        ...ways.map(({ of, axis, begins, turn, at, share }): IAutoMovieStagingStatement => ({
          type: "base", id: of, body: "person", during: during(STAGE_START, { ...STAGE_START, offset: 1.4 }),
          keys: [{ at: { ...STAGE_START, offset: 1 - begins }, values: [{ of, axis, value: turn }] }, { at: { ...STAGE_START, offset: 1 }, values: [{ of, axis, value: at }] }],
          pace: { type: "eased", passes: share }, ramp: { ...STAGE_START, offset: 1 - begins },
        })),
      ],
    });
    const palm = (played: IPlayedActs, second: number): IAutoMovieVector3 => played.frame("person", "rightPalm", second).position;
    const target: IAutoMovieVector3 = palm(base, 1);
    const velocity = (played: IPlayedActs): IAutoMovieVector3 => {
      const [from, to] = [palm(played, 0.9995), palm(played, 1.0005)];
      return { x: (to.x - from.x) / 0.001, y: (to.y - from.y) / 0.001, z: (to.z - from.z) / 0.001 };
    };
    const own: IAutoMovieVector3 = velocity(base);
    const natural: number = Math.hypot(own.x, own.y, own.z);
    const along: IAutoMovieVector3 = { x: own.x / natural, y: own.y / natural, z: own.z / natural };
    const speedOf = (played: IPlayedActs): number => {
      const { x, y, z } = velocity(played);
      return x * along.x + y * along.y + z * along.z;
    };
    const punch = (value: number): IPlayedActs => playActs({
      ...scene, report: ["corrections"],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: onPart("person", "rightPalm"), target: worldAt(target), speed: { along, value, tolerance: 0.3 },
        windup: { type: "joints", joints: ways.map(({ of, axis, ...way }) => ({ coordinate: { body: "person", of, axis }, ...way })) as unknown as IAutoMovieMotionWindupJoints["joints"] },
        between: { a: { bodies: ["person"] }, b: { bodies: ["pad"] } }, law: { type: "pass" }, preparation: 0.6, delivery: 0.4, finish: 0.4, ...alone, bearings: [first, second],
      })],
    });

    const even: IPlayedActs = punch(natural);
    assertNear(distanceOf(palm(even, 1), target), 0, "target at its own speed", MET);
    assertNear(speedOf(even), natural, "its own speed", 0.31);
    // Nothing speaks against the movement, so nothing corrects it.
    for (const { of, axis } of even.motion.bodies.find(({ id }) => id === "person")?.rig.coordinates ?? []) {
      assertNear(even.value("person", of, 1, axis), base.value("person", of, 1, axis), `${of} ${axis}`, 3);
    }

    // Peak speed of the fist of boxers.
    const wanted: number = 6.18;
    const quick: IPlayedActs = punch(wanted);
    assertNear(distanceOf(palm(quick, 1), target), 0, "target at 6.18 m/s", MET);
    const missing: number = wanted - speedOf(quick);
    if (Math.abs(missing) > 0.31) {
      const answers = quick.report.statements.find(({ statement }) => statement.path.at(-1) === "speed")?.answers ?? [];
      const told = answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible")?.outcome;
      assert.ok(told?.type === "nearest" || told?.type === "impossible", JSON.stringify(answers));
      assertNear(Math.abs(told.remains.value), missing, "metres per second that are told", 0.05);
    }
    if (Math.abs(speedOf(quick) - natural) > 0.31) {
      assert.ok(quick.report.corrections?.some(({ body, coordinate }) => body === "person" && coordinate !== null), "how far the joints left their movement is not told");
    }
  });

  test("a point is as fast as its time and its way let it be, and the rest is told", (): void => {
    const level = { x: 0, y: 0, z: 0, w: 1 };
    const link = (id: string): IAutoMovieRigLink => ({ id, mass: null, solids: [{ kind: "box", id: `${id}Hull`, material: "steel", halfExtents: { x: 0.02, y: 0.02, z: 0.02 }, transform: { position: ORIGIN, rotation: level } }] });
    const [start, target] = [0.9, 1];
    const slider: IAutoMovieStagingBody = {
      id: "slider", fixed: true,
      start: { in: { type: "world" }, place: { position: { x: 0, y: 1, z: 0 }, rotation: level }, values: [{ of: "way", value: start }] },
      rig: {
        type: "rig", id: "slider", materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [link("rail"), link("head")],
        joints: [{ id: "way", parent: "rail", child: "head", frame: { position: ORIGIN, rotation: level }, motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0.1, most: 3 }, rest: 1 }] } }],
        sites: [{ id: "tip", material: "steel", surface: { type: "point" }, on: { type: "link", id: "head", frame: { position: ORIGIN, rotation: level } } }],
      },
    };
    const played = playActs({
      seconds: 1.5, gravity: 0, bodies: [slider, pad],
      statements: [AutoMovieMotionStrike.strike({
        id: "blow", from: STAGE_START, end: onPart("slider", "tip"), target: worldAt({ x: 0, y: 1, z: target }), speed: { along: { x: 0, y: 0, z: 1 }, value: 6.18, tolerance: 0.05 },
        windup: { type: "place", turn: { x: 0, y: 0, z: -0.3 } }, between: { a: { bodies: ["slider"] }, b: { bodies: ["pad"] } }, law: { type: "pass" },
        preparation: 0.5, delivery: 0.15, finish: 0.5, ...alone,
      })],
    });
    for (const [name, second] of [["turn", 0.5], ["contact", 0.65]] as const) assertNear(played.second(`blow/${name}`), second, name);
    assertNear(played.value("slider", "way", 0.5), target - 0.3, "it turns where it was told");
    assertNear(played.value("slider", "way", 0.65), target, "it meets the place");
    const speed: number = (played.value("slider", "way", 0.6505) - played.value("slider", "way", 0.6495)) / 0.001;
    // A movement from rest that only goes forward stays below three times its mean speed.
    const most: number = (3 * 0.3) / 0.15;
    assert.ok(speed > 0.3 / 0.15 && speed < most + 0.01, `${speed} m/s`);
    const answers = played.report.statements.find(({ statement }) => statement.path.at(-1) === "speed")?.answers ?? [];
    const told = answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible")?.outcome;
    assert.ok(told?.type === "nearest" || told?.type === "impossible", JSON.stringify(answers));
    assertNear(Math.abs(told.remains.value), 6.18 - speed, "metres per second that are told", 0.05);
  });

  test("a horse kicks behind it while three hooves stand", (): void => {
    const placed: IPlacedModel = placeHorseInSuite("horse");
    const hoof: IAutoMovieVector3 = playActs({ seconds: 0.1, gravity: 0, bodies: [placed.body], declarations: [placed.declaration], statements: [] }).frame("horse", "leftHind", 0).position;
    const target: IAutoMovieVector3 = { x: hoof.x, y: hoof.y + 0.35 * placed.height, z: hoof.z - 0.5 * placed.height };
    const stands = ["leftFore", "rightFore", "rightHind"] as const;
    const played = playActs({
      seconds: 1.4, bodies: [ground, placed.body, pad], declarations: [placed.declaration],
      statements: [AutoMovieMotionStrike.strike({
        id: "kick", from: STAGE_START, end: onPart("horse", "leftHind"), target: worldAt(target), speed: { along: { x: 0, y: 0, z: -1 }, value: 4, tolerance: 0.3 },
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
    const [pass, dead, soft, lively, stick] = ([{ type: "pass" }, { type: "solid", rebound: 0 }, { type: "solid", rebound: 0.3 }, { type: "solid", rebound: 1 }, { type: "stick" }] as const)
      .map((law) => playActs(blow({ struck: ball(), law })));
    assert.ok(pass && dead && soft && lively && stick);
    for (const played of [dead, soft, lively, stick]) {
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
    assertNear(leaving(soft, 0.905) / slow, 1.3, "the push with a rebound of 0.3 against that without one", 0.05);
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

  test("a base that begins at its turn is drawn with its jump, and the jump is told", (): void => {
    const [lift, bend] = JOINTS;
    // It begins with the act, so no time is left to come from 40 degrees to its turn.
    const { played, errors } = drawActs(blow({ struck: pad, law: { type: "pass" }, joints: [{ ...lift, begins: 0.9 }, bend] }));
    assertNear(played.value("arm", "lift", 0), lift.turn, "the joint is at its turn at once", 0.5);
    assertNear(played.value("arm", "lift", 0.9), lift.at, "the joint at the contact", 0.5);
    const jump = errors.find(({ kind, reason }) => kind === "conflict" && reason.includes("lift"));
    assert.ok(jump !== undefined, JSON.stringify(errors));
    for (const value of ["40", "45", "0 s"]) assert.ok(`${jump.reason} ${jump.expected}`.includes(value), `${value} is not named: ${jump.reason}`);
  });

  test("a table of measured bases gives each base at its own value and an even mix between them", (): void => {
    const other = [{ ...JOINTS[0], turn: 60, at: 30 }, { ...JOINTS[1], turn: -120, at: -60 }] as const;
    const table = (first: number, second: number): IAutoMovieStagingNumber => ({ type: "table", by: "far", rows: [{ at: 0, value: first }, { at: 1, value: second }] });
    const tabled = JOINTS.map((joint, index) => ({ ...joint, turn: table(joint.turn, other[index]!.turn), at: table(joint.at, other[index]!.at) })) as unknown as IAutoMovieMotionWindupJoints["joints"];
    const law = { type: "pass" } as const;
    for (const far of [0, 0.5, 1]) {
      const mixed = JOINTS.map((joint, index) => ({ ...joint, turn: joint.turn + far * (other[index]!.turn - joint.turn), at: joint.at + far * (other[index]!.at - joint.at) }));
      const place: IAutoMovieVector3 = reacherTip(LENGTH, { turn: 0, lift: mixed[0]!.at, bend: mixed[1]!.at });
      const plain = playActs(blow({ struck: pad, law, place, joints: mixed as unknown as IAutoMovieMotionWindupJoints["joints"] }));
      const read = playActs(blow({
        struck: pad, law, place, joints: tabled,
        beside: [{ type: "manner", id: "reaches", body: "arm", during: during(STAGE_START, null), values: [{ name: "far", value: far }] }],
      }));
      for (const second of [0.3, 0.6, 0.7, 0.8, 0.9, 1.2]) {
        for (const joint of ["turn", "lift", "bend"]) assertNear(read.value("arm", joint, second), plain.value("arm", joint, second), `${joint} at ${second} with ${far}`, 0.5);
      }
    }
  });

  test("a wish for speed takes no joint out of its spread", (): void => {
    for (const speed of [null, { along: { x: 0, y: 0, z: 1 }, value: 3, tolerance: 0.1 }]) {
      const played = playActs(blow({
        struck: pad, law: { type: "pass" }, speed,
        free: [{
          type: "goal", id: "bends", when: { type: "moment", at: { type: "instant", id: "blow/contact" } },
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
