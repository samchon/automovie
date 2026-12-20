import {
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionTrajectoryPlanner,
} from "@automovie/core";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeHorse } from "@automovie/archetypes";

import type {
  AutoMovieQuadrupedLink,
  IAutoMovieEntity,
  IAutoMovieMotionLeggedFigure,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionEquineRide } from "./AutoMovieMotionEquineRide";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";
import { AutoMovieMotionQuadrupedGait } from "./AutoMovieMotionQuadrupedGait";

/** One horse walking a straight road north, at its table's walking speed. */
function walkingHorse(id: string) {
  const model = requireArchetypeFixture(AutoMovieArchetypeHorse.create(undefined, 3));
  const entity: IAutoMovieEntity<AutoMovieQuadrupedLink> = {
    ...(AutoMovieCoreEntity.fromModel(model) as IAutoMovieEntity<AutoMovieQuadrupedLink>),
    id,
  };
  const rest = AutoMovieCoreEntity.prepare(entity).pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    links: {},
    travels: {},
  });
  const table = AutoMovieMotionQuadrupedGait.TABLES.horse;
  const speed: number = table.gaits.walk!.rows[0]!.speed;
  const route: IAutoMovieMotionTrajectory.IResult = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 12 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!route.success) assert.fail(route.errors[0]!.reason);
  return {
    speed,
    route: route.value,
    walk: {
      table,
      body: {
        withers: model.dimensions.withersHeight!,
        hip: rest.links.leftHindFemur.position.y,
        mass: model.properties.mass,
      },
      entity,
    },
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
  const aheads: readonly number[] = [0, 0, 0, 0.2];
  const team = AutoMovieMotionEquineRide.team({
    pole,
    hitch: "fourInHand",
    spacing,
    length,
    horses: aheads.map((ahead, index) => ({
      ...walkingHorse(`horse-${index}`).walk,
      ahead,
    })),
  });
  assert.equal(team.length, 4);

  const plans = team.map((movement) => playMovementRig(movement));
  const at = (time: number): IAutoMovieVector3[] =>
    plans.map((plan) => plan.pose(time).root.position);
  const [wheelLeft, wheelRight, leadLeft, leadRight] = at(1) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  const tolerance: number = AutoMovieCoreFilmTolerance.SITE;
  const near = (actual: number, expected: number, what: string): void =>
    assert.ok(Math.abs(actual - expected) <= tolerance, `${what}: ${actual}, not ${expected}`);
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

function ridden(figure?: IAutoMovieMotionLeggedFigure) {
  const horse = walkingHorse("horse");
  const movement = AutoMovieMotionLegged.move({
    ...horse.walk,
    trajectory: horse.route,
    ...(figure === undefined ? {} : { figures: [figure] }),
  });
  return playMovementRig(movement);
}

/** Leg-yield and shoulder-in turn the body on its two tracks while walking. */
test("equine ride twoTrack compiles the angled body through its window", (): void => {
  const plan = ridden(AutoMovieMotionEquineRide.twoTrack({ ...WINDOW, toward: "left", angle: 15 }));
  assert.ok(plan.end > plan.start);
});

/** Shoulder-in brings the forehand in until the inside hind steps in the outside fore's track. */
test("equine ride shoulderIn compiles the shoulder-in facing figure", (): void => {
  const plan = ridden(AutoMovieMotionEquineRide.shoulderIn({ ...WINDOW, side: "left" }));
  assert.ok(plan.end > plan.start);
});

/** A pirouette turns the forehand around the inside hind hoof. */
test("equine ride pirouette compiles its pivot figure on the gait", (): void => {
  const plan = ridden(AutoMovieMotionEquineRide.pirouette({ ...WINDOW, side: "left" }));
  assert.ok(plan.end > plan.start);
});

/** A jump folds the forelimbs and shortens the hind legs over the obstacle. */
test("equine ride jump compiles a leap over the authored obstacle", (): void => {
  const plan = ridden(
    AutoMovieMotionEquineRide.jump({ distance: 3, height: 0.8, spread: 1, clearance: 0.05 }),
  );
  assert.ok(plan.end > plan.start);
});

/** The Spanish walk swings both forelegs straight forward while the walk continues. */
test("equine ride spanishWalk compiles the straight foreleg swing", (): void => {
  const plan = ridden(AutoMovieMotionEquineRide.spanishWalk(WINDOW));
  assert.ok(plan.end > plan.start);
});

/** A sliding stop slides both hind hooves under the body to the halt. */
test("equine ride slideStop compiles the hind hoof slide", (): void => {
  const plan = ridden(
    AutoMovieMotionEquineRide.slideStop({ start: 1, end: 3, entry: 0.2, advance: 0.4 }),
  );
  assert.ok(plan.end > plan.start);
});

/** A bank slide sits back and folds the hocks down the steep bank. */
test("equine ride bankSlide compiles the folded hind slide", (): void => {
  const plan = ridden(AutoMovieMotionEquineRide.bankSlide(WINDOW));
  assert.ok(plan.end > plan.start);
});

/** A scramble bounds up the bank with the fores reaching before the hinds land. */
test("equine ride scramble compiles the bounding climb", (): void => {
  const plan = ridden(AutoMovieMotionEquineRide.scramble({ ...WINDOW, bound: 0.8 }));
  assert.ok(plan.end > plan.start);
});

/** Swimming strokes the diagonal limbs in a cycle with the neck raised. */
test("equine ride swim compiles the diagonal stroke figure", (): void => {
  const plan = ridden(
    AutoMovieMotionEquineRide.swim({
      ...WINDOW,
      water: 1,
      immersion: 0.4,
      neck: 20,
      cycle: 1.2,
    }),
  );
  assert.ok(plan.end > plan.start);
});

/** Breathing swells the ribcage and breathes with the stride at the canter and gallop. */
test("equine ride breathe compiles breathing that changes the horse's pose", (): void => {
  const horse = walkingHorse("horse");
  const sound = playMovementRig(
    AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
  );
  const breathing = playMovementRig({
    ...AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
    breath: AutoMovieMotionEquineRide.breathe(),
  });
  assert.ok(breathing.end > breathing.start);
  let differs: boolean = false;
  for (const t of [0.5, 1, 2, 3]) {
    if (JSON.stringify(sound.pose(t)) !== JSON.stringify(breathing.pose(t))) differs = true;
  }
  assert.ok(differs, "breathing did not change the horse's pose");
});

/** A foal keeps its place beside the mare while walking her route. */
test("equine ride follow keeps a foal beside its mare's route", (): void => {
  const mareWalk = walkingHorse("mare");
  const mare = AutoMovieMotionLegged.move({ ...mareWalk.walk, trajectory: mareWalk.route });
  const foalWalk = walkingHorse("foal");
  const foal = AutoMovieMotionEquineRide.follow({
    ...foalWalk.walk,
    mare,
    side: "left",
    out: 0.8,
    back: 1.5,
  });
  const marePlan = playMovementRig(mare);
  const foalPlan = playMovementRig(foal);
  const at = (t: number) => {
    const m = marePlan.pose(t).root.position;
    const f = foalPlan.pose(t).root.position;
    return { x: f.x - m.x, z: f.z - m.z };
  };
  const offset = at(1);
  assert.ok(Math.abs(offset.x - 0.8) <= 0.25, `side offset ${offset.x}`);
  assert.ok(Math.abs(offset.z + 1.5) <= 0.4, `back offset ${offset.z}`);
});

/** A cutting horse stays beside its cow, watching it through the whole work. */
test("equine ride cut follows the cow at the authored offset", (): void => {
  const cowWalk = walkingHorse("cow");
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
  const cowPlan = playMovementRig(cow);
  const cutterPlan = playMovementRig(cutter);
  const c = cowPlan.pose(1).root.position;
  const h = cutterPlan.pose(1).root.position;
  assert.ok(Math.abs(h.x - c.x - 0.7) <= 0.6, `offset x ${h.x - c.x}`);
});

/** Drawing leans the horse into the collar for the authored force. */
test("equine ride draw compiles a legged movement leaning into its load", (): void => {
  const horse = walkingHorse("drafter");
  const pull = AutoMovieMotionEquineRide.draw({
    site: horse.walk.entity.sites[0]?.id ?? "collar",
    force: 700,
    rise: 18,
    start: 0,
    end: 8,
  });
  const plan = playMovementRig({
    ...AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
    pull,
  });
  assert.ok(plan.end > plan.start);
});

/** A limp drops the head or pelvis by the authored degree of lameness. */
test("equine ride lame compiles a lame movement that differs from a sound walk", (): void => {
  const horse = walkingHorse("lame");
  const sound = playMovementRig(
    AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
  );
  const lame = playMovementRig({
    ...AutoMovieMotionLegged.move({ ...horse.walk, trajectory: horse.route }),
    lameness: AutoMovieMotionEquineRide.lame({ limb: "leftFore", degree: "moderate" }),
  });
  assert.ok(lame.end > lame.start);
  let differs: boolean = false;
  for (const t of [0.5, 1, 1.5, 2, 2.5]) {
    if (JSON.stringify(sound.pose(t).links) !== JSON.stringify(lame.pose(t).links)) differs = true;
  }
  assert.ok(differs, "the lame movement keeps the sound pose");
});

/** A plough's share cuts the authored furrows at depth and rests on its share and handle. */
test("equine ride plough declares its furrows as drawn work", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const site = (id: string) => ({
    id,
    link: "base",
    affordance: {
      id,
      kind: "hook" as const,
      frame: { translation: zero, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
    },
  });
  const plough = movementRig.entity("plough", [
    movementRig.bone("base", null, zero, { type: "fixed" }),
  ], {
    sites: [site("coupling"), site("share"), site("rightHandle")],
  });
  const drawn = AutoMovieMotionEquineRide.plough({
    entity: plough,
    leader: AutoMovieMotionLegged.plan({
      table: AutoMovieMotionQuadrupedGait.TABLES.horse,
      body: { withers: 1.6, hip: 0.9, mass: 600 },
      trajectory: walkingHorse("lead").route,
    }),
    site: "collar",
    length: 2,
    furrows: [{ start: 1, end: 2, depth: 0.15 }],
  });
  assert.equal(drawn.type, "drawn");
  assert.equal(drawn.works?.length, 1);
  assert.ok(drawn.works?.[0]?.entry === 2 * 0.3048);
});
