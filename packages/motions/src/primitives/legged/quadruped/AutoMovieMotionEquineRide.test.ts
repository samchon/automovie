import { AutoMovieArchetypeHorse, AutoMovieArchetypeOx } from "@automovie/archetypes";
import {
  AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionLeggedFigure,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { HORSE_INPUTS } from "../../../internal/test/motions/horseInputs";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { walkingTable } from "../../../internal/test/motions/walkingTable";
import { readRig } from "../../../internal/test/motions/readRig";
import { AutoMovieMotionEquineGait } from "./AutoMovieMotionEquineGait";
import { AutoMovieMotionEquineRide } from "./AutoMovieMotionEquineRide";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";

/** Walk due north at the selected cohort's first speed. */
function walkingHorse(id: string, animal: keyof typeof HORSE_INPUTS = "horse") {
  const model = movementModel(AutoMovieArchetypeHorse.create({
    ...HORSE_INPUTS[animal], id,
    location: here(),
  }, 3));
  return walkingAnimal(model, "horse");
}

function walkingAnimal(model: ReturnType<typeof movementModel>, species: "horse" | "ox") {
  const table = walkingTable(species);
  const speed: number = table.gaits.walk!.rows[0]!.speed;
  const route: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 12 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  };
  return {
    model, speed, route,
    walk: { table, model: model.reference, ground: { type: "plane" as const, height: 0 } },
  };
}

test("a four-in-hand stands each horse its spacings beside the pole and its ranks ahead, and all walk on", (): void => {
  const lead = walkingHorse("pole");
  const pole: IAutoMovieMotionMovementLegged = AutoMovieMotionLegged.move({
    ...lead.walk,
    trajectory: lead.route,
  });
  const spacing = 1;
  const length = 3;
  // Wheelers left then right, then the leaders; only the off leader keeps
  // its root a further 0.2 m before its rank's line.
  const horses = [walkingHorse("wheelLeft", "harness"), walkingHorse("wheelRight", "harness"),
    walkingHorse("leadLeft", "harness"), walkingHorse("leadRight", "harness")] as const;
  const places = AutoMovieMotionEquineRide.PLACES.fourInHand;
  const team = AutoMovieMotionEquineRide.team({
    pole,
    spacing,
    length,
    horses: [
      { ...horses[0].walk, place: places[0], ahead: 0 },
      { ...horses[1].walk, place: places[1], ahead: 0 },
      { ...horses[2].walk, place: places[2], ahead: 0 },
      { ...horses[3].walk, place: places[3], ahead: 0.2 },
    ],
  });
  assert.equal(team.length, 4);

  const plans = team.map((movement, index) => playMovementRig(movement, lead.model, horses[index]!.model));
  const at = (time: number): IAutoMovieVector3[] =>
    plans.map((plan) => plan.pose(time).root.position);
  const [wheelLeft, wheelRight, leadLeft, leadRight] = at(1);
  assert.ok(wheelLeft && wheelRight && leadLeft && leadRight);
  const near = (actual: number, expected: number, what: string): void =>
    assert.ok(Math.abs(actual - expected) <= SITE, `${what}: ${actual}, not ${expected}`);
  // Heading north, left is +X and ahead is +Z.
  near(wheelLeft.x - wheelRight.x, spacing, "wheelers abreast");
  near(wheelLeft.z - wheelRight.z, 0, "wheelers level");
  near(leadLeft.x - leadRight.x, spacing, "leaders abreast");
  near(leadRight.z - leadLeft.z, 0.2, "off leader further on");
  near(leadLeft.z - wheelLeft.z, length, "a rank ahead");
  near(leadLeft.x - wheelLeft.x, 0, "in file");

  const later: IAutoMovieVector3[] = at(2);
  [wheelLeft, wheelRight, leadLeft, leadRight].forEach((before, index) =>
    assert.ok(later[index]!.z - before.z > lead.speed / 2, `horse ${index} walks on`),
  );
});

const WINDOW = { start: 1, end: 3, entry: 0.2, exit: 0.2 } as const;

/** The film's contact limit in metres, and the match of an authored angle in degrees. */
const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const EXACT: number = 0.1;

const HOOVES = ["leftFore", "rightFore", "leftHind", "rightHind"] as const;

/** Two horses of unlike proportions, so that no figure rests on one body. */
const BODIES = ["horse", "cob"] as const;

function ridden(
  animal: typeof BODIES[number],
  figure?: IAutoMovieMotionLeggedFigure,
  legs?: IAutoMovieMotionTrajectory.ITrajectory["legs"],
): readRig.IPlan {
  const horse = walkingHorse("horse", animal);
  const movement = AutoMovieMotionLegged.move({
    ...horse.walk,
    trajectory: legs === undefined ? horse.route : { ...horse.route, legs },
    ...(figure === undefined ? {} : { figures: [figure] }),
  });
  return playMovementRig(movement, horse.model);
}

/** A hoof's place from the trunk's, metres in the world. */
function under(plan: readRig.IPlan, hoof: string, time: number): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.subtract(readRig.effector(plan, hoof, time), plan.pose(time).root.position);
}

/** A hoof's place from the trunk's, metres on the trunk's own axes. */
function beside(plan: readRig.IPlan, hoof: string, time: number): IAutoMovieVector3 {
  return AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(plan.pose(time).root.rotation), under(plan, hoof, time),
  );
}

/** The same animal in a left-lead canter at the measured 5 m/s, and its model. */
function canter(
  animal: typeof BODIES[number],
  more: Partial<Pick<ReturnType<typeof AutoMovieMotionLegged.move>, "figures" | "breath">>,
) {
  const horse = walkingHorse("horse", animal);
  const { table } = horse.walk;
  const { lift, fold, bob, nod } = table.gaits.walk!;
  const speed: number = AutoMovieMotionEquineGait.CANTER[1]!.speed;
  const movement = {
    ...AutoMovieMotionLegged.move({
      ...horse.walk,
      table: {
        ...table,
        order: ["canter"],
        gaits: { canter: {
          rows: AutoMovieMotionEquineGait.CANTER, phases: AutoMovieMotionEquineGait.PHASES.canter, lift, fold, bob, nod,
        } },
      },
      trajectory: { ...horse.route, cruise: speed, startSpeed: speed, endSpeed: speed },
    }),
    ...more,
  };
  return { movement, model: horse.model };
}

/** The canter with one figure in it, played. */
function cantering(animal: typeof BODIES[number], figure: IAutoMovieMotionLeggedFigure): readRig.IPlan {
  const { movement, model } = canter(animal, { figures: [figure] });
  return playMovementRig(movement, model);
}

/** Leg-yield and shoulder-in turn the body on its two tracks while walking. */
test.each(BODIES)("equine ride twoTrack compiles the angled body through its window on a %s", (animal): void => {
  const plain = ridden(animal);
  for (const [toward, angle] of [["left", 15], ["right", 30]] as const) {
    const plan = ridden(animal, AutoMovieMotionEquineRide.twoTrack({ ...WINDOW, toward, angle }));
    // The body faces away from the side it moves toward and keeps its path.
    assert.ok(readRig.near(readRig.yaw(plan, 2), toward === "left" ? -angle : angle, EXACT), toward);
    assert.ok(readRig.near(readRig.yaw(plan, 0.9), 0, EXACT) && readRig.near(readRig.yaw(plan, 3.1), 0, EXACT), toward);
    assert.ok(readRig.meets(plan.pose(2).root.position, plain.pose(2).root.position, SITE), toward);
    // The far foreleg crosses under the angled body by the sine of its stride.
    const far = toward === "left" ? "rightFore" : "leftFore";
    const times = readRig.times(1.3, 2.7, 141);
    const across = times.map((time) => beside(plan, far, time).x * (toward === "left" ? 1 : -1));
    const strides = times.map((time) => under(plain, far, time).z);
    const span = (values: readonly number[]): number => Math.max(...values) - Math.min(...values);
    assert.ok(readRig.near(span(across), span(strides) * Math.sin(angle * Math.PI / 180), SITE), toward);
    // It is furthest across when the hoof is furthest ahead.
    const ahead = strides.indexOf(Math.max(...strides));
    assert.ok(readRig.near(across[ahead]!, Math.max(...across), SITE), toward);
  }
});

/** Shoulder-in brings the forehand in until the inside hind steps in the outside fore's track. */
test.each(BODIES)("equine ride shoulderIn compiles the shoulder-in facing figure on a %s", (animal): void => {
  for (const [side, inside, outside] of [["left", "rightHind", "leftFore"], ["right", "leftHind", "rightFore"]] as const) {
    const plan = ridden(animal, AutoMovieMotionEquineRide.shoulderIn({ ...WINDOW, side }));
    const angle: number = readRig.yaw(plan, 2);
    assert.ok(side === "left" ? angle < -5 : angle > 5, `${side}: ${angle}`);
    // The route runs along +Z, so one track is one place on X.
    const track = (hoof: string): number => readRig.effector(plan, hoof, 2).x;
    assert.ok(readRig.near(track(inside), track(outside), SITE), `${side}: ${track(inside)} beside ${track(outside)}`);
  }
});

/** A pirouette turns the forehand around the inside hind hoof. */
test.each(BODIES)("equine ride pirouette compiles its pivot figure on the gait on a %s", (animal): void => {
  // The turn leg is about as wide as the horse is long.
  const plan = ridden(
    animal,
    AutoMovieMotionEquineRide.pirouette({ ...WINDOW, side: "left" }),
    [{ kind: "turn", radius: 1.2, angle: 270 }],
  );
  const way = (hoof: string): number => readRig.times(1.2, 2.8, 33).reduce((sum, time, i, all) =>
    sum + (i ? AutoMovieGeometryVector3.distance(readRig.effector(plan, hoof, time), readRig.effector(plan, hoof, all[i - 1]!)) : 0), 0);
  const kept = AutoMovieGeometryVector3.distance(readRig.effector(plan, "leftHind", 1.2), readRig.effector(plan, "leftHind", 2.8));
  assert.ok(kept < 0.1, `the pivot hoof left its place by ${kept} m`);
  assert.ok(way("rightFore") > 1, `the forehand went ${way("rightFore")} m round it`);
});

/** On a straight course the pivot hoof keeps its place under the turned body. */
test.each(BODIES)("equine ride pirouette turns the body about its pivot hoof on a straight course on a %s", (animal): void => {
  for (const [side, hoof] of [["left", "leftHind"], ["right", "rightHind"]] as const) {
    const plan = ridden(animal, AutoMovieMotionEquineRide.pirouette({ ...WINDOW, side }));
    const angle: number = readRig.yaw(plan, 2);
    assert.ok(side === "left" ? angle < -10 : angle > 10, `${side}: ${angle}`);
    // The way from the trunk to the pivot hoof stands square to the course.
    for (const time of [1.3, 2, 2.7])
      assert.ok(Math.abs(under(plan, hoof, time).z) <= SITE, `${hoof} at ${time} s`);
  }
});

/** A jump folds the forelimbs and shortens the hind legs over the obstacle. */
test.each(BODIES)("equine ride jump compiles a leap over the authored obstacle on a %s", (animal): void => {
  const plan = cantering(
    animal,
    AutoMovieMotionEquineRide.jump({
      ...AutoMovieMotionEquineRide.JUMP_FORM,
      distance: 3, height: 0.8, spread: 1, clearance: 0.05, gather: 0.05, landing: 0.05,
    }),
  );
  // The obstacle stands from 3 to 4 m along the route and is 0.8 m high.
  const seen = new Set<string>();
  for (const time of readRig.times(0, plan.end, 961))
    for (const hoof of HOOVES) {
      const { y, z } = readRig.effector(plan, hoof, time);
      if (z < 3 || z > 4) continue;
      seen.add(hoof);
      assert.ok(y >= 0.8, `${hoof} at ${y} m over the obstacle at ${time} s`);
    }
  assert.equal(seen.size, 4);
  // At the height of the flight each fore hoof is folded back under its forearm.
  const middle: number = 3.5 / AutoMovieMotionEquineGait.CANTER[1]!.speed;
  for (const hoof of ["leftFore", "rightFore"])
    assert.ok(readRig.effector(plan, hoof, middle).z < readRig.link(plan, hoof + "Cannon", middle).position.z, `${hoof} is not folded back`);
  // It lands and canters on.
  assert.ok(HOOVES.some((hoof) => Math.abs(readRig.effector(plan, hoof, plan.end).y) <= SITE));
});

/** The Spanish walk swings both forelegs straight forward while the walk continues. */
test.each(BODIES)("equine ride spanishWalk compiles the straight foreleg swing on a %s", (animal): void => {
  const plain = ridden(animal);
  const plan = ridden(animal, AutoMovieMotionEquineRide.spanishWalk({ ...WINDOW, turn: -60 }));
  const times = readRig.times(1.2, 2.8, 65);
  for (const hoof of ["leftFore", "rightFore"] as const) {
    const highest = (played: readRig.IPlan): number => Math.max(...times.map((time) => readRig.effector(played, hoof, time).y));
    assert.ok(highest(plan) > highest(plain) + 0.3, hoof);
    // At the height of the swing the limb is one line from the elbow down.
    const time = times.reduce((a, b) => readRig.effector(plan, hoof, b).y > readRig.effector(plan, hoof, a).y ? b : a);
    const joints = [hoof + "Radius", hoof + "Cannon", hoof + "Pastern"].map((link) => readRig.link(plan, link, time).position);
    const line = [...joints, readRig.effector(plan, hoof, time)];
    const way = line.slice(1).reduce((sum, point, i) => sum + AutoMovieGeometryVector3.distance(point, line[i]!), 0);
    assert.ok(AutoMovieGeometryVector3.distance(line[0]!, line.at(-1)!) > 0.99 * way, `${hoof} is bent`);
  }
  // The hinds walk on as before.
  for (const hoof of ["leftHind", "rightHind"])
    assert.ok(times.every((time) => readRig.meets(readRig.effector(plan, hoof, time), readRig.effector(plain, hoof, time), SITE)), hoof);
});

/** The foreleg of the Spanish walk reaches out from the shoulder, so its elbow never closes. */
test.each(BODIES)("equine ride spanishWalk opens the elbow with the swing on a %s", (animal): void => {
  const plan = ridden(animal, AutoMovieMotionEquineRide.spanishWalk({ ...WINDOW, turn: -60 }));
  const elbow = (time: number): number => {
    const joint = readRig.link(plan, "leftForeRadius", time).position;
    const way = (link: string): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(readRig.link(plan, link, time).position, joint));
    return Math.acos(AutoMovieGeometryVector3.dot(way("leftForeHumerus"), way("leftForeCannon"))) * 180 / Math.PI;
  };
  const height = (time: number): number => readRig.effector(plan, "leftFore", time).y;
  const top = readRig.times(1.2, 2.8, 65).reduce((a, b) => height(b) > height(a) ? b : a);
  // The standing horse's elbow is bent to 133.5 degrees.
  assert.ok(elbow(top) >= 133.5 - EXACT, `the elbow is bent to ${elbow(top)} degrees`);
});

/** A sliding stop slides both hind hooves under the body to the halt. */
test.each(BODIES)("equine ride slideStop compiles the hind hoof slide on a %s", (animal): void => {
  const plan = ridden(
    animal,
    AutoMovieMotionEquineRide.slideStop({ start: 1, end: 3, entry: 0.2, advance: 0.4 }),
  );
  for (const hoof of ["leftHind", "rightHind"]) {
    const [early, late] = [1.3, 2.9].map((time) => under(plan, hoof, time)) as [IAutoMovieVector3, IAutoMovieVector3];
    assert.ok(readRig.near(early.z, late.z, SITE), `${hoof} steps under the body`);
    assert.ok(readRig.times(1.3, 2.9, 17).every((time) => Math.abs(readRig.effector(plan, hoof, time).y) <= SITE), `${hoof} leaves the ground`);
  }
  assert.ok(readRig.near(under(plan, "leftHind", 2).z, under(plan, "rightHind", 2).z, SITE), "the hinds slide apart");
  // Each stands 0.4 m ahead of where it carries the horse in the middle of a stance.
  const further = ridden(animal, AutoMovieMotionEquineRide.slideStop({ start: 1, end: 3, entry: 0.2, advance: 0.2 }));
  assert.ok(readRig.near(under(plan, "leftHind", 2).z - under(further, "leftHind", 2).z, 0.2, SITE), "the way under the body");
});

/** One hoof that loses its hold slides, and the others keep the walk's footfalls. */
test.each(BODIES)("equine ride slide slips the chosen hoof alone on a %s", (animal): void => {
  const plain = ridden(animal);
  for (const [hoof, advance] of [["leftHind", 0.2], ["rightFore", 0.15]] as const) {
    const plan = ridden(animal, AutoMovieMotionEquineRide.slide({ start: 1, end: 3, entry: 0.2, advance, effectors: [hoof] }));
    const times = readRig.times(1.3, 2.9, 33);
    assert.ok(times.every((time) => Math.abs(readRig.effector(plan, hoof, time).y) <= SITE), `${hoof} leaves the ground`);
    assert.ok(times.every((time) => readRig.near(under(plan, hoof, time).z, under(plan, hoof, 1.3).z, SITE)), `${hoof} does not slide along`);
    for (const other of HOOVES.filter((name) => name !== hoof))
      assert.ok(times.every((time) => readRig.meets(under(plan, other, time), under(plain, other, time), SITE)), `${other} steps otherwise`);
  }
});

/** A bank slide sits back and folds the hocks down the steep bank. */
test.each(BODIES)("equine ride bankSlide compiles the folded hind slide on a %s", (animal): void => {
  const plan = ridden(animal, AutoMovieMotionEquineRide.bankSlide({ ...WINDOW, advance: { share: 0.25 }, fold: 40, pitch: 20, lift: 1 }));
  const plain = ridden(animal);
  const times = readRig.times(1.3, 2.7, 57);
  assert.ok(times.every((time) => readRig.near(readRig.pitch(plan, time), 20, EXACT)), "it does not sit back");
  for (const hoof of ["leftHind", "rightHind"])
    assert.ok(times.every((time) => Math.abs(readRig.effector(plan, hoof, time).y) <= SITE), `${hoof} leaves the bank`);
  const highest = (played: readRig.IPlan): number => Math.max(...times.map((time) => readRig.effector(played, "leftFore", time).y));
  assert.ok(highest(plan) > 1.5 * highest(plain), "the fores do not step higher to steer");
});

/** A scramble bounds up the bank with the fores reaching before the hinds land. */
test.each(BODIES)("equine ride scramble compiles the bounding climb on a %s", (animal): void => {
  const plan = ridden(animal, AutoMovieMotionEquineRide.scramble({ ...WINDOW, bound: 0.8, fold: 40, lifts: { leftFore: 0.3, rightFore: 0.3, leftHind: 0.15, rightHind: 0.15 } }));
  const times = readRig.times(1.3, 2.7, 57);
  const y = (hoof: string, time: number): number => readRig.effector(plan, hoof, time).y;
  for (const time of times) {
    assert.ok(readRig.near(y("leftFore", time), y("rightFore", time), SITE), `the fores part at ${time} s`);
    assert.ok(readRig.near(y("leftHind", time), y("rightHind", time), SITE), `the hinds part at ${time} s`);
    assert.ok(y("leftFore", time) <= SITE || y("leftHind", time) <= SITE, `no pair bears at ${time} s`);
  }
  assert.ok(times.some((time) => y("leftFore", time) > 0.1) && times.some((time) => y("leftHind", time) > 0.05), "it does not bound");
});

/** Swimming strokes the diagonal limbs in a cycle with the neck raised. */
test.each(BODIES)("equine ride swim compiles the diagonal stroke figure on a %s", (animal): void => {
  const plan = ridden(
    animal,
    AutoMovieMotionEquineRide.swim({
      ...WINDOW,
      water: 1,
      immersion: 0.4,
      neck: 20,
      cycle: 1.2,
      phases: { leftFore: 0, rightHind: 0, rightFore: 0.5, leftHind: 0.5 },
      // The first slopes and diagonal timing are test inputs. Included
      // angles follow Santosuosso et al., Front Vet Sci 8:752375 and 8:761500.
      fore: [
        { flexion: -55, extension: -25, flexed: 0.135, extended: 0.73 },
        { flexion: 52.8, extension: 125.9, flexed: 0.4325, extended: 0.135 },
        { flexion: 60.9, extension: 156.7, flexed: 0.28375, extended: 0.135 },
        { flexion: 111.4, extension: 188.3, flexed: 0.73, extended: 0 },
      ],
      hind: [
        { flexion: 5, extension: 35, flexed: 0, extended: 0.8 / 1.2 },
        { flexion: 60.5, extension: 111.5, flexed: 0.3, extended: 0.86 },
        { flexion: 43.7, extension: 154.7, flexed: 0.58, extended: 0.8 },
        { flexion: 76.8, extension: 188.9, flexed: 0.36, extended: 0.86 },
      ],
    }),
  );
  // The back lies 0.4 m below the water's surface at 1 m.
  assert.ok(readRig.near(plan.pose(2).root.position.y, 1 - 0.4 - HORSE_INPUTS[animal].withersHeight, SITE));
  assert.ok(readRig.near(readRig.degrees(plan, "neck", "x", 2), -20, EXACT));
  const humerus = (side: "left" | "right", time: number) => readRig.turn(plan, side + "ForeHumerus", time);
  for (const time of [1.3, 1.6, 1.9])
    assert.ok(readRig.between(humerus("left", time), humerus("right", time + 0.6)) < EXACT, `half a cycle after ${time} s`);
  assert.ok(readRig.between(humerus("left", 1.3), humerus("right", 1.3)) > 5, "both forelegs stroke together");
});

/** Breathing swells the ribcage and breathes with the stride at the canter and gallop. */
test("equine ride breathe compiles breathing on the horse's skin", (): void => {
  const horse = walkingHorse("horse");
  const sound = playMovementRig(
    AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
    horse.model,
  );
  const breathing = playMovementRig({
    ...AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
    breath: AutoMovieMotionEquineRide.breathe({
      rest: { rate: 12, depth: 0.004 }, depth: 0.012, flare: { rate: 90, widen: 0.6 },
    }),
  }, horse.model);
  assert.equal(sound.skin, undefined);
  assert.ok(breathing.skin !== undefined, "breathing did not attach skin deformation");
  const samples = [0.5, 1, 2, 3].map((t) => breathing.skin!(t).breath);
  for (const breath of samples) {
    assert.ok(breath !== undefined);
    assert.equal(breath.ribcage, "trunk");
    assert.deepEqual(breath.nostrils, ["leftNostril", "rightNostril"]);
    assert.ok(breath.expansion > 0 && breath.expansion <= 0.004);
    assert.ok(breath.widening > 0);
  }
  assert.ok(new Set(samples.map((b) => b!.expansion)).size > 1, "breathing expansion did not vary over time");
});

/** In the canter a horse fills its chest once a stride, fullest as the left fore lands. */
test.each(BODIES)("equine ride breathe fills the chest once a stride at the canter on a %s", (animal): void => {
  for (const depth of [0.012, 0.02]) {
    const breath = AutoMovieMotionEquineRide.breathe({ rest: { rate: 12, depth: 0.004 }, depth, flare: { rate: 90, widen: 0.6 } });
    const { movement, model } = canter(animal, { breath });
    const plan = playMovementRig(movement, model);
    const lands = plan.instants.filter(({ name }) => name.startsWith("leftForeOn")).map(({ time }) => time);
    assert.ok(lands.length >= 3, `${lands.length} landings`);
    const expansion = (time: number): number => plan.skin!(time).breath!.expansion;
    for (const [i, time] of lands.slice(1).entries()) {
      assert.ok(readRig.near(expansion(time), depth, depth / 100), `${expansion(time)} m at the landing ${time}`);
      const middle: number = (time + lands[i]!) / 2;
      assert.ok(readRig.near(expansion(middle), 0, depth / 100), `${expansion(middle)} m between the landings at ${middle}`);
    }
  }
  const { movement, model } = canter(animal, { breath: AutoMovieMotionEquineRide.breathe({ rest: { rate: 12, depth: 0.004 }, depth: -0.01 }) });
  assert.equal(playMovement(movement, model).success, false);
});

/** A foal keeps its place beside the mare while walking her route. */
test("equine ride follow keeps a foal beside its mare's route", (): void => {
  const mareWalk = walkingHorse("mare", "mare");
  const mare = AutoMovieMotionLegged.move({ ...mareWalk.walk, trajectory: mareWalk.route });
  const foalWalk = walkingHorse("foal", "foal");
  // Without the absolute reading, the rows scale to the foal's height.
  const { scaling: _absolute, ...table } = foalWalk.walk.table;
  const marePlan = playMovementRig(mare, mareWalk.model);
  for (const [side, out, back] of [["left", 0.8, 1.5], ["right", 1.1, 0.4]] as const) {
    const foal = AutoMovieMotionEquineRide.follow({ ...foalWalk.walk, table, mare, side, out, back });
    const foalPlan = playMovementRig(foal, mareWalk.model, foalWalk.model);
    for (const time of [1, 3]) {
      const m = marePlan.pose(time).root.position;
      const f = foalPlan.pose(time).root.position;
      // The mare walks along +Z, so her left is +X.
      assert.ok(Math.abs(f.x - m.x - (side === "left" ? out : -out)) <= SITE, `${side} offset ${f.x - m.x}`);
      assert.ok(Math.abs(f.z - m.z + back) <= SITE, `back offset ${f.z - m.z}`);
    }
    // The foal steps at its own cadence.
    const steps = (plan: typeof marePlan): number => plan.instants.filter(({ name }) => name.startsWith("leftForeOn")).length;
    assert.ok(steps(foalPlan) > steps(marePlan), "the foal keeps the mare's step");
  }
});

/** A cutting horse stays beside its cow, watching it through the whole work. */
test("equine ride cut follows the cow at the authored offset", (): void => {
  const cowWalk = walkingAnimal(movementModel(AutoMovieArchetypeOx.create({
    ...AutoMovieArchetypeOx.REFERENCE, id: "cow",
    location: here(),
  })), "ox");
  const cow = AutoMovieMotionLegged.move({ ...cowWalk.walk, trajectory: cowWalk.route });
  const horseWalk = walkingHorse("cutter");
  const cutter = AutoMovieMotionEquineRide.cut({
    ...horseWalk.walk,
    cow,
    offset: { x: 0.7, z: 0.2 },
    delay: 0.2,
    watch: {
      target: {
        type: "world",
        transform: {
          position: { x: 0, y: 1, z: 4 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      start: 0,
      end: 6,
      ease: 0.2,
    },
  });
  const cowPlan = playMovementRig(cow, cowWalk.model);
  const cutterPlan = playMovementRig(cutter, cowWalk.model, horseWalk.model);
  // It answers the cow 0.2 s late and keeps the authored place from where it was.
  for (const time of [1, 2, 4]) {
    const c = cowPlan.pose(time - 0.2).root.position;
    const h = cutterPlan.pose(time).root.position;
    assert.ok(Math.abs(h.x - c.x - 0.7) <= SITE, `offset x ${h.x - c.x}`);
    assert.ok(Math.abs(h.z - c.z - 0.2) <= SITE, `offset z ${h.z - c.z}`);
  }
  assert.ok(readRig.aside(cutterPlan, "head", { x: 0, y: 1, z: 4 }, 1) <= 5, "it does not watch");
});

/** When the cow turns back, the horse turns with it on its own hind hooves. */
test("equine ride cut turns back on the haunches as the cow does", (): void => {
  const cowWalk = walkingAnimal(movementModel(AutoMovieArchetypeOx.create({
    ...AutoMovieArchetypeOx.REFERENCE, id: "cow", location: here(),
  })), "ox");
  const horseWalk = walkingHorse("cutter");
  const cutter = AutoMovieMotionEquineRide.cut({
    ...horseWalk.walk,
    cow: AutoMovieMotionLegged.move({
      ...cowWalk.walk,
      // The cow goes away from the horse's side and comes back.
      trajectory: { ...cowWalk.route, legs: [
        { kind: "straight", length: 3 }, { kind: "turn", radius: 1, angle: -180 }, { kind: "straight", length: 3 },
      ] },
    }),
    offset: { x: 1.2, z: 0 },
    delay: 0.2,
    watch: {
      target: { type: "world", transform: { position: { x: 0, y: 1, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      start: 0, end: 1, ease: 0.2,
    },
  });
  const plan = playMovementRig(cutter, cowWalk.model, horseWalk.model);
  assert.ok(Math.abs(readRig.yaw(plan, 1)) < EXACT && Math.abs(readRig.yaw(plan, plan.end)) > 180 - EXACT, "it does not turn back");
  const turning = readRig.times(0, plan.end, 961).filter((time) => {
    const yaw: number = Math.abs(readRig.yaw(plan, time));
    return yaw > 10 && yaw < 170;
  });
  const way = (hoof: string): number => turning.reduce((sum, time, i) =>
    sum + (i ? AutoMovieGeometryVector3.distance(readRig.effector(plan, hoof, time), readRig.effector(plan, hoof, turning[i - 1]!)) : 0), 0);
  for (const hind of ["leftHind", "rightHind"])
    for (const fore of ["leftFore", "rightFore"])
      assert.ok(way(hind) < way(fore) / 2, `${hind} goes ${way(hind)} m and ${fore} ${way(fore)} m`);
});

/** Drawing leans the horse into the collar for the authored force. */
test("equine ride draw compiles a legged movement leaning into its load", (): void => {
  const horse = walkingHorse("drafter", "harness");
  const pull = AutoMovieMotionEquineRide.draw({
    site: "leftDraft",
    // Ortiz-Laurel and Cowell (2007), PM 07 001, section 5. The pony's
    // standing loads were 2292 and 1729 N. Each row is the observed share.
    bearing: [
      { pull: 0, fore: 2453.4 / (2453.4 + 1568.6) },
      { pull: 260 / 4021, fore: 2334.8 / (2334.8 + 1737.1) },
      { pull: 490 / 4021, fore: 2286.9 / (2286.9 + 1826.4) },
      { pull: 710 / 4021, fore: 2198.8 / (2198.8 + 1997.3) },
    ],
    force: 700,
    rise: 18,
    start: 0,
    end: 8,
  });
  const plan = playMovementRig({
    ...AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
    pull,
  }, horse.model);
  const free = playMovementRig(AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }), horse.model);
  for (const time of [1, 2, 3]) {
    const [loaded, unloaded] = [plan.pose(time).root.position, free.pose(time).root.position];
    assert.ok(loaded.z - unloaded.z > SITE, `no lean into the collar at ${time} s`);
    assert.ok(readRig.link(plan, "head", time).position.y < readRig.link(free, "head", time).position.y - SITE, `no lowered head at ${time} s`);
    for (const hoof of HOOVES)
      assert.ok(readRig.meets(readRig.effector(plan, hoof, time), readRig.effector(free, hoof, time), SITE), `${hoof} at ${time} s`);
  }
});

/** A limp drops the head or pelvis by the authored degree of lameness. */
test("equine ride lame compiles a lame movement that differs from a sound walk", (): void => {
  const horse = walkingHorse("lame");
  const sound = playMovementRig(
    AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
    horse.model,
  );
  const lame = playMovementRig({
    ...AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
    lameness: AutoMovieMotionEquineRide.lame({
      limb: "leftFore", excursion: 0.024, withers: AutoMovieMotionEquineRide.WITHERS_COMPENSATION,
    }),
  }, horse.model);
  // The head stands higher at the middle of the lame foreleg's stance and lower at
  // the sound one's than a sound horse's does, by 24 mm in all.
  const raised = (hoof: string): number => {
    const after = (event: string, from: number): number =>
      sound.instants.find((instant) => instant.name.startsWith(hoof + event) && instant.time > from)!.time;
    const on: number = after("On", 1);
    const middle: number = (on + after("Off", on)) / 2;
    return readRig.link(lame, "head", middle).position.y - readRig.link(sound, "head", middle).position.y;
  };
  assert.ok(readRig.near(raised("leftFore"), 0.012, 0.001), `lame side ${raised("leftFore")}`);
  assert.ok(readRig.near(raised("rightFore"), -0.012, 0.001), `sound side ${raised("rightFore")}`);
});

/** A lame hind raises the croup over itself, the withers go the other way, and the head may nod. */
test.each(BODIES)("equine ride lame spares a hind limb of a %s", (animal): void => {
  const horse = walkingHorse("lame", animal);
  const walk = AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route });
  const sound = playMovementRig(walk, horse.model);
  for (const [side, other, excursion, nod] of [["left", "right", 0.02, 0.01], ["right", "left", 0.012, undefined]] as const) {
    const lame = playMovementRig({
      ...walk,
      lameness: AutoMovieMotionEquineRide.lame({
        limb: `${side}Hind`, excursion, withers: AutoMovieMotionEquineRide.WITHERS_COMPENSATION, ...(nod === undefined ? {} : { nod }),
      }),
    }, horse.model);
    /** How much higher a link stands than the sound horse's at the middle of a hoof's stance. */
    const raised = (link: string, hoof: string): number => {
      const after = (event: string, from: number): number =>
        sound.instants.find((instant) => instant.name.startsWith(hoof + event) && instant.time > from)!.time;
      const on: number = after("On", 1);
      const middle: number = (on + after("Off", on)) / 2;
      return readRig.link(lame, link, middle).position.y - readRig.link(sound, link, middle).position.y;
    };
    const half: number = excursion / 2;
    for (const [hoof, sign] of [[side, 1], [other, -1]] as const) {
      assert.ok(readRig.near(raised(`${side}HindFemur`, `${hoof}Hind`), sign * half, 0.001), `the croup over ${hoof}: ${raised(`${side}HindFemur`, `${hoof}Hind`)}`);
      const withers: number = raised(`${side}ForeHumerus`, `${hoof}Hind`);
      assert.ok(readRig.near(withers, sign * half * AutoMovieMotionEquineRide.WITHERS_COMPENSATION, 0.001), `the withers over ${hoof}: ${withers}`);
      assert.ok(readRig.near(raised("head", `${hoof}Fore`), sign * (nod ?? 0) / 2, 0.001), `the head over ${hoof}: ${raised("head", `${hoof}Fore`)}`);
    }
  }
  const less = AutoMovieMotionEquineRide.lame({ limb: "leftHind", excursion: -0.01, withers: 0 });
  assert.equal(playMovement({ ...walk, lameness: less }, horse.model).success, false);
});

/** A plough's share cuts the authored furrow at depth and rides out of it on its share and handle. */
test("equine ride plough cuts its furrow and rides on its share and handle outside it", (): void => {
  const site = (id: string, translation: IAutoMovieVector3) => ({
    id,
    link: "base",
    affordance: {
      id,
      kind: "hook" as const,
      frame: { translation, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
    },
  });
  const plough = movementModel(movementRig.entity("plough", [
    movementRig.bone("base", null, { x: 0, y: 0, z: 0 }, { type: "fixed" }),
  ], {
    sites: [
      site("coupling", { x: 0, y: 0.3, z: 0.8 }),
      site("share", { x: 0, y: 0, z: 0 }),
      site("rightHandle", { x: -0.4, y: 0.6, z: -1 }),
    ],
  }));
  const horse = walkingHorse("ploughHorse", "harness");
  const leader = AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route });
  const plan = playMovementRig(AutoMovieMotionEquineRide.plough({
    model: plough.reference,
    leader,
    site: "leftDraft",
    length: 2,
    furrows: [{ start: 1, end: 3, depth: 0.15, entry: 0.6 }],
  }), horse.model, plough);
  const height = (id: string, time: number): number => plan.frame("site", id, time)!.position.y;
  // At 1 m/s the share is half in after 0.3 s and at its depth after 0.6 s.
  for (const [time, depth] of [[1.3, 0.075], [1.6, 0.15], [2.9, 0.15]] as const)
    assert.ok(Math.abs(height("share", time) + depth) <= SITE, `share ${height("share", time)} at ${time} s`);
  for (const time of [0.5, 3.5])
    for (const id of ["share", "rightHandle"])
      assert.ok(Math.abs(height(id, time)) <= SITE, `${id} ${height(id, time)} at ${time} s`);
  // The chain from the horse's trace to the plough stays taut.
  const pulled = playMovementRig(leader, horse.model);
  for (const time of [0.5, 2])
    assert.ok(Math.abs(AutoMovieGeometryVector3.distance(
      pulled.frame("site", "leftDraft", time)!.position, plan.frame("site", "coupling", time)!.position,
    ) - 2) <= SITE);
});
