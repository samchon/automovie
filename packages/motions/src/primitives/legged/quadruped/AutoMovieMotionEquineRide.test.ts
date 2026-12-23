import { AutoMovieArchetypeHorse, AutoMovieArchetypeOx } from "@automovie/archetypes";
import type {
  IAutoMovieMotionLeggedFigure,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { movementModel, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { HORSE_INPUTS } from "../../../internal/test/motions/horseInputs";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { walkingTable } from "../../../internal/test/motions/walkingTable";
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
  const tolerance: number = 0.005;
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
  return playMovementRig(movement, horse.model);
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
    AutoMovieMotionEquineRide.jump({
      ...AutoMovieMotionEquineRide.JUMP_FORM,
      distance: 3, height: 0.8, spread: 1, clearance: 0.05, gather: 0.05, landing: 0.05,
    }),
  );
  assert.ok(plan.end > plan.start);
});

/** The Spanish walk swings both forelegs straight forward while the walk continues. */
test("equine ride spanishWalk compiles the straight foreleg swing", (): void => {
  const plan = ridden(AutoMovieMotionEquineRide.spanishWalk({ ...WINDOW, turn: -60 }));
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
  const plan = ridden(AutoMovieMotionEquineRide.bankSlide({ ...WINDOW, advance: { share: 0.25 }, fold: 40, pitch: 20, lift: 1 }));
  assert.ok(plan.end > plan.start);
});

/** A scramble bounds up the bank with the fores reaching before the hinds land. */
test("equine ride scramble compiles the bounding climb", (): void => {
  const plan = ridden(AutoMovieMotionEquineRide.scramble({ ...WINDOW, bound: 0.8, fold: 40, lifts: { leftFore: 0.3, rightFore: 0.3, leftHind: 0.15, rightHind: 0.15 } }));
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
  assert.ok(plan.end > plan.start);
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
  assert.ok(breathing.end > breathing.start);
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

/** A foal keeps its place beside the mare while walking her route. */
test("equine ride follow keeps a foal beside its mare's route", (): void => {
  const mareWalk = walkingHorse("mare", "mare");
  const mare = AutoMovieMotionLegged.move({ ...mareWalk.walk, trajectory: mareWalk.route });
  const foalWalk = walkingHorse("foal", "foal");
  const foal = AutoMovieMotionEquineRide.follow({
    ...foalWalk.walk,
    mare,
    side: "left",
    out: 0.8,
    back: 1.5,
  });
  const marePlan = playMovementRig(mare, mareWalk.model);
  const foalPlan = playMovementRig(foal, mareWalk.model, foalWalk.model);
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
  const cowWalk = walkingAnimal(movementModel(AutoMovieArchetypeOx.create({
    ...AutoMovieArchetypeOx.REFERENCE, id: "cow", tempo: 0,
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
  const c = cowPlan.pose(1).root.position;
  const h = cutterPlan.pose(1).root.position;
  assert.ok(Math.abs(h.x - c.x - 0.7) <= 0.6, `offset x ${h.x - c.x}`);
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
  assert.ok(plan.end > plan.start);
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
    model: movementModel(plough).reference,
    leader: AutoMovieMotionLegged.plan({
      table: walkingTable("horse"),
      body: { withers: 1.6, hip: 0.9, mass: 600 },
      trajectory: walkingHorse("lead").route,
    }),
    site: "collar",
    length: 2,
    furrows: [{ start: 1, end: 2, depth: 0.15, entry: 0.6 }],
  });
  assert.equal(drawn.type, "drawn");
  assert.equal(drawn.works?.length, 1);
  assert.equal(drawn.works?.[0]?.entry, 0.6);
});
