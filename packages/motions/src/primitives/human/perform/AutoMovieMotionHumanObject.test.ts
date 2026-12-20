import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieArchetypeHammer, AutoMovieArchetypeHandcuffs, AutoMovieArchetypeScissors } from "@automovie/archetypes";

import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieSoftSolver,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "../../../index";
import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";

/** A length on the film's refinement grid, so places within it read alike. */
function grid(value: number): number {
  return Math.round(value / AutoMovieCoreFilmTolerance.REFINEMENT) * AutoMovieCoreFilmTolerance.REFINEMENT + 0;
}

/**
 * cord hangs a soft cord on a span of another prop: on the handcuffs' chain it
 * starts and stays on the chain's two ends, and no particle lies farther from
 * an end than the chain's rest length, at any length of film.
 */
test("object cord hangs a soft cord on the handcuffs' chain, its ends on the chain's ends and none of it farther from an end than the chain is long", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const model = requireArchetypeFixture(AutoMovieArchetypeHandcuffs.create());
  const length: number = model.spans.find(({ id }) => id === "chain")!.length!;
  const span = model.span("chain");
  assert.ok(span.success);
  // The handcuffs hang at chest height ahead of the performer, a fixture.
  const at = { x: 0, y: 1.2, z: 0.5 };
  const owner: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop("cuffs", model, {
    position: at,
    rotation: AutoMovieGeometryQuaternion.identity(),
    fixed: true,
  });
  const ends = [span.value.from, span.value.to].map((end) => AutoMovieGeometryVector3.add(at, end));
  const read = (links: number) => {
    const film = AutoMovieMotionHumanPerformance.prepare({
      seed: "cord",
      performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
      props: [owner, AutoMovieMotionHumanObject.cord("chain", { subject: "chain", owner, links, mass: CHAIN_MASS, solver: SOLVER, friction: 0 })],
      composition: AutoMovieMotionHumanChain.subject("a").play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 1 } }).node,
    });
    if (!film.success) return JSON.stringify(film.errors);
    const soft = film.value.soft("chain");
    if (!soft.success) return JSON.stringify(soft.errors);
    return [0, 0.5, 1].map((t) => {
      const packed: number[] = soft.value(t);
      const points = Array.from({ length: packed.length / 3 }, (_, i) => ({ x: packed[3 * i]!, y: packed[3 * i + 1]!, z: packed[3 * i + 2]! }));
      return {
        ends: [points[0]!, points[points.length - 1]!].map((point, i) => AutoMovieGeometryVector3.distance(point, ends[i]!) <= AutoMovieCoreFilmTolerance.RIGID),
        within: points.every((point) => ends.every((end) => AutoMovieGeometryVector3.distance(point, end) <= length + AutoMovieCoreFilmTolerance.RIGID)),
      };
    });
  };
  const kept = [0, 0.5, 1].map(() => ({ ends: [true, true], within: true }));
  assert.deepEqual({ coarse: read(8), fine: read(24) }, { coarse: kept, fine: kept });
});

/**
 * articulateSite reads one site of a staged articulated prop at stated
 * travels: the scissors' thumb ring turns about the pivot's +Y as the pivot
 * opens, keeping its distance from the pivot and its height, while the finger
 * ring, which rides nothing, stays; an unknown site reads as none, and a rigid
 * prop gives no reader.
 */
test("object articulateSite turns the scissors' thumb ring about the pivot as it opens and leaves the finger ring, and gives a rigid prop no reader", (): void => {
  const scissors = AutoMovieMotionHumanObject.prop("scissors", requireArchetypeFixture(AutoMovieArchetypeScissors.create()), { at: { x: 0, y: 0, z: 0 }, yaw: 0 });
  const reader = AutoMovieMotionHumanObject.articulateSite(scissors);
  assert.ok(reader !== undefined);
  const site = (id: string, pivot: number) => reader(id, { pivot })?.frame.translation;
  const pivot = site("pivot", 0)!;
  const closed = site("thumbRing", 0)!;
  const opened = site("thumbRing", 20)!;
  const { RIGID, SITE } = AutoMovieCoreFilmTolerance;
  assert.deepEqual(
    {
      moved: AutoMovieGeometryVector3.distance(closed, opened) > SITE,
      radius: Math.abs(AutoMovieGeometryVector3.distance(opened, pivot) - AutoMovieGeometryVector3.distance(closed, pivot)) <= RIGID,
      level: Math.abs(opened.y - closed.y) <= RIGID,
      finger: AutoMovieGeometryVector3.distance(site("fingerRing", 0)!, site("fingerRing", 20)!) <= RIGID,
      unknown: reader("none", { pivot: 20 }),
      rigid: AutoMovieMotionHumanObject.articulateSite(AutoMovieMotionHumanObject.prop("hammer", requireArchetypeFixture(AutoMovieArchetypeHammer.create()), { at: { x: 0, y: 0, z: 0 }, yaw: 0 })),
    },
    { moved: true, radius: true, level: true, finger: true, unknown: undefined, rigid: undefined },
  );
});

/** The chain's mass, kilograms, a staged test input. */
const CHAIN_MASS: number = 0.05;

/** The cord's solver, a staged test input: a 240 Hz step under standard gravity. */
const SOLVER: IAutoMovieSoftSolver = {
  fixedStepDuration: 1 / 240,
  gravity: { x: 0, y: -9.80665, z: 0 },
  drag: 0,
  iterations: 20,
  stiffness: { structural: 1, shear: 1, bend: 0 },
  referenceSpeed: 1,
  maxSteps: 100000,
};

/**
 * prepareBlocking names the nearest obstacle a body of the stated breadth and
 * height cannot pass along a straight stretch, and none it passes.
 */
test("object prepareBlocking names the nearest obstacle a body of its size cannot pass, and none it passes beside or beneath", (): void => {
  const box = (subject: string, x: readonly [number, number], z: readonly [number, number], bottom: number, top: number): IAutoMovieMotionHumanObstacle => ({
    subject,
    footprint: [
      { x: x[0], y: 0, z: z[0] },
      { x: x[1], y: 0, z: z[0] },
      { x: x[1], y: 0, z: z[1] },
      { x: x[0], y: 0, z: z[1] },
    ],
    bottom,
    top,
  });
  const stretch = (obstacles: readonly IAutoMovieMotionHumanObstacle[], breadth: number, height: number, to: number) => {
    const block = AutoMovieMotionHumanObject.prepareBlocking(obstacles, { breadth, height })({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: to });
    return block === null ? null : { subject: block.subject, at: grid(block.at.z), distance: grid(block.distance) };
  };
  const wall = box("wall", [-1, 1], [2, 3], 0, 2.4);
  const farther = box("farther", [-1, 1], [4, 5], 0, 2.4);
  const beam = box("beam", [-1, 1], [2, 2.2], 2, 2.2);
  const post = box("post", [0.2, 0.4], [2, 2.2], 0, 2.4);
  assert.deepEqual(
    {
      wall: stretch([farther, wall], 0.5, 1.7, 5),
      short: stretch([wall], 0.5, 1.7, 1),
      beneath: stretch([beam], 0.5, 1.7, 5),
      tall: stretch([beam], 0.5, 2.1, 5),
      beside: stretch([post], 0.3, 1.7, 5),
      broad: stretch([post], 0.5, 1.7, 5),
    },
    {
      wall: { subject: "wall", at: grid(2), distance: grid(2) },
      short: null,
      beneath: null,
      tall: { subject: "beam", at: grid(2), distance: grid(2) },
      beside: null,
      broad: { subject: "post", at: grid(2), distance: grid(2) },
    },
  );
});

/**
 * prepareHeld places a prop held in two hands on the midpoint of the two
 * grips, keeping the grips where the offsets put them on the prop.
 */
test("object prepareHeld centres the prop between the two hands and carries it as they move", (): void => {
  // The prop's grips lie 0.2 m to either side of its origin, so a hand at
  // -0.2 holds it 0.2 m along +X from the hand and the other the reverse.
  const offset = (x: number): IAutoMovieRigidTransform => ({
    position: { x, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
  });
  const hand = (x: number, z: number): IAutoMovieRigidTransform => ({
    position: { x, y: 1, z },
    rotation: AutoMovieGeometryQuaternion.identity(),
  });
  const fit = AutoMovieMotionHumanObject.prepareHeld(offset(0.2), offset(-0.2));
  const at = (frame: IAutoMovieRigidTransform) => ({
    position: [frame.position.x, frame.position.y, frame.position.z].map(grid),
    level: Math.abs(AutoMovieGeometryQuaternion.dot(frame.rotation, AutoMovieGeometryQuaternion.identity())) >= Math.cos(AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI / 360),
  });
  assert.deepEqual(
    {
      held: at(fit(hand(-0.2, 1), hand(0.2, 1))),
      carried: at(fit(hand(-0.2, 2), hand(0.2, 2))),
      spread: at(fit(hand(-0.5, 1), hand(0.5, 1))),
    },
    {
      held: at({ position: { x: 0, y: 1, z: 1 }, rotation: AutoMovieGeometryQuaternion.identity() }),
      carried: at({ position: { x: 0, y: 1, z: 2 }, rotation: AutoMovieGeometryQuaternion.identity() }),
      spread: at({ position: { x: 0, y: 1, z: 1 }, rotation: AutoMovieGeometryQuaternion.identity() }),
    },
  );
});

/**
 * prepareGrip names a performer's grip socket or worn bone as a target, and
 * on a body reads the socket on the hand with the hand's turn, or the worn
 * bone's own frame.
 */
test("object prepareGrip names the grip socket or the worn bone, and reads the socket on the hand bone with its turn", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const film = AutoMovieMotionHumanPerformance.prepare({
    seed: "grip",
    performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1 },
    }).node,
  });
  assert.ok(film.success);
  const bones = film.value.bones("a")(0.5);
  const bone = (name: AutoMovieHumanoidBone): IAutoMovieRigidTransform => ({
    position: bones[AutoMovieGeometryBoneIndex[name]]!.worldPosition,
    rotation: bones[AutoMovieGeometryBoneIndex[name]]!.worldRotation,
  });
  const read = (grip: IAutoMovieMotionHumanObject.IGrip): IAutoMovieRigidTransform =>
    AutoMovieMotionHumanObject.prepareGrip(body, grip)(bones);
  const right = read({ side: "right" });
  const left = read({ side: "left" });
  const away = (a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): number => AutoMovieGeometryVector3.distance(a.position, b.position);
  assert.deepEqual(
    {
      site: AutoMovieMotionHumanObject.prepareGrip({ side: "left" }, "b"),
      link: AutoMovieMotionHumanObject.prepareGrip({ side: "right", bone: "head" }),
      turned: [right.rotation, left.rotation],
      off: [away(right, bone("rightHand")), away(left, bone("leftHand"))].map((d) => d > AutoMovieCoreFilmTolerance.REFINEMENT),
      nearer: [away(right, bone("rightHand")) < away(right, bone("leftHand")), away(left, bone("leftHand")) < away(left, bone("rightHand"))],
      worn: read({ side: "right", bone: "head" }),
    },
    {
      site: { type: "site", entity: "b", site: "gripLeft" },
      link: { type: "link", entity: undefined, link: "head" },
      turned: [bone("rightHand").rotation, bone("leftHand").rotation],
      off: [true, true],
      nearer: [true, true],
      worn: bone("head"),
    },
  );
});
