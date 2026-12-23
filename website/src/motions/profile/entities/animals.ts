import type { AutoMovieCompiler } from "@automovie/compiler";
import { createProfileCompiler } from "../profileCompiler";
import {
  AutoMovieArchetypeCar,
  AutoMovieArchetypeEquine,
  AutoMovieArchetypeHorse,
} from "@automovie/archetypes";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionMovement,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionCrab,
  AutoMovieMotionEquineGait,
  AutoMovieMotionFish,
  AutoMovieMotionFrog,
  AutoMovieMotionInvertebrate,
  AutoMovieMotionJellyfish,
  AutoMovieMotionLegged,
  AutoMovieMotionQuadrupedGait,
  AutoMovieMotionSnake,
  AutoMovieMotionSquid,
  AutoMovieMotionVehicle,
} from "@automovie/motions";
import {
  admitted,
  compileMovement,
  modelRef,
  origin,
  profileEntityLocation,
  type IProfileEntityPlan,
  type ProfileEntityFactory,
} from "./plan";

const window = { start: 0, end: 2, frequency: 2 };
const tripod: AutoMovieMotionInvertebrate.ITripod = {
  ...window,
  pairs: [
    { left: "L1", right: "R1" },
    { left: "L2", right: "R2" },
    { left: "L3", right: "R3" },
  ],
};
const tetrapod: AutoMovieMotionInvertebrate.ITetrapod = {
  ...window,
  pairs: [...tripod.pairs, { left: "L4", right: "R4" }],
};

const HORSE_WALK_TABLE: AutoMovieMotionQuadrupedGait.ITable =
  AutoMovieMotionQuadrupedGait.walk({
    reference: 1.6,
    scaling: "absolute",
    rows: AutoMovieMotionEquineGait.WALK,
    phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
    bob: 0,
    nod: { range: 0, timing: "support" },
    lift: { fore: 0.04, hind: 0.04 },
    fold: { fore: 45, hind: 30 },
    follow: { fore: 0.3, hind: 0.3 },
  });

/** Read both phase and stance data for a consumer scheduling foot contacts. */
function stride(
  movement: IAutoMovieMotionMovement,
  duration: number = window.end,
): IProfileEntityPlan {
  const body = compileMovement(movement).bodies[0];
  if (body === undefined) throw new Error("Movement produced no body");
  const cycle: IAutoMovieMotionCycle | undefined = body.cycles[0];
  if (cycle === undefined) throw new Error("Movement produced no stride cycle");
  return {
    duration: body.end > 0 ? body.end : duration,
    read: (t: number) => ({ phase: cycle.phase(t), feet: cycle.footfalls(t) }),
  };
}

/** One pair per segment behind a legless head, following a straight metre. */
function myriapod(): IProfileEntityPlan {
  const moved = compileMovement(
    AutoMovieMotionInvertebrate.myriapodTravel({
      path: { points: [origin.position, { x: 0, y: 0, z: 1 }], join: "straight" },
      run: [
        { time: 0, distance: 0.5 },
        { time: 2, distance: 0.75 },
      ],
      segments: [
        { id: "head", length: 0.125, pairs: [] },
        { id: "front", length: 0.125, pairs: [tripod.pairs[0]] },
        { id: "rear", length: 0.125, pairs: [tripod.pairs[1]] },
      ],
      stride: { ...window, duty: 0.75, lag: 0.875 },
    }),
  );
  const body = moved.bodies[0]!;
  const cycle = body.cycles[0]!;
  return {
    duration: window.end,
    read: (t: number) => ({
      body: body.pose(t),
      stride: { phase: cycle.phase(t), feet: cycle.footfalls(t) },
    }),
  };
}

/** Two contraction, refill and coast cycles in world space. */
function swim(kind: "pulse" | "jet"): IProfileEntityPlan {
  const timing = {
    mass: 1,
    drag: 1,
    period: 2,
    contraction: 0.25,
    refill: 0.25,
    closing: 0.4,
    start: 0,
    count: 2,
    origin: { x: 0, y: -2, z: 0 },
  };
  const movement =
    kind === "pulse"
      ? AutoMovieMotionJellyfish.pulse({
          ...timing,
          radius: 0.1,
          depth: 0.08,
          opening: 0.04,
          direction: { x: 0, y: 1, z: 0 },
        })
      : AutoMovieMotionSquid.jet({
          ...timing,
          radius: 0.07,
          depth: 0.25,
          opening: 0.025,
          direction: { x: 1, y: 0, z: 0 },
        });
  const body = compileMovement(movement).bodies[0]!;
  return {
    duration: body.end,
    read: (t: number) => body.pose(t),
  };
}

/** A level three-metre run at a steady walk. */
function straight(): IAutoMovieMotionTrajectory.ITrajectory {
  return {
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 3 }],
    cruise: 1.5,
    startSpeed: 1.5,
    endSpeed: 1.5,
  };
}

const ground = { type: "plane" as const, height: 0 };
const material = {
  spacing: 1 / 32,
  compliance: 1 / 1024000,
  depth: 0.01,
  compression: 1,
  repose: 45,
};

/** A grid-aligned four-by-six-cell contact outline in local offsets around the press. */
function patch(point: IAutoMovieVector3) {
  const step = material.spacing;
  const x = Math.round(point.x / step) * step;
  const z = Math.round(point.z / step) * step;
  return {
    x,
    z,
    outline: [
      { x: -2 * step, y: 0, z: -3 * step },
      { x: 2 * step, y: 0, z: -3 * step },
      { x: 2 * step, y: 0, z: 3 * step },
      { x: -2 * step, y: 0, z: 3 * step },
    ],
  };
}

/** Observe the first complete hoof contact throughout stance and after lift. */
function hoof(): IProfileEntityPlan {
  const horse = AutoMovieArchetypeHorse.create(
    {
      location: profileEntityLocation,
      id: "horse",
      body: AutoMovieArchetypeHorse.BODY,
      tack: "bare",
      tempo: 0,
      withersHeight: AutoMovieArchetypeEquine.JENSEN.withers,
      girth: AutoMovieArchetypeEquine.JENSEN.girth,
      mass: AutoMovieArchetypeEquine.JENSEN.mass,
      saddleBehind: 0.45,
    },
    1,
  );
  const movement = AutoMovieMotionLegged.move({
    table: HORSE_WALK_TABLE,
    model: modelRef("horse", "model"),
    ground,
    trajectory: straight(),
  });
  const body = compileMovement(movement, [horse]).bodies[0]!;
  const touchdowns = body.instants.filter(
    ({ name }) => /On\d+$/u.test(name) && !/(Diagonal|Lateral)On\d+$/u.test(name),
  );
  const stanceIndex = touchdowns.findIndex(({ time }) => time > body.start);
  const touchdown = touchdowns[stanceIndex];
  if (touchdown === undefined) throw new Error("No hoof touchdown after start");
  const effector = touchdown.name.replace(/On\d+$/u, "");
  const sole = body.frame("effector", effector, touchdown.time);
  if (sole === null) throw new Error("Missing hoof effector frame");
  const { x, z, outline } = patch(sole.position);
  const imprinted = compileMovement(
    AutoMovieMotionLegged.imprint({
      source: movement,
      material,
      contacts: [{ stance: stanceIndex, load: 120, outline }],
    }),
    [horse],
  );
  if (imprinted.surface === undefined) throw new Error("Missing imprint surface");
  return {
    duration: body.end,
    read: (t: number) => imprinted.surface!.at(t)(x, z).height,
  };
}

/** One section under each wheel after the sedan has started moving. */
function tyres(): IProfileEntityPlan {
  const car = AutoMovieArchetypeCar.create(
    {
      location: profileEntityLocation,
      id: "car",
      kind: "sedan",
      model: "corolla",
      drive: "left",
      steeringDiameter: 0.37,
      steeringAngle: 22,
      pedalTravel: 0.05,
      bonnetSwing: 52,
      recline: 28,
      bumpTravel: 0.075,
      droopTravel: 0.08,
      seatHeight: 0.28,
      pedalPlane: 60,
      seatAft: 0.85,
      hipAboveSeat: 0.0975,
      frontOverhang: 0.9,
      steeringRatio: 16,
      lockTurns: 2.4,
      bootSwing: 90,
      wheelDiameter: 0.632,
      height: 1.445,
      mass: 1360,
    },
    1,
  );
  const compiler: AutoMovieCompiler = createProfileCompiler();
  let wheelLinks: readonly string[];
  try {
    const gear = admitted(compiler.model.product(car, { type: "runningGear" }));
    if (gear.type !== "ackermann" && gear.type !== "differential")
      throw new Error("Expected wheeled running gear for sedan");
    wheelLinks = gear.wheels.map(({ spin }) => spin);
  } finally {
    compiler.close();
  }
  const drive = AutoMovieMotionVehicle.drive({
    model: modelRef("car", "model"),
    trajectory: straight(),
  });
  const body = compileMovement(drive, [car]).bodies[0]!;
  const start = 0.5;
  const marks = wheelLinks.map((wheel) => {
    const frame = body.frame("link", wheel, start);
    if (frame === null) throw new Error(`Missing wheel link ${wheel}`);
    return { wheel, ...patch(frame.position) };
  });
  const imprinted = compileMovement(
    AutoMovieMotionVehicle.imprint({
      source: drive,
      material,
      contacts: marks.map(({ wheel, outline }) => ({
        wheel,
        outline,
        start,
        end: 0.625,
        load: 240,
      })),
    }),
    [car],
  );
  if (imprinted.surface === undefined) throw new Error("Missing road imprint surface");
  return {
    duration: body.end,
    read(t: number): number[] {
      const road = imprinted.surface!.at(t);
      return marks.map(({ x, z }) => road(x, z).height);
    },
  };
}

/** Unbound waves, gait clocks, whole-body motion and surface responses. */
export const animalFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionFish.bodyTail": () => {
    const body = compileMovement(
      AutoMovieMotionFish.bodyTail({
        links: [0.125, 0.125, 0.25, 0.25, 0.25],
        wavelength: 1,
        frequency: 2,
        phase: 0.5625,
        amplitudes: [0, 0.0075, 0.015, 0.03, 0.045, 0.06],
      }),
    ).bodies[0]!;
    return { duration: 2, read: (t: number) => body.pose(t) };
  },
  "AutoMovieMotionJellyfish.pulse": () => swim("pulse"),
  "AutoMovieMotionSnake.serpentine": () => {
    const body = compileMovement(
      AutoMovieMotionSnake.serpentine({
        links: [0.15, 0.15, 0.15],
        wavelength: 0.9,
        frequency: 2,
        winding: 32,
        phase: 0.625,
      }),
    ).bodies[0]!;
    return { duration: 2, read: (t: number) => body.pose(t) };
  },
  "AutoMovieMotionSquid.jet": () => swim("jet"),
  "AutoMovieMotionCrab.alternatingTetrapod": () =>
    stride(
      AutoMovieMotionCrab.alternatingTetrapod({
        ...tetrapod,
        duty: 0.5,
      }),
    ),
  "AutoMovieMotionCrab.metachronal": () =>
    stride(
      AutoMovieMotionCrab.metachronal({
        ...tetrapod,
        duty: 0.75,
        lag: 0.125,
        opposition: 0.375,
      }),
    ),
  "AutoMovieMotionFrog.hop": () => {
    const body = compileMovement(
      AutoMovieMotionFrog.hop({
        mass: 0.1,
        stiffness: 100,
        leg: 0.12,
        apex: 0.08,
        distance: 0,
        count: 2,
        origin: origin.position,
      }),
    ).bodies[0]!;
    return { duration: body.end, read: (t: number) => body.pose(t) };
  },
  "AutoMovieMotionInvertebrate.insectTripod": () =>
    stride(AutoMovieMotionInvertebrate.insectTripod(tripod)),
  "AutoMovieMotionInvertebrate.myriapodTravel": myriapod,
  "AutoMovieMotionInvertebrate.spiderTetrapod": () =>
    stride(AutoMovieMotionInvertebrate.spiderTetrapod(tetrapod)),
  "AutoMovieMotionInvertebrate.wormUndulation": () => {
    const body = compileMovement(
      AutoMovieMotionInvertebrate.wormUndulation({
        links: [0.00015, 0.00015, 0.00015],
        wavelength: 0.0009,
        frequency: 2,
        winding: 32,
        phase: 0.625,
      }),
    ).bodies[0]!;
    return { duration: 2, read: (t: number) => body.pose(t) };
  },
  "AutoMovieMotionLegged.imprint": hoof,
  "AutoMovieMotionLegged.plan": () =>
    stride(
      AutoMovieMotionLegged.plan({
        table: HORSE_WALK_TABLE,
        trajectory: straight(),
        body: { withers: HORSE_WALK_TABLE.reference, hip: 0.85, mass: 400 },
      }),
    ),
  "AutoMovieMotionVehicle.imprint": tyres,
};
