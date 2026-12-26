import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import { AutoMovieHumanParameters } from "@automovie/human";
import type { IAutoMovieDeclaration, IAutoMovieFrameOffset, IAutoMovieHumanInput, IAutoMovieModelDeclaration, IAutoMovieQuaternion, IAutoMovieStagedMotion, IAutoMovieStaging, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieStagingValue, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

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
import type { IAutoMovieMotionBase } from "../act/IAutoMovieMotionBase";
import type { IAutoMovieMotionStance } from "../act/IAutoMovieMotionStance";
import { AutoMovieMotionReach } from "./AutoMovieMotionReach";

let suiteCompiler: AutoMovieCompiler;
let averagePerson: IPlacedModel;
let averageRest: IPlayedActs;

function isPlain(data: unknown): boolean {
  if (Array.isArray(data)) return data.every(isPlain);
  if (typeof data === "number") return Number.isFinite(data);
  if (typeof data !== "object" || data === null) return data === null || typeof data === "string" || typeof data === "boolean";
  return Object.getPrototypeOf(data) === Object.prototype && Object.values(data).every(isPlain);
}

function playActs(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly declarations?: readonly IAutoMovieDeclaration[];
  readonly statements: readonly IAutoMovieStagingStatement[];
  readonly seconds?: number;
  readonly gravity?: number;
  readonly report?: NonNullable<IAutoMovieStaging["report"]>;
}): IPlayedActs {
  const { bodies, declarations = [], statements, seconds, gravity = STAGE_GRAVITY, report = [] } = props;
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
  const compiled = suiteCompiler.staging.compile({ staging });
  if (compiled.value === null) assert.fail(JSON.stringify(compiled));
  assert.deepEqual(compiled.success ? [] : compiled.errors, []);
  const { motion, report: compiledReport }: { readonly motion: IAutoMovieStagedMotion; readonly report: IPlayedActs["report"] } = compiled.value;
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  return {
    motion, report: compiledReport,
    frame: (id, part, second, side = "right") => {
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
    },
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

/** Metres within which an end meets its target and a foothold stays. */
const MET: number = 0.005;

/** What bears a person, by the ends of the rig. */
const SOLES = ["leftHeel", "leftToePads", "rightHeel", "rightToePads"] as const;
const HOOVES = ["leftFore", "rightFore", "leftHind", "rightHind"] as const;

function stays(body: string, ends: readonly string[]): Pick<IAutoMovieMotionStance, "bearings"> {
  return { bearings: ends.map((end) => ({ type: "stays" as const, end: onPart(body, end), on: onPart("ground", "top") })) };
}

/** Where the parts of a model are while it stands at rest. */
function resting({ body, declaration }: IPlacedModel): IPlayedActs {
  return playActs({ seconds: 0.1, gravity: 0, bodies: [body], declarations: [declaration], statements: [] });
}

/** A person at rest whose right palm, or left one, comes within one second to a place. */
function reaching(props: {
  readonly placed: IPlacedModel;
  readonly target: IAutoMovieVector3;
  readonly side?: "left" | "right";
  readonly stance?: Partial<IAutoMovieMotionStance>;
}): IPlayedActs {
  const { placed: { body, declaration }, target, side = "right", stance = {} } = props;
  return playActs({
    seconds: 1.2, bodies: [ground, body], declarations: [declaration],
    statements: [AutoMovieMotionReach.bring({
      id: "goes", from: STAGE_START, end: onPart(body.id, `${side}Palm`), target: worldAt(target), arrives: 1,
      stance: { ...UNSTATED, ...stays(body.id, SOLES), ...stance },
    })],
  });
}

/** Every joint of a body at a second, as a pose that an author writes down. */
function poseOf(played: IPlayedActs, body: string, second: number): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] {
  const values = played.motion.bodies.find((one) => one.id === body)?.rig.coordinates.map(({ of, axis }): IAutoMovieStagingValue =>
    ({ of, ...(axis === null ? {} : { axis }), value: played.value(body, of, second, axis) })) ?? [];
  const [first, ...others] = values;
  assert.ok(first !== undefined, `${body} has no joint`);
  return [first, ...others];
}

const based = (body: string, values: IAutoMovieMotionBase.IKey["values"], symmetry?: string): Pick<IAutoMovieMotionStance, "joints"> =>
  ({ joints: [{ body, ramp: 1, pace: { type: "eased" }, keys: [{ before: 0, values }], ...(symmetry === undefined ? {} : { symmetry }) }] });

/** A place before the right shoulder, as shares of the height of the hips. */
const before = (height: number): IAutoMovieVector3 => ({ x: -0.2 * height, y: 1.25 * height, z: 0.5 * height });

describe("One reach on bodies of every kind", (): void => {
  beforeAll((): void => {
    suiteCompiler = new AutoMovieCompiler();
    averagePerson = placePersonInSuite("m-average");
    averageRest = resting(averagePerson);
  });

  afterAll((): void => {
    suiteCompiler.close();
  });

  test.each(["f-small", "m-tall"] as const)("the palm of %s comes to a place before the shoulder", (person): void => {
    const placed: IPlacedModel = placePersonInSuite(person);
    const target: IAutoMovieVector3 = before(placed.height);
    const played = reaching({ placed, target });
    assertNear(distanceOf(played.frame("person", "rightPalm", 1).position, target), 0, "target", MET);
    for (const end of SOLES) {
      assertNear(distanceOf(played.frame("person", end, 1).position, played.frame("person", end, 0).position), 0, `${end} stays`, MET);
    }
    assertInRange(played, "person", 0, 1);
  });

  test.each(["horse", "cob"] as const)("the muzzle of a %s comes to a place below it", (horse): void => {
    const placed: IPlacedModel = placeHorseInSuite(horse);
    const rest: IAutoMovieVector3 = resting(placed).frame("horse", "muzzle", 0).position;
    // The way of a muzzle whose neck bends down by about 20 degrees.
    const target: IAutoMovieVector3 = { ...rest, y: rest.y - 0.15 * placed.height, z: rest.z - 0.04 * placed.height };
    const played = playActs({
      seconds: 1.7, bodies: [ground, placed.body], declarations: [placed.declaration],
      statements: [AutoMovieMotionReach.bring({
        id: "goes", from: STAGE_START, end: onPart("horse", "muzzle"), target: worldAt(target), arrives: 1.5,
        stance: { ...UNSTATED, ...stays("horse", HOOVES) },
      })],
    });
    assertNear(distanceOf(played.frame("horse", "muzzle", 1.5).position, target), 0, "target", MET);
    for (const end of HOOVES) {
      assertNear(distanceOf(played.frame("horse", end, 1.5).position, played.frame("horse", end, 0).position), 0, `${end} stays`, MET);
    }
    assertInRange(played, "horse", 0, 1.5);
  });

  test("the teeth of an excavator come to a place with a pitch", (): void => {
    const [radius, height, pitch, swing] = [7, 1, -60, 25];
    const aside: number = (swing * Math.PI) / 180;
    const place: IAutoMovieVector3 = { x: radius * Math.sin(aside), y: height, z: radius * Math.cos(aside) };
    // Turned by the swing first and then lifted by the pitch, as the bucket is.
    const [about, across]: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion] = [turnedBy("y", swing), turnedBy("x", -pitch)];
    const target: IAutoMovieFrameOffset = {
      type: "offset", from: { type: "world" },
      by: { position: place, rotation: { x: about.w * across.x, y: about.y * across.w, z: -about.y * across.x, w: about.w * across.w } },
    };
    const played = playActs({
      seconds: 5, bodies: [placeExcavator({ id: "machine", at: ORIGIN, start: [6, 2, -40] })],
      statements: [AutoMovieMotionReach.bring({
        id: "goes", from: STAGE_START, end: onPart("machine", "teeth"), target, hold: { turnX: { type: "held", value: 0 } }, arrives: 4, stance: UNSTATED,
      })],
    });
    assertNear(distanceOf(played.frame("machine", "teeth", 4).position, place), 0, "target", MET);
    // Four hinges and four conditions leave one pose, so the closed form gives every value.
    for (const [joint, value] of Object.entries({ swing, ...excavatorPose(radius, height, pitch) })) assertNear(played.value("machine", joint, 4), value, joint, 0.6);
  });

  test("a solved pose is kept when the target moves", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    const values = poseOf(reaching({ placed, target }), "person", 1);
    for (const centimetres of [1, 4, 10]) {
      const beside: IAutoMovieVector3 = { ...target, x: target.x - centimetres / 100 };
      const played = reaching({ placed, target: beside, stance: based("person", values) });
      assertNear(distanceOf(played.frame("person", "rightPalm", 1).position, beside), 0, `target ${centimetres} cm aside`, MET);
      // A swing of the arm by 1 cm turns a joint by 3 to 4 degrees where it is nearest.
      for (const { of, axis, value } of values) {
        assert.ok(typeof value === "number");
        assertNear(played.value("person", of, 1, axis ?? null), value, `${of} ${axis} at ${centimetres} cm`, 5 * centimetres);
      }
    }
  });

  test("a mirrored pose reaches on the other side alike", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    const values = poseOf(reaching({ placed, target }), "person", 1);
    const right = reaching({ placed, target, stance: based("person", values) });
    const left = reaching({ placed, target: { ...target, x: -target.x }, side: "left", stance: based("person", values, "mirror") });
    for (const second of [0.3, 0.6, 1]) {
      assertNear(left.value("person", "leftLowerArm", second, "flexion"), right.value("person", "rightLowerArm", second, "flexion"), `elbow at ${second}`, 1);
      assertNear(left.value("person", "leftUpperArm", second, "x"), right.value("person", "rightUpperArm", second, "x"), `arm ahead at ${second}`, 1);
      assertNear(left.value("person", "leftUpperArm", second, "y"), -right.value("person", "rightUpperArm", second, "y"), `arm aside at ${second}`, 1);
    }
  });

  test("the target is met where the wish for the root cannot be", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    // No leg is as long as this from a foot that stays below the hips.
    const away: number = -1.3 * placed.height;
    const played = reaching({
      placed, target,
      stance: { root: { frame: onPart("person"), in: { type: "world" }, place: { z: away }, spread: { distance: 0.01, angle: 1 } } },
    });
    assertNear(distanceOf(played.frame("person", "rightPalm", 1).position, target), 0, "target", MET);
    const answers = played.report.statements.find(({ statement }) => statement.path.at(-1) === "root")?.answers ?? [];
    const missed = answers.find(({ outcome }) => outcome.type === "nearest" || outcome.type === "impossible")?.outcome;
    assert.ok(missed?.type === "nearest" || missed?.type === "impossible", JSON.stringify(answers));
    assertNear(Math.abs(missed.remains.value), played.frame("person", null, 1).position.z - away, "metres that are told", 0.02);
  });

  test("footholds that are only kept are told, and move nothing else", (): void => {
    const placed: IPlacedModel = averagePerson;
    const target: IAutoMovieVector3 = before(placed.height);
    const rest: IPlayedActs = averageRest;
    const kept = reaching({ placed, target });
    const stated = reaching({
      placed, target,
      stance: {
        bearings: SOLES.map((end) => {
          const { x, z } = rest.frame("person", end, 0).position;
          return { type: "on" as const, end: onPart("person", end), on: worldAt({ x, y: 0, z }), since: STAGE_START, until: null };
        }),
      },
    });
    for (const second of [0.25, 0.5, 0.75, 1]) {
      for (const part of [null, "rightPalm", "head"]) {
        assertNear(distanceOf(kept.frame("person", part, second).position, stated.frame("person", part, second).position), 0, `${part ?? "root"} at ${second}`, MET);
      }
    }
    const told = ({ report }: IPlayedActs): readonly string[] =>
      report.statements.flatMap(({ assumed }) => assumed.flatMap((one) => (one.type === "bearing" ? one.ends : [])));
    for (const end of ["leftHeel", "leftToes", "rightHeel", "rightToes"]) assert.ok(told(kept).includes(end), `${end} is not told`);
    assert.deepEqual(told(stated), []);
  });

  test("a common speed of carrier and target changes no joint", (): void => {
    const target: IAutoMovieVector3 = reacherTip(0.5, { turn: 25, lift: 30, bend: -70 });
    const arrivals = [0, 0.6].map((speed): IPlayedActs => {
      const arm: IAutoMovieStagingBody = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
      assert.ok(arm.start !== undefined);
      return playActs({
        seconds: 1.5, gravity: 0,
        bodies: [
          { ...arm, start: { ...arm.start, velocity: { linear: { x: 0, y: 0, z: speed } } } },
          placeBox({ id: "box", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, at: target, velocity: { x: 0, y: 0, z: speed } }),
        ],
        statements: [
          ...(speed === 0 ? [] : [{
            type: "path" as const, id: "rides", during: during(STAGE_START, null), pace: { type: "even" as const, ramp: 0 },
            course: {
              type: "points" as const, frame: onPart("arm"), in: { type: "world" as const }, points: [{ place: { x: 0, y: 0, z: 1.5 * speed } }],
              attitude: { type: "along" as const, axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } },
            },
          }]),
          AutoMovieMotionReach.bring({ id: "goes", from: STAGE_START, end: onPart("arm", "tip"), target: onPart("box", "middle"), arrives: 1, stays: null, stance: UNSTATED }),
        ],
      });
    });
    const [still, moving] = arrivals;
    assert.ok(still !== undefined && moving !== undefined);
    for (const second of [0.25, 0.5, 0.75, 1, 1.4]) {
      for (const joint of ["turn", "lift", "bend"]) assertNear(moving.value("arm", joint, second), still.value("arm", joint, second), `${joint} at ${second}`, 0.1);
    }
  });

  test("a comfort of the rig takes no wish of the author away", (): void => {
    const meant = { turn: 20, lift: 50, bend: -90 } as const;
    for (const dear of [1, 2]) {
      const arm: IAutoMovieStagingBody = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
      assert.ok(arm.rig.type === "rig");
      const played = playActs({
        seconds: 1.2,
        bodies: [{
          ...arm,
          rig: {
            ...arm.rig,
            joints: arm.rig.joints?.map((joint) => (joint.motion.type === "ball" ? joint : {
              ...joint,
              motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, comfort: { type: "square" as const, below: joint.id === "lift" ? dear : 1, above: joint.id === "lift" ? dear : 1 } })) },
            })) ?? [],
          },
        }],
        statements: [AutoMovieMotionReach.bring({
          id: "goes", from: STAGE_START, end: onPart("arm", "tip"), target: worldAt(reacherTip(0.5, meant)), hold: { x: { type: "open" }, y: { type: "open" } }, arrives: 1,
          stance: {
            ...UNSTATED,
            free: (["turn", "lift"] as const).map((of) => ({
              type: "goal" as const, id: of, when: { type: "moment" as const, at: { type: "instant" as const, id: "goes/arrival" } },
              aim: { type: "measure" as const, measure: { type: "coordinate" as const, coordinate: { body: "arm", of } }, within: { least: meant[of] - 2, most: meant[of] + 2 }, tolerance: 0.5 },
            })),
          },
        })],
      });
      for (const joint of ["turn", "lift"] as const) assertNear(played.value("arm", joint, 1), meant[joint], `${joint} at a cost of ${dear}`, 2.51);
    }
  });
});
