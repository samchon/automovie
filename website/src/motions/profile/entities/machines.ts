import type { AutoMovieCompiler } from "@automovie/compiler";
import { createProfileCompiler } from "../profileCompiler";
import {
  AutoMovieArchetypeCannon,
  AutoMovieArchetypeRowboat,
  AutoMovieArchetypeStageRoundProp,
  AutoMovieArchetypeStageStoneProp,
  AutoMovieArchetypeTrebuchet,
} from "@automovie/archetypes";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieJoint,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionMovementEntity,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionCannon,
  AutoMovieMotionFixture,
  AutoMovieMotionMachine,
  AutoMovieMotionRail,
  AutoMovieMotionRotorcraft,
  AutoMovieMotionRowing,
  AutoMovieMotionSiege,
} from "@automovie/motions";
import {
  admitted,
  compileMovement,
  modelRef,
  origin,
  posed,
  profileEntityLocation,
  rest,
  suppliedRig,
  type IProfileEntityPlan,
  type ProfileEntityFactory,
} from "./plan";

const xAxis = { x: 1, y: 0, z: 0 };
const yAxis = { x: 0, y: 1, z: 0 };
const zAxis = { x: 0, y: 0, z: 1 };

/** A free slide, with travel in metres. */
function slide(axis: IAutoMovieVector3, max: number): IAutoMovieJoint {
  return { type: "prismatic", axis, limit: { type: "range", min: 0, max } };
}

/** Shaft with a free angle in degrees. */
function shaft(axis: IAutoMovieVector3): IAutoMovieArticulatedRig.IBone<string> {
  return { bone: "shaft", parent: "base", rest: rest(), joint: { type: "continuous", axis } };
}

/** Mount the occupied seat below the pivot so its world path is observed. */
function pendulum(id: string, length: number) {
  const root = suppliedRig(
    id,
    {
      bone: "hanger",
      parent: "base",
      rest: rest({ x: 0, y: length + 0.5, z: 0 }),
      joint: { type: "revolute", axis: { x: -1, y: 0, z: 0 }, limit: { type: "range", min: -90, max: 90 } },
    },
    {
      bone: "seat",
      parent: "hanger",
      rest: rest({ x: 0, y: -length, z: 0 }),
      joint: { type: "fixed" },
    },
  );
  return {
    root,
    props: {
      model: modelRef(id, "supplied-model"),
      placement: origin,
      hanger: "hanger",
      length,
      limit: 90,
      start: 12,
      epoch: 0,
      halves: 4,
    },
  };
}

/** Two gantry sizes with an approach, lift, traverse, set-down and retreat. */
function handle(kind: "crane" | "pickAndPlace", span: number): IProfileEntityPlan {
  const machineRoot = suppliedRig(
    kind,
    { bone: "trolley", parent: "base", rest: rest(), joint: slide(xAxis, span) },
    { bone: "hoist", parent: "trolley", rest: rest(), joint: slide(yAxis, 2) },
  );
  const parcelRoot = suppliedRig("parcel");
  const moved = compileMovement(
    AutoMovieMotionMachine.pickAndPlace({
      model: modelRef(kind, "supplied-model"),
      placement: origin,
      load: modelRef("parcel", "supplied-model"),
      holder: "hoist",
      loadPlacement: { ...origin, position: { x: 0, y: 1, z: 0 } },
      start: 0,
      approach: { end: 1, moves: [{ link: "hoist", from: 2, to: 1 }] },
      carry: [
        { end: 2, moves: [{ link: "hoist", from: 1, to: 2 }] },
        { end: 3, moves: [{ link: "trolley", from: 0, to: span }] },
        { end: 4, moves: [{ link: "hoist", from: 2, to: 1 }] },
      ],
      retreat: { end: 5, moves: [{ link: "hoist", from: 1, to: 2 }] },
    }),
    [machineRoot, parcelRoot],
  );
  const machine = moved.bodies[0]!;
  const load = moved.bodies[1] ?? machine;
  return {
    duration: machine.end,
    read: (t: number) => ({
      carrier: machine.frame("link", "hoist", t),
      load: load.pose(t).root,
    }),
  };
}

/** All four motor positions also define the joints that carry the rotors. */
function flight(): IProfileEntityPlan {
  const rotors: AutoMovieMotionRotorcraft.ICourse["rotors"] = [
    { link: "rear", position: { x: 0, y: 0, z: -1 }, spin: "clockwise", thrust: 10, moment: 1, speed: 2 },
    { link: "right", position: xAxis, spin: "counterclockwise", thrust: 10, moment: 1, speed: 2 },
    { link: "front", position: zAxis, spin: "clockwise", thrust: 10, moment: 1, speed: 2 },
    { link: "left", position: { x: -1, y: 0, z: 0 }, spin: "counterclockwise", thrust: 10, moment: 1, speed: 2 },
  ];
  const quad = suppliedRig(
    "quadrotor",
    ...rotors.map(({ link, position }): IAutoMovieArticulatedRig.IBone<string> => ({
      bone: link,
      parent: "base",
      rest: rest(position),
      joint: { type: "continuous", axis: yAxis },
    })),
  );
  return posed(
    AutoMovieMotionRotorcraft.flight({
      model: modelRef("quadrotor", "supplied-model"),
      start: 0,
      course: {
        waypoints: [
          { time: 0, position: { x: 0, y: 3, z: 0 }, velocity: origin.position },
          { time: 1, position: { x: 0, y: 4, z: 0 } },
          { time: 2, position: { x: 0, y: 7, z: 0 }, velocity: { x: 0, y: 4, z: 0 } },
        ],
        mass: 4,
        inertia: { x: 1, y: 1, z: 1 },
        tilt: 30,
        rotors,
      },
    }),
    [quad],
  );
}

/** A level moving walkway, with a tread and its rail moving along a closed path. */
function conveyor(): IProfileEntityPlan {
  const walkway = suppliedRig("walkway", {
    bone: "belt",
    parent: "base",
    rest: rest(),
    joint: slide(zAxis, Infinity),
  });
  const body = compileMovement(
    AutoMovieMotionFixture.conveyor({
      model: modelRef("walkway", "supplied-model"),
      placement: origin,
      band: "belt",
      incline: 0,
      pitch: 0.4,
      speed: 0.5,
      direction: 1,
      epoch: 0,
      ratings: [{ incline: 0, speed: 0.75 }],
      rails: [{ name: "left", offset: 0.6, height: 0.9 }],
      path: [origin.position, { x: 0, y: 0, z: 5 }, { x: 0, y: -0.4, z: 5 }, { x: 0, y: -0.4, z: 0 }],
    }),
    [walkway],
  ).bodies[0]!;
  return {
    duration: 6,
    read: (t: number) => ({
      belt: body.pose(t).travels.belt,
      tread: body.cycles[0]?.phase(t) ?? 0,
    }),
  };
}

const stroke = { start: 0, from: 0, to: 60, rate: 30, acceleration: 20, jerk: 40 };

/** Compile a model declaration once to read its resolved dimensions and mass. */
function dimensionsOf(declaration: IAutoMovieModelDeclaration) {
  const compiler: AutoMovieCompiler = createProfileCompiler();
  try {
    const compiled = admitted(compiler.model.compile(declaration));
    return compiled.model.dimensions;
  } finally {
    compiler.close();
  }
}

/** How far the studied carriage rolls back, metres. */
const RECOIL: number = 1.6;

/** Field-gun carriage recoil and wheel-rolling run-up back into battery. */
function cannonRecoilStudy(): IProfileEntityPlan {
  const gun = AutoMovieArchetypeCannon.create(
    { location: profileEntityLocation, id: "gun", kind: "fieldGun", recoil: RECOIL },
    7,
  );
  const round = AutoMovieArchetypeStageRoundProp.create({
    location: profileEntityLocation,
    id: "round",
    model: "sixPounder",
  });
  const gunDims = dimensionsOf(gun);
  const roundDims = dimensionsOf(round);
  const recoilInput = {
    link: "recoil",
    start: 0.5,
    travel: gunDims.recoil!,
    mass: gunDims.mass!,
    shot: { mass: roundDims.mass!, speed: AutoMovieMotionCannon.MUZZLE_VELOCITIES.fieldGun },
  };
  return posed(
    AutoMovieMotionCannon.recoil({
      model: modelRef("gun", "model"),
      placement: origin,
      recoil: recoilInput,
      elevation: { link: "elevation", value: 4 },
      runUp: {
        after: "recoilEnd",
        start: 0.5,
        end: 2.5,
        wheels: {
          links: ["leftSpin", "rightSpin"],
          diameter: gunDims.wheelDiameter!,
        },
      },
    }),
    [gun],
  );
}

/** Bouncing 6-pdr round-shot trajectory launched from the field gun's muzzle. */
function cannonShotStudy(): IProfileEntityPlan {
  const gun = AutoMovieArchetypeCannon.create(
    { location: profileEntityLocation, id: "gun", kind: "fieldGun", recoil: RECOIL },
    7,
  );
  const round = AutoMovieArchetypeStageRoundProp.create({
    location: profileEntityLocation,
    id: "round",
    model: "sixPounder",
  });
  const gunDims = dimensionsOf(gun);
  const roundDims = dimensionsOf(round);
  const recoil = AutoMovieMotionCannon.recoil({
    model: modelRef("gun", "model"),
    placement: origin,
    recoil: {
      link: "recoil",
      start: 0.5,
      travel: gunDims.recoil!,
      mass: gunDims.mass!,
      shot: { mass: roundDims.mass!, speed: AutoMovieMotionCannon.MUZZLE_VELOCITIES.fieldGun },
    },
    elevation: { link: "elevation", value: 4 },
  });
  const body = compileMovement(
    AutoMovieMotionCannon.shot({
      model: modelRef("round", "model"),
      gun: recoil,
      site: "muzzle",
      at: "fire",
      speed: AutoMovieMotionCannon.MUZZLE_VELOCITIES.fieldGun,
      calibre: roundDims.diameter!,
      gyration: 2 / 5,
      ground: { height: 0, restitution: 0.5, friction: 0.25 },
      end: 2.5,
    }),
    [gun, round],
  ).bodies.at(-1)!;
  return { duration: body.end, read: (t: number) => body.pose(t).root };
}

/** Build a counterweight trebuchet and stone declaration with Saimre's mechanics. */
function siegeRig(): {
  roots: readonly IAutoMovieModelDeclaration[];
  stoneRadius: number;
  mechanics: AutoMovieMotionSiege.ITrebuchetMechanics;
} {
  const model = AutoMovieArchetypeTrebuchet.create(
    {
      location: profileEntityLocation,
      id: "siege-trebuchet",
      release: 70,
      armMass: 450,
      frameWidth: 2,
      winchRadius: 0.4,
      winchRatio: 15,
      mass: 6000,
    },
    5,
  );
  const stoneModel = AutoMovieArchetypeStageStoneProp.create(
    { location: profileEntityLocation, id: "siege-stone" },
    5,
  );
  const d = dimensionsOf(model);
  const s = dimensionsOf(stoneModel);
  return {
    roots: [model, stoneModel],
    stoneRadius: s.diameter! / 2,
    mechanics: {
      armLength: d.armLength!,
      shortArm: d.shortArm!,
      armMass: d.armMass!,
      counterweight: d.counterweight!,
      projectile: d.projectile!,
      cocked: d.cocked!,
      release: d.release!,
    },
  };
}

/** Counterweight trebuchet cock, release, pendulum throw and ballistic stone flight. */
function trebuchetLaunch(): IProfileEntityPlan {
  const { roots, stoneRadius, mechanics } = siegeRig();
  const plan = AutoMovieMotionSiege.trebuchet({
    trebuchet: modelRef("siege-trebuchet", "model"),
    placement: origin,
    stone: modelRef("siege-stone", "model"),
    armLink: "arm",
    pouchSite: "pouch",
    shape: { type: "round", radius: stoneRadius, gyration: 2 / 5 },
    mechanics,
    cock: { start: 0, end: 1.0 },
    pin: { link: "pin", start: 0.9, end: 1.2, travel: 0.3 },
    releaseTime: 1.2,
    end: 6.0,
    floor: 0,
  });
  const engine = posed(plan.trebuchet, roots, 6.0);
  const stone = compileMovement(plan.stone, roots).bodies.at(-1)!;
  return {
    duration: 6.0,
    read: (t: number) => ({ trebuchet: engine.read(t), stone: stone.pose(t).root }),
  };
}

/** Targeted trebuchet stone impact breaking a convex wall into falling shards. */
function wallBreakStudy(): IProfileEntityPlan {
  const { roots, stoneRadius, mechanics } = siegeRig();
  const wallZ: number = -24;
  const wallDepth: number = 0.75;
  const impactTarget: IAutoMovieVector3 = { x: 0, y: 2.25, z: wallZ + wallDepth / 2 };
  const shot = AutoMovieMotionSiege.trebuchet({
    trebuchet: modelRef("siege-trebuchet", "model"),
    placement: origin,
    stone: modelRef("siege-stone", "model"),
    armLink: "arm",
    pouchSite: "pouch",
    shape: { type: "round", radius: stoneRadius, gyration: 2 / 5 },
    mechanics,
    releaseTime: 1.0,
    end: 6.0,
    aim: { point: impactTarget, elevation: 28 },
    impactPlane: { point: impactTarget, normal: { x: 0, y: 0, z: 1 } },
    floor: 0,
  });
  const wallPlacement: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: wallZ },
    rotation: origin.rotation,
  };
  const wallRoot = suppliedRig("siege-wall");
  const wall: IAutoMovieMotionMovementEntity = {
    type: "entity",
    model: modelRef("siege-wall", "supplied-model"),
    course: { type: "placement", placement: wallPlacement },
    start: 0,
    end: 6.0,
  };
  const width: number = 4.0;
  const height: number = 3.5;
  const corners: IAutoMovieVector3[] = [-width / 2, width / 2].flatMap((x) =>
    [0, height].flatMap((y) => [-wallDepth / 2, wallDepth / 2].map((z) => ({ x, y, z }))),
  );
  const sites: IAutoMovieVector3[] = [
    { x: -width / 4, y: height * 0.25, z: 0 },
    { x: width / 4, y: height * 0.25, z: 0 },
    { x: -width / 4, y: height * 0.75, z: 0 },
    { x: width / 4, y: height * 0.75, z: 0 },
  ];
  const broken = compileMovement(
    AutoMovieMotionSiege.wallBreak({
      wall,
      projectile: shot.stone,
      geometry: { corners, sites },
      floor: 0,
      end: 6.0,
      friction: 0.55,
    }),
    [...roots, wallRoot],
  );
  const shards = broken.bodies.filter((body) => body.piece !== undefined);
  return {
    duration: 6.0,
    read: (t: number) => ({
      wall: wallPlacement,
      shards: shards.map((body) => body.pose(t).root),
    }),
  };
}

/** Independent drives on authored fixture, machine and vehicle rigs. */
export const machineFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionCannon.recoil": cannonRecoilStudy,
  "AutoMovieMotionCannon.shot": cannonShotStudy,
  "AutoMovieMotionFixture.conveyor": conveyor,
  "AutoMovieMotionFixture.elevator": () => {
    const lift = suppliedRig(
      "lift",
      { bone: "car", parent: "base", rest: rest(), joint: slide(yAxis, 7) },
      { bone: "left", parent: "car", rest: rest(), joint: slide(xAxis, 0.6) },
      { bone: "right", parent: "car", rest: rest(), joint: slide({ x: -1, y: 0, z: 0 }, 0.6) },
    );
    return posed(
      AutoMovieMotionFixture.elevator({
        model: modelRef("lift", "supplied-model"),
        placement: origin,
        stops: {
          link: "car",
          values: [0, 3.5, 7],
          followers: [
            { link: "left", engaged: 0.5, rest: 0 },
            { link: "right", engaged: 0.5, rest: 0 },
          ],
        },
        landing: 0,
        rated: { speed: 1.6, acceleration: 1, jerk: 1.2 },
        doorDuration: 2,
        trips: [{ start: 0, to: 2 }],
      }),
      [lift],
    );
  },
  "AutoMovieMotionFixture.hammock": () => {
    const rig = pendulum("hammock", 0.8);
    return posed(AutoMovieMotionFixture.hammock(rig.props), [rig.root]);
  },
  "AutoMovieMotionFixture.pogo": () => {
    const pogo = suppliedRig("pogo", {
      bone: "tip",
      parent: "base",
      rest: rest({ x: 0, y: -0.8, z: 0 }),
      joint: slide(yAxis, 0.8),
    });
    return posed(
      AutoMovieMotionFixture.pogo({
        model: modelRef("pogo", "supplied-model"),
        tip: "tip",
        start: 0,
        hop: { mass: 70, stiffness: 10000, leg: 0.8, apex: 0.25, count: 2, origin: origin.position },
      }),
      [pogo],
    );
  },
  "AutoMovieMotionFixture.seesaw": () => {
    const seesaw = suppliedRig("seesaw", {
      bone: "beam",
      parent: "base",
      rest: rest({ x: 0, y: 0.6, z: 0 }),
      joint: { type: "revolute", axis: xAxis, limit: { type: "range", min: -20, max: 20 } },
    });
    return posed(
      AutoMovieMotionFixture.seesaw({
        model: modelRef("seesaw", "supplied-model"),
        placement: origin,
        beam: "beam",
        limit: 20,
        settle: 0,
        rock: 1,
        pushes: [1, 2],
      }),
      [seesaw],
      3,
    );
  },
  "AutoMovieMotionFixture.swing": () => {
    const rig = pendulum("swing", 2);
    return posed(
      AutoMovieMotionFixture.swing({ ...rig.props, pumps: 2, increment: 3 }),
      [rig.root],
    );
  },
  "AutoMovieMotionFixture.turntable": () => {
    const turntable = suppliedRig("turntable", shaft(yAxis));
    return posed(
      AutoMovieMotionFixture.turntable({
        model: modelRef("turntable", "supplied-model"),
        placement: origin,
        spindle: "shaft",
        push: { type: "minimum-jerk", from: 0, to: 32, start: 0, end: 2 },
        release: 1,
      }),
      [turntable],
      3,
    );
  },
  "AutoMovieMotionMachine.clock": () => {
    const clock = suppliedRig("clock", shaft(zAxis), {
      bone: "minute",
      parent: "base",
      rest: rest(),
      joint: {
        type: "continuous",
        axis: zAxis,
        coupling: { type: "ratio", leader: "shaft", ratio: 1 / 60 },
      },
    });
    return posed(
      AutoMovieMotionMachine.clock({
        model: modelRef("clock", "supplied-model"),
        placement: origin,
        motor: "shaft",
        ticks: [
          { start: 0, end: 0.1, from: 0, to: 6 },
          { start: 1, end: 1.1, from: 6, to: 12 },
        ],
      }),
      [clock],
    );
  },
  "AutoMovieMotionMachine.pickAndPlace:crane": () => handle("crane", 2),
  "AutoMovieMotionMachine.pickAndPlace": () => handle("pickAndPlace", 0.4),
  "AutoMovieMotionMachine.stroke:piston": () => {
    const piston = suppliedRig("piston", shaft(xAxis), {
      bone: "slider",
      parent: "base",
      rest: rest({ x: 0, y: 0, z: 1.2 }),
      joint: {
        type: "prismatic",
        axis: zAxis,
        limit: { type: "range", min: -0.45, max: 0 },
        coupling: { type: "crankSlider", leader: "shaft", crank: 0.2, rod: 1 },
      },
    });
    return posed(
      AutoMovieMotionMachine.stroke({
        announce: true,
        model: modelRef("piston", "supplied-model"),
        placement: origin,
        motor: "shaft",
        stroke: { ...stroke, to: 360, rate: 180 },
      }),
      [piston],
    );
  },
  "AutoMovieMotionMachine.stroke:bridge": () => {
    const bridge = suppliedRig(
      "bridge",
      {
        bone: "leaf",
        parent: "base",
        rest: rest(),
        joint: { type: "revolute", axis: xAxis, limit: { type: "range", min: 0, max: 80 } },
      },
      {
        bone: "counterweight",
        parent: "base",
        rest: rest(),
        joint: {
          type: "continuous",
          axis: xAxis,
          coupling: { type: "ratio", leader: "leaf", ratio: -1 },
        },
      },
    );
    return posed(
      AutoMovieMotionMachine.stroke({
        announce: true,
        model: modelRef("bridge", "supplied-model"),
        placement: origin,
        motor: "leaf",
        stroke,
      }),
      [bridge],
    );
  },
  "AutoMovieMotionMachine.stroke:wheel": () => {
    const wheel = suppliedRig("wheel", shaft(xAxis), {
      bone: "gondola",
      parent: "shaft",
      rest: rest({ x: 0, y: 0, z: 2 }),
      joint: {
        type: "continuous",
        axis: xAxis,
        coupling: { type: "ratio", leader: "shaft", ratio: -1 },
      },
    });
    return posed(
      AutoMovieMotionMachine.stroke({
        announce: true,
        model: modelRef("wheel", "supplied-model"),
        placement: { ...origin, position: { x: 0, y: 3, z: 0 } },
        motor: "shaft",
        stroke,
      }),
      [wheel],
    );
  },
  "AutoMovieMotionRail.cableCar": () => {
    const cabin = suppliedRig("cabin");
    return posed(
      AutoMovieMotionRail.cableCar({
        model: modelRef("cabin", "supplied-model"),
        path: { points: [origin.position, { x: 0, y: 3, z: 4 }], join: "straight" },
        run: { start: 0, from: 0, to: 5, rate: 6, acceleration: 3, jerk: 6 },
        mount: { ...origin, position: { x: 0, y: -1, z: 0 } },
      }),
      [cabin],
    );
  },
  "AutoMovieMotionRotorcraft.flight": flight,
  "AutoMovieMotionRowing.pull": () => {
    const boat = AutoMovieArchetypeRowboat.create({
      location: profileEntityLocation,
      id: "rowboat",
      model: "thamesSkiff",
    });
    return posed(
      AutoMovieMotionRowing.pull({
        model: modelRef("rowboat", "model"),
        trajectory: {
          kind: "timed",
          samples: [
            { time: 0, x: 0, z: 0 },
            { time: 10, x: 0, z: 10 },
          ],
        },
        stroke: {
          stroke: 2,
          catch: 40,
          finish: 25,
          clearance: 0.08,
          slip: { catch: 5, finish: 5 },
          rhythm: { slope: 0, intercept: 0.5, minimum: 20, maximum: 40 },
        },
      }),
      [boat],
    );
  },
  "AutoMovieMotionSiege.trebuchet": trebuchetLaunch,
  "AutoMovieMotionSiege.wallBreak": wallBreakStudy,
};
