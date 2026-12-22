import { nclose } from "@automovie/config";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { movementModel } from "../../../internal/test/motions/entity/playMovement";
import { humanPerformer, motionSession, readPerformance } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanExpressive as Expressive } from "./AutoMovieMotionHumanExpressive";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.test.ts",
  line: 25,
  column: 10,
};
const ONE = { x: 1, y: 1, z: 1 } as const;

function coinProp(held: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  const { position: zero, rotation: identity } = movementRig.ORIGIN;
  const model = movementModel(movementRig.entity("coin-model", [
    movementRig.bone("coin", null, zero, { type: "fixed" }),
  ], {
    sites: [{
      id: "grip",
      link: "coin",
      affordance: {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        extent: null,
        frame: { translation: zero, rotation: identity, scale: ONE },
      },
    }],
  }));
  return {
    id: "coin", location, frame: movementRig.ORIGIN,
    subject: model.declaration,
    points: { grip: { point: zero, normal: { x: 0, y: 1, z: 0 } } },
    held: { subject: "a", side: held, site: "grip" },
  };
}

function prepare(
  play: IAutoMovieMotionHumanPlay,
  held?: AutoMovieHumanSide,
  seed?: string,
) {
  const actor = humanPerformer(location, "a", [play]);
  const props: IAutoMovieMotionPerformance.IProp[] = held === undefined ? [] : [coinProp(held)];
  return motionSession().motion.author.prepare({
    type: "performance", id: "display", location, props,
    performers: [{
      ...actor,
      ...(seed === undefined ? {} : { seed }),
      pose: { type: "clinical", pose: held === undefined ? {} : {
        arms: {
          left: { hand: { middle: { mcpFlexion: 4 } } },
          right: { hand: { middle: { mcpFlexion: 8 } } },
        },
      } },
    }],
  }, play.name === "mimeWall" ? {
    frames: [{ type: "site", performer: "a", path: ["palmRight"] }],
  } : {});
}

function schedule(
  result: ReturnType<typeof prepare>,
  end: number,
  decisive: number,
  expected: readonly (readonly [string, number])[],
): IAutoMoviePerformanceReader {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const action = result.value.actions[0]!;
  assert.equal(action.interval.end, end);
  assert.equal(action.decisive, decisive);
  assert.deepEqual(action.events.map((event) => [event.name, event.filmSecond]), expected);
  return result.value;
}

function fingers(reader: IAutoMoviePerformanceReader, time: number, left: number, right: number): void {
  const clinical = readPerformance(reader, time).performers[0]!.clinical;
  assert.ok(clinical);
  const arms = clinical.pose.arms;
  assert.ok(
    nclose(arms?.left.hand?.middle?.mcpFlexion ?? 0, left, 1e-7),
    `t=${time}: left middle mcpFlexion=${arms?.left.hand?.middle?.mcpFlexion}, expected=${left}`,
  );
  assert.ok(
    nclose(arms?.right.hand?.middle?.mcpFlexion ?? 0, right, 1e-7),
    `t=${time}: right middle mcpFlexion=${arms?.right.hand?.middle?.mcpFlexion}, expected=${right}`,
  );
}

const phrase: Expressive.IFingerspell = {
  side: "left", approach: 0.25, recover: 0.375,
  letters: [
    { duration: 0.125, digits: [{ type: "pose", digit: "middle", flexion: [4, 2, 1] }] },
    { duration: 0.25, digits: [{ type: "pose", digit: "middle", flexion: [8, 4, 2] }] },
  ],
};

test("letters pass in order and the final shape holds across seeks and seeds", () => {
  for (const seed of [undefined, "different"]) {
    const reader = schedule(prepare(Expressive.fingerspell(phrase), undefined, seed), 1, 0.375, [
      ["letter.1", 0.25], ["letter.2", 0.375], ["spellingEnded", 0.625],
    ]);
    for (const [time, angle] of [[0.5, 8], [0.25, 4], [1, 0], [0.375, 8], [0, 0], [0.5, 8]] as const)
      fingers(reader, time, angle, 0);
  }
});

function requireEntryRefusal(result: ReturnType<typeof prepare>, requirement: "held" | "free"): void {
  assert.ok(!result.success);
  const finding = result.errors[0]!;
  assert.equal(finding.kind, requirement === "held" ? "participant" : "conflict");
  assert.deepEqual(finding.segments.slice(-3), ["require", requirement, 0]);
}

test("coincident letter keys and an occupied signing hand refuse", () => {
  const coincident = prepare(Expressive.fingerspell({
    ...phrase, letters: [{ ...phrase.letters[0], duration: 0 }, phrase.letters[1]!],
  }));
  assert.ok(!coincident.success);
  assert.equal(coincident.errors[0]!.kind, "parameter");
  assert.match(coincident.errors[0]!.path, /keys\[1\]\.time/);
  requireEntryRefusal(prepare(Expressive.fingerspell(phrase), "left"), "free");
});

test("the palm reaches an imaginary wall without support and returns", () => {
  const position = { x: -0.18, y: 1.42, z: 0.34 };
  // Press the right palm against a vertical wall at +Z with fingers pointing up (+Y).
  // palmRight has normal along -Y and forward along -X in rest pose, so +Y=+Z and +X=+Y
  // places the palm flat on the wall with the thumb medial (+X) and wrist within ROM.
  const rotation = AutoMovieGeometryTransform.facing(
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0, y: 1, z: 0 },
  ).rotation;
  const mime: Expressive.IMimeWall = {
    side: "right", approach: 0.75, hold: 0.5, recover: 0.75,
    wall: { type: "world", transform: { position, rotation } },
  };
  const reader = schedule(prepare(Expressive.mimeWall(mime)), 2, 0.75, [
    ["wallTouched", 0.75], ["wallReleased", 1.25],
  ]);
  assert.deepEqual(reader.contacts.map(({ part, kind, support }) => [part, kind, support.kind]), [
    ["leftFoot", "plant", "ground"], ["rightFoot", "plant", "ground"],
  ]);
  for (const time of [0.75, 1, 1.25, 2]) {
    const palm = readPerformance(reader, time).performers[0]!.frames[0]!.world.translation;
    const gap = Math.hypot(palm.x - position.x, palm.y - position.y, palm.z - position.z);
    assert.equal(gap <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE, time !== 2);
  }
  const unreachable = prepare(Expressive.mimeWall({
    ...mime, wall: { type: "world", transform: { rotation, position: { ...position, z: 100 } } },
  }));
  assert.ok(!unreachable.success);
  assert.equal(unreachable.errors[0]!.kind, "reach");
});

test("a reveal retains the opposite grip and refuses a missing or misplaced coin", () => {
  const play = Expressive.coinVanishReveal({
    side: "right", coin: "coin", opening: 0.25, display: 0.5, recover: 0.25,
    open: [{ type: "pose", digit: "middle", flexion: [0, 0, 0] }],
  });
  const reader = schedule(prepare(play, "left"), 1, 0.25, [
    ["emptyHandShown", 0.25], ["displayEnded", 0.75],
  ]);
  assert.ok(reader.custody.some(({ prop, site, interval }) =>
    prop === "coin" && site === "gripLeft" && interval.start === 0 && interval.end === 1));
  assert.ok(reader.contacts.some(({ part, kind, start, end, support }) =>
    part === "leftHand" && kind === "grip" && start === 0 && end === 1 &&
    support.kind === "prop" && support.subject === "coin"));
  for (const time of [0.5, 0, 0.25, 1, 0.75, 0.5])
    fingers(reader, time, 4, time === 0 || time === 1 ? 8 : 0);
  requireEntryRefusal(prepare(play), "held");
  requireEntryRefusal(prepare(play, "right"), "held");
});
