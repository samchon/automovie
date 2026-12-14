import {
  AutoMovieArchetypeCar,
  AutoMovieArchetypeEquineGait,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import { AutoMovieEngineEntity, AutoMovieEngineMotionPath, AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieMotionCycle, IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionCrab,
  AutoMovieMotionFish,
  AutoMovieMotionFrog,
  AutoMovieMotionInvertebrate,
  AutoMovieMotionJellyfish,
  AutoMovieMotionLegged,
  AutoMovieMotionSnake,
  AutoMovieMotionSquid,
  AutoMovieMotionVehicle,
} from "@automovie/motions";
import { admitted, origin, type IProfileEntityPlan, type ProfileEntityFactory } from "./plan";

const window = { start: 0, end: 2, frequency: 2 };
const tripod: AutoMovieMotionInvertebrate.ITripod = {
  ...window, pairs: [{ left: "L1", right: "R1" }, { left: "L2", right: "R2" }, { left: "L3", right: "R3" }],
};
const tetrapod: AutoMovieMotionInvertebrate.ITetrapod = {
  ...window, pairs: [...tripod.pairs, { left: "L4", right: "R4" }],
};

/** Read both phase and stance data for a consumer scheduling foot contacts. */
function stride(cycle: IAutoMovieMotionCycle, duration: number = window.end): IProfileEntityPlan {
  return { duration, read: (t: number) => ({ phase: cycle.phase(t), feet: cycle.footfalls(t) }) };
}

/** One pair per segment behind a legless head, following a straight metre. */
function myriapod(): IProfileEntityPlan {
  const plan = admitted(AutoMovieMotionInvertebrate.myriapodTravel({
    path: admitted(AutoMovieEngineMotionPath.prepare({
      points: [origin.position, { x: 0, y: 0, z: 1 }], join: "straight",
    })),
    head: (t: number): number => 0.5 + t / 8,
    segments: [
      { link: "head", length: 0.125, pairs: [] },
      { link: "front", length: 0.125, pairs: [tripod.pairs[0]] },
      { link: "rear", length: 0.125, pairs: [tripod.pairs[1]] },
    ],
    stride: { ...window, duty: 0.75, lag: 0.875 },
  }));
  const feet = stride(plan.stride);
  return { duration: feet.duration, read: (t: number) => ({ body: plan.body.at(t), stride: feet.read(t) }) };
}

/** Two contraction, refill and coast cycles in world space. */
function swim(kind: "pulse" | "jet"): IProfileEntityPlan {
  const timing = {
    mass: 1, drag: 1, period: 2, contraction: 0.25, refill: 0.25, closing: 0.4,
    start: 0, count: 2, origin: { x: 0, y: -2, z: 0 },
  };
  const plan = kind === "pulse"
    ? admitted(AutoMovieMotionJellyfish.pulse({
      ...timing, radius: 0.1, depth: 0.08, opening: 0.04, direction: { x: 0, y: 1, z: 0 },
    }))
    : admitted(AutoMovieMotionSquid.jet({
      ...timing, radius: 0.07, depth: 0.25, opening: 0.025, direction: { x: 1, y: 0, z: 0 },
    }));
  return { duration: plan.end, read: (t: number) => ({ body: plan.at(t), closing: plan.closing(t) }) };
}

/** A level three-metre run at a steady walk. */
function straight() {
  return admitted(AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 3 }],
    cruise: 1.5, startSpeed: 1.5, endSpeed: 1.5,
  }));
}

const ground = { height: (): number => 0 };
const material = { spacing: 1 / 32, compliance: 1 / 1024000, depth: 0.01, compression: 1, repose: 45 };

/** A grid-aligned four-by-six-cell contact around the displayed sole or tread. */
function patch(point: IAutoMovieVector3) {
  const step = material.spacing;
  const x = Math.round(point.x / step) * step;
  const z = Math.round(point.z / step) * step;
  return {
    x, z,
    outline: [
      { x: x - 2 * step, y: 0, z: z - 3 * step },
      { x: x + 2 * step, y: 0, z: z - 3 * step },
      { x: x + 2 * step, y: 0, z: z + 3 * step },
      { x: x - 2 * step, y: 0, z: z + 3 * step },
    ],
  };
}

/** Observe the first complete hoof contact throughout stance and after lift. */
function hoof(): IProfileEntityPlan {
  const horse = admitted(AutoMovieArchetypeHorse.create({}, 1));
  const entity = AutoMovieArchetypeQuadrupedEntity.of(horse);
  const movement = admitted(AutoMovieMotionLegged.move({
    table: AutoMovieArchetypeEquineGait.TABLE, entity, ground, trajectory: straight(),
    body: { withers: horse.dimensions.withersHeight!, hip: 0.98, mass: 500 },
  }));
  const { plan, footfalls } = movement;
  const stance = footfalls.stances.findIndex(({ start, end }) => plan.start < start && start < end && end < plan.end);
  const contact = footfalls.stances[stance];
  if (!contact) throw new Error("No complete hoof contact");
  const sole = AutoMovieEngineEntity.prepare(entity).pose(plan.pose(contact.start)).effectors[contact.effector]!;
  const { x, z, outline } = patch(sole.position);
  const surface = admitted(AutoMovieMotionLegged.imprint({
    movement, ground, material, contacts: [{ stance, load: 120, outline }],
  }));
  return { duration: plan.end, read: (t: number) => surface.at(t).height(x, z) };
}

/** One section under each wheel after the sedan has started moving. */
function tyres(): IProfileEntityPlan {
  const car = admitted(AutoMovieArchetypeCar.create({ kind: "sedan" }));
  const vehicle = AutoMovieArchetypeCar.vehicle(car);
  const entity = AutoMovieEngineEntity.fromModel(car);
  const plan = admitted(AutoMovieMotionVehicle.drive({ entity, vehicle, trajectory: straight() }));
  const start = 0.5;
  const wheels = vehicle.wheels.map(({ spin }) => spin);
  const links = AutoMovieEngineEntity.prepare(entity).links!(wheels)(plan.pose(start));
  const marks = vehicle.wheels.map(({ spin }) => ({ wheel: spin, ...patch(links[spin]!.position) }));
  const surface = admitted(AutoMovieMotionVehicle.imprint({
    vehicle, plan, ground, material,
    contacts: marks.map(({ wheel, outline }) => ({ wheel, outline, start, end: 0.625, load: 240 })),
  }));
  return {
    duration: plan.end,
    read(t: number): number[] {
      const road = surface.at(t);
      return marks.map(({ x, z }) => road.height(x, z));
    },
  };
}

/** Unbound waves, gait clocks, whole-body motion and surface responses. */
export const animalFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionFish.bodyTail": () => ({
    duration: 2,
    read: admitted(AutoMovieMotionFish.bodyTail({
      links: [0.125, 0.125, 0.25, 0.25, 0.25], wavelength: 1, frequency: 2, phase: 0.5625,
      amplitude: (distance: number): number => 0.06 * distance,
    })).at,
  }),
  "AutoMovieMotionJellyfish.pulse": () => swim("pulse"),
  "AutoMovieMotionSnake.serpentine": () => ({
    duration: 2,
    read: admitted(AutoMovieMotionSnake.serpentine({
      links: [0.15, 0.15, 0.15], wavelength: 0.9, frequency: 2, winding: 32, phase: 0.625,
    })).at,
  }),
  "AutoMovieMotionSquid.jet": () => swim("jet"),
  "AutoMovieMotionCrab.alternatingTetrapod": () => stride(admitted(AutoMovieMotionCrab.alternatingTetrapod({
    ...tetrapod, duty: 0.5,
  }))),
  "AutoMovieMotionCrab.metachronal": () => stride(admitted(AutoMovieMotionCrab.metachronal({
    ...tetrapod, duty: 0.75, lag: 0.125, opposition: 0.375,
  }))),
  "AutoMovieMotionFrog.hop": () => {
    const plan = admitted(AutoMovieMotionFrog.hop({
      mass: 0.1, stiffness: 100, leg: 0.12, apex: 0.08, distance: 0, count: 2, origin: origin.position,
    }));
    return { duration: plan.end, read: (t: number) => ({ body: plan.at(t), leg: plan.leg(t) }) };
  },
  "AutoMovieMotionInvertebrate.insectTripod": () => stride(admitted(AutoMovieMotionInvertebrate.insectTripod(tripod))),
  "AutoMovieMotionInvertebrate.myriapodTravel": myriapod,
  "AutoMovieMotionInvertebrate.spiderTetrapod": () => stride(admitted(AutoMovieMotionInvertebrate.spiderTetrapod(tetrapod))),
  "AutoMovieMotionInvertebrate.wormUndulation": () => ({
    duration: 2,
    read: admitted(AutoMovieMotionInvertebrate.wormUndulation({
      links: [0.00015, 0.00015, 0.00015], wavelength: 0.0009, frequency: 2, winding: 32, phase: 0.625,
    })).at,
  }),
  "AutoMovieMotionLegged.imprint": hoof,
  "AutoMovieMotionLegged.plan": () => {
    const trajectory = straight();
    const plan = admitted(AutoMovieMotionLegged.plan({
      table: AutoMovieArchetypeEquineGait.TABLE, trajectory,
      body: { withers: AutoMovieArchetypeEquineGait.REFERENCE, hip: 0.85, mass: 400 },
    }));
    return stride(plan.cycle, trajectory.end);
  },
  "AutoMovieMotionVehicle.imprint": tyres,
};
