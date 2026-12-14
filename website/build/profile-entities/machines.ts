import {
  AutoMovieArchetypeCannon,
  AutoMovieArchetypeStageRoundProp,
  AutoMovieArchetypeStageStoneProp,
  AutoMovieArchetypeTrebuchet,
} from "@automovie/archetypes";
import { AutoMovieEngineEntity, AutoMovieEngineMotionPath } from "@automovie/engine";
import type { IAutoMovieArticulatedRig, IAutoMovieJoint, IAutoMovieMotionEntityPlan, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionCannon,
  AutoMovieMotionFixture,
  AutoMovieMotionMachine,
  AutoMovieMotionRail,
  AutoMovieMotionRotorcraft,
  AutoMovieMotionSiege,
} from "@automovie/motions";
import { admitted, origin, posed, rest, rig, type IProfileEntityPlan, type ProfileEntityFactory } from "./plan";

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
  return {
    entity: rig(id, {
      bone: "hanger", parent: "base", rest: rest({ x: 0, y: length + 0.5, z: 0 }),
      joint: { type: "revolute", axis: { x: -1, y: 0, z: 0 }, limit: { type: "range", min: -90, max: 90 } },
    }, {
      bone: "seat", parent: "hanger", rest: rest({ x: 0, y: -length, z: 0 }), joint: { type: "fixed" },
    }),
    placement: origin, hanger: "hanger", length, start: 12, epoch: 0, halves: 4,
  };
}

/** Two gantry sizes with an approach, lift, traverse, set-down and retreat. */
function handle(kind: "crane" | "pickAndPlace", span: number): IProfileEntityPlan {
  const { machine, load } = admitted(AutoMovieMotionMachine.pickAndPlace({
    entity: rig(kind, {
      bone: "trolley", parent: "base", rest: rest(), joint: slide(xAxis, span),
    }, {
      bone: "hoist", parent: "trolley", rest: rest(), joint: slide(yAxis, 2),
    }),
    placement: origin, load: rig("parcel"), holder: "hoist",
    loadPlacement: { ...origin, position: { x: 0, y: 1, z: 0 } },
    start: 0,
    approach: { end: 1, moves: [{ link: "hoist", from: 2, to: 1 }] },
    carry: [
      { end: 2, moves: [{ link: "hoist", from: 1, to: 2 }] },
      { end: 3, moves: [{ link: "trolley", from: 0, to: span }] },
      { end: 4, moves: [{ link: "hoist", from: 2, to: 1 }] },
    ],
    retreat: { end: 5, moves: [{ link: "hoist", from: 1, to: 2 }] },
  }));
  const carrier = posed(machine);
  return { duration: machine.end, read: (t: number) => ({ carrier: carrier.read(t), load: load.pose(t).root }) };
}

/** All four motor positions also define the joints that carry the rotors. */
function flight(): IProfileEntityPlan {
  const rotors: AutoMovieMotionRotorcraft.IRotor<string>[] = [
    { link: "rear", position: { x: 0, y: 0, z: -1 }, spin: "clockwise", thrust: 10, moment: 1, speed: 2 },
    { link: "right", position: xAxis, spin: "counterclockwise", thrust: 10, moment: 1, speed: 2 },
    { link: "front", position: zAxis, spin: "clockwise", thrust: 10, moment: 1, speed: 2 },
    { link: "left", position: { x: -1, y: 0, z: 0 }, spin: "counterclockwise", thrust: 10, moment: 1, speed: 2 },
  ];
  return posed(admitted(AutoMovieMotionRotorcraft.flight({
    entity: rig("quadrotor", ...rotors.map(({ link, position }): IAutoMovieArticulatedRig.IBone<string> => ({
      bone: link, parent: "base", rest: rest(position), joint: { type: "continuous", axis: yAxis },
    }))),
    start: 0,
    course: {
      waypoints: [
        { time: 0, position: { x: 0, y: 3, z: 0 }, velocity: origin.position },
        { time: 1, position: { x: 0, y: 4, z: 0 } },
        { time: 2, position: { x: 0, y: 7, z: 0 }, velocity: { x: 0, y: 4, z: 0 } },
      ],
      mass: 4, inertia: { x: 1, y: 1, z: 1 }, tilt: 30, rotors,
    },
  })));
}

/** A level moving walkway, with a tread and its rail moving along a closed path. */
function conveyor(): IProfileEntityPlan {
  const { band, plan } = admitted(AutoMovieMotionFixture.conveyor({
    entity: rig("walkway", { bone: "belt", parent: "base", rest: rest(), joint: slide(zAxis, Infinity) }),
    placement: origin, kind: "walkway", band: "belt", incline: 0, pitch: 0.4, speed: 0.5,
    direction: 1, epoch: 0, rails: [{ name: "left", offset: 0.6, height: 0.9 }],
    path: [origin.position, { x: 0, y: 0, z: 5 }, { x: 0, y: -0.4, z: 5 }, { x: 0, y: -0.4, z: 0 }],
  }));
  if (!band) throw new Error("No conveyor band");
  const tread = band.tread(1);
  const rail = admitted(band.rail("left"))(1);
  return { duration: 6, read: (t: number) => ({ belt: plan.pose(t).travels.belt, tread: tread(t), rail: rail(t) }) };
}

const stroke = { start: 0, from: 0, to: 60, rate: 30, acceleration: 20, jerk: 40 };

/** Field-gun carriage recoil and wheel-rolling run-up back into battery. */
function cannonRecoilStudy(): IProfileEntityPlan {
  const gun = admitted(AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, 7));
  const entity = AutoMovieEngineEntity.fromModel(gun);
  const wheelDiameter: number = gun.dimensions.wheelDiameter!;
  const recoilPlan = admitted(AutoMovieMotionCannon.recoil({
    entity,
    placement: origin,
    recoil: AutoMovieArchetypeCannon.recoil(gun, 0.5),
    elevation: { link: "elevation", angle: 4 },
  }));
  const runUpStart: number = recoilPlan.recoilEnd + 0.5;
  const full = admitted(AutoMovieMotionCannon.recoil({
    entity,
    placement: origin,
    recoil: AutoMovieArchetypeCannon.recoil(gun, 0.5),
    elevation: { link: "elevation", angle: 4 },
    runUp: {
      start: runUpStart,
      end: runUpStart + 2.0,
      wheels: { left: "leftSpin", right: "rightSpin", diameter: wheelDiameter },
    },
  }));
  return posed(full, full.end);
}

/** Bouncing 6-pdr round-shot trajectory launched from the field gun's muzzle. */
function cannonShotStudy(): IProfileEntityPlan {
  const gun = admitted(AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, 7));
  const round = admitted(AutoMovieArchetypeStageRoundProp.create({ model: "sixPounder" }));
  const launch = admitted(AutoMovieArchetypeCannon.launch(gun));
  const plan = admitted(AutoMovieMotionCannon.shot({
    entity: AutoMovieEngineEntity.fromModel(round),
    placement: origin,
    launch,
    start: 0.5,
    duration: 2.0,
    ground: { height: 0, restitution: 0.5, friction: 0.25 },
    mass: round.dimensions.mass,
  }));
  return { duration: plan.end, read: (t: number) => plan.pose(t).root };
}

/** Build a counterweight trebuchet and stone entity with Saimre's mechanics. */
function siegeRig(): {
  trebuchet: ReturnType<typeof AutoMovieEngineEntity.fromModel>;
  stone: ReturnType<typeof AutoMovieEngineEntity.fromModel>;
  mechanics: AutoMovieMotionSiege.ITrebuchetMechanics;
} {
  const model = admitted(AutoMovieArchetypeTrebuchet.create({ id: "siege-trebuchet" }, 5));
  const stoneModel = admitted(AutoMovieArchetypeStageStoneProp.create({ id: "siege-stone" }, 5));
  const d = model.dimensions;
  return {
    trebuchet: AutoMovieEngineEntity.fromModel(model),
    stone: AutoMovieEngineEntity.fromModel(stoneModel),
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
  const { trebuchet, stone, mechanics } = siegeRig();
  const plan = admitted(AutoMovieMotionSiege.trebuchet({
    trebuchet,
    placement: origin,
    stone,
    mechanics,
    cock: { start: 0, end: 1.0 },
    pin: { link: "pin", start: 0.9, end: 1.2, travel: 0.3 },
    releaseTime: 1.2,
    end: 6.0,
    floor: 0,
  }));
  const engine = posed(plan.trebuchet, 6.0);
  return {
    duration: 6.0,
    read: (t: number) => ({ trebuchet: engine.read(t), stone: plan.stone.pose(t).root }),
  };
}

/** Targeted trebuchet stone impact breaking a convex wall into falling shards. */
function wallBreakStudy(): IProfileEntityPlan {
  const { trebuchet, stone, mechanics } = siegeRig();
  const wallZ: number = -24;
  const wallDepth: number = 0.75;
  const impactTarget: IAutoMovieVector3 = { x: 0, y: 2.25, z: wallZ + wallDepth / 2 };
  const shot = admitted(AutoMovieMotionSiege.trebuchet({
    trebuchet,
    placement: origin,
    stone,
    mechanics,
    releaseTime: 1.0,
    end: 6.0,
    aim: { type: "target", point: impactTarget, elevation: 28 },
    impactPlane: { point: impactTarget, normal: { x: 0, y: 0, z: 1 } },
    floor: 0,
  }));
  if (shot.impact === null) throw new Error("Expected trebuchet stone to strike target wall");
  const wallPlacement: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: wallZ },
    rotation: origin.rotation,
  };
  const wall: IAutoMovieMotionEntityPlan = {
    entity: rig("siege-wall"),
    start: 0,
    end: 6.0,
    cycles: [],
    instants: [],
    root: () => wallPlacement,
    pose: () => ({ root: wallPlacement, links: {}, travels: {} }),
    rate: () => null,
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
  const broken = admitted(AutoMovieMotionSiege.wallBreak({
    wall,
    geometry: { corners, sites },
    impact: shot.impact,
    floor: 0,
    end: 6.0,
    friction: 0.55,
  }));
  return {
    duration: broken.end,
    read: (t: number) => ({ wall: wall.pose(t).root, stone: shot.stone.pose(t).root, shards: broken.at(t) }),
  };
}

/** Independent drives on authored fixture, machine and vehicle rigs. */
export const machineFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionCannon.recoil": cannonRecoilStudy,
  "AutoMovieMotionCannon.shot": cannonShotStudy,
  "AutoMovieMotionFixture.conveyor": conveyor,
  "AutoMovieMotionFixture.elevator": () => posed(admitted(AutoMovieMotionFixture.elevator({
    entity: rig("lift",
      { bone: "car", parent: "base", rest: rest(), joint: slide(yAxis, 7) },
      { bone: "left", parent: "car", rest: rest(), joint: slide(xAxis, 0.6) },
      { bone: "right", parent: "car", rest: rest(), joint: slide({ x: -1, y: 0, z: 0 }, 0.6) },
    ),
    placement: origin, car: "car", landings: [0, 3.5, 7], landing: 0,
    rated: { speed: 1.6, acceleration: 1, jerk: 1.2 },
    doors: [{ link: "left", open: 0.5 }, { link: "right", open: 0.5 }],
    doorDuration: 2, trips: [{ start: 0, to: 2 }],
  }))),
  "AutoMovieMotionFixture.hammock": () => posed(admitted(AutoMovieMotionFixture.hammock(pendulum("hammock", 0.8)))),
  "AutoMovieMotionFixture.pogo": () => posed(admitted(AutoMovieMotionFixture.pogo({
    entity: rig("pogo", {
      bone: "tip", parent: "base", rest: rest({ x: 0, y: -0.8, z: 0 }), joint: slide(yAxis, 0.8),
    }),
    tip: "tip", start: 0,
    hop: { mass: 70, stiffness: 10000, leg: 0.8, apex: 0.25, count: 2, origin: origin.position },
  }))),
  "AutoMovieMotionFixture.seesaw": () => posed(admitted(AutoMovieMotionFixture.seesaw({
    entity: rig("seesaw", {
      bone: "beam", parent: "base", rest: rest({ x: 0, y: 0.6, z: 0 }),
      joint: { type: "revolute", axis: xAxis, limit: { type: "range", min: -20, max: 20 } },
    }),
    placement: origin, beam: "beam", limit: 20, settle: 0, rock: 1, pushes: [1, 2],
  })), 3),
  "AutoMovieMotionFixture.swing": () => posed(admitted(AutoMovieMotionFixture.swing({
    ...pendulum("swing", 2), pumps: 2, increment: 3,
  }))),
  "AutoMovieMotionFixture.turntable": () => posed(admitted(AutoMovieMotionFixture.turntable({
    entity: rig("turntable", shaft(yAxis)), placement: origin, spindle: "shaft",
    push: { type: "minimum-jerk", from: 0, to: 32, start: 0, end: 2 }, release: 1,
  })), 3),
  "AutoMovieMotionMachine.clock": () => posed(admitted(AutoMovieMotionMachine.clock({
    entity: rig("clock", shaft(zAxis), {
      bone: "minute", parent: "base", rest: rest(),
      joint: { type: "continuous", axis: zAxis, coupling: { type: "ratio", leader: "shaft", ratio: 1 / 60 } },
    }),
    placement: origin, motor: "shaft",
    ticks: [{ start: 0, end: 0.1, from: 0, to: 6 }, { start: 1, end: 1.1, from: 6, to: 12 }],
  }))),
  "AutoMovieMotionMachine.pickAndPlace:crane": () => handle("crane", 2),
  "AutoMovieMotionMachine.pickAndPlace": () => handle("pickAndPlace", 0.4),
  "AutoMovieMotionMachine.stroke:piston": () => posed(admitted(AutoMovieMotionMachine.stroke({
    announce: true,
    entity: rig("piston", shaft(xAxis), {
      bone: "slider", parent: "base", rest: rest({ x: 0, y: 0, z: 1.2 }),
      joint: {
        type: "prismatic", axis: zAxis, limit: { type: "range", min: -0.45, max: 0 },
        coupling: { type: "crankSlider", leader: "shaft", crank: 0.2, rod: 1 },
      },
    }),
    placement: origin, motor: "shaft", stroke: { ...stroke, to: 360, rate: 180 },
  }))),
  "AutoMovieMotionMachine.stroke:bridge": () => posed(admitted(AutoMovieMotionMachine.stroke({
    announce: true,
    entity: rig("bridge", {
      bone: "leaf", parent: "base", rest: rest(),
      joint: { type: "revolute", axis: xAxis, limit: { type: "range", min: 0, max: 80 } },
    }, {
      bone: "counterweight", parent: "base", rest: rest(),
      joint: { type: "continuous", axis: xAxis, coupling: { type: "ratio", leader: "leaf", ratio: -1 } },
    }),
    placement: origin, motor: "leaf", stroke,
  }))),
  "AutoMovieMotionMachine.stroke:wheel": () => posed(admitted(AutoMovieMotionMachine.stroke({
    announce: true,
    entity: rig("wheel", shaft(xAxis), {
      bone: "gondola", parent: "shaft", rest: rest({ x: 0, y: 0, z: 2 }),
      joint: { type: "continuous", axis: xAxis, coupling: { type: "ratio", leader: "shaft", ratio: -1 } },
    }),
    placement: { ...origin, position: { x: 0, y: 3, z: 0 } }, motor: "shaft", stroke,
  }))),
  "AutoMovieMotionRail.cableCar": () => posed(admitted(AutoMovieMotionRail.cableCar({
    entity: rig("cabin"),
    path: admitted(AutoMovieEngineMotionPath.prepare({ points: [origin.position, { x: 0, y: 3, z: 4 }], join: "straight" })),
    run: { start: 0, from: 0, to: 5, rate: 6, acceleration: 3, jerk: 6 },
    mount: { ...origin, position: { x: 0, y: -1, z: 0 } },
  }))),
  "AutoMovieMotionRotorcraft.flight": flight,
  "AutoMovieMotionSiege.trebuchet": trebuchetLaunch,
  "AutoMovieMotionSiege.wallBreak": wallBreakStudy,
};
