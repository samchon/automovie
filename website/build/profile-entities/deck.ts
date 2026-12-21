import type {
  IAutoMovieModelShape,
  IAutoMovieMotionHumanPrecisionDeck as Deck,
  IAutoMovieMotionMovementRigid,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";

import { createProfileCompiler } from "../profileCompiler";
import { admitted, compileMovement, origin, profileEntityLocation, type IProfileEntityPlan } from "./plan";

/** A homogeneous solid with its principal axes at the centre. */
function solid(
  compiler: ReturnType<typeof createProfileCompiler>,
  id: string,
  position: IAutoMovieVector3,
  shape: IAutoMoviePhysicalShape,
  form: IAutoMovieModelShape,
  massKg: number = 1,
): Deck.IRigid {
  const properties = admitted(compiler.model.product({
    type: "model",
    id,
    name: id,
    location: profileEntityLocation,
    draw: { family: "unit-solid", units: {} },
    parts: [{ id, shape: form }],
    connections: [{ parent: { part: null }, child: { part: id } }],
    physics: { mass: massKg, material: "composite" },
  }, { type: "properties" }));
  if (!properties) throw new Error("Missing solid mass properties");
  const { mass, centerOfMass, inertia } = properties;
  return {
    id,
    pose: { ...origin, position },
    profile: {
      id,
      mass,
      centerOfMass,
      joints: [],
      provenance: "Uniform rigid test solid, no equipment or soft layer.",
      materials: [{ id: "solid", friction: 0.2, restitution: 0.1, compliance: 0, damping: 0 }],
      segments: [
        {
          bone: "root",
          mass,
          neutral: origin,
          centerOfMass,
          inertia: { x: inertia.xx, y: inertia.yy, z: inertia.zz },
          inertiaRotation: origin.rotation,
          shapes: [shape],
        },
      ],
    },
  };
}

function box({ x, y, z }: IAutoMovieVector3): IAutoMovieModelShape {
  return { type: "box", width: 2 * x, height: 2 * y, depth: 2 * z };
}

type TargetKind = "none" | "domino" | "pin";

function delivery(target: TargetKind) {
  const compiler = createProfileCompiler();
  try {
    return stageLane(compiler, target);
  } finally {
    compiler.close();
  }
}

function stageLane(compiler: ReturnType<typeof createProfileCompiler>, target: TargetKind) {
  const shape = { material: "solid", transform: origin };
  const halfExtents = { x: 1, y: 0.05, z: 2 };
  const surface = solid(
    compiler,
    "lane",
    { x: 0, y: -halfExtents.y, z: target === "none" ? -2 : 0 },
    { ...shape, id: "bed", kind: "box", halfExtents },
    box(halfExtents),
  );
  const radius = 0.1;
  const ball: Deck.IBall = {
    ...solid(
      compiler,
      "ball",
      { x: 0, y: radius, z: -0.4 },
      { ...shape, id: "ball", kind: "sphere", radius },
      { type: "sphere", radius },
    ),
    velocity: { x: 0, y: 0, z: 2 },
  };
  const targets: Deck.IRigid[] = [];
  if (target === "domino") {
    // Verified MuJoCo domino geometry: test/engine/testdata/sleep/perf/dominos.xml:7-9
    // (half extents 0.044 x 0.089 x 0.008 m in Y-up, mass 0.09 kg).
    const size = { x: 0.044, y: 0.089, z: 0.008 };
    targets.push(
      solid(
        compiler,
        "pin",
        { x: 0, y: size.y, z: 0.4 },
        { ...shape, id: "pin", kind: "box", halfExtents: size },
        box(size),
        0.09,
      ),
    );
  } else if (target === "pin") {
    const size = { x: 0.05, y: 0.17, z: 0.05 };
    const points: IAutoMovieVector3[] = [];
    for (const x of [-size.x, size.x])
      for (const y of [-size.y, size.y])
        for (const z of [-size.z, size.z]) points.push({ x, y, z });
    targets.push(
      solid(
        compiler,
        "pin",
        { x: 0, y: size.y, z: 0.4 },
        { ...shape, id: "pin", kind: "hull", points },
        box(size),
        1,
      ),
    );
  }
  const delivery: IAutoMovieMotionMovementRigid = AutoMovieMotionProp.bake({
    release: 0,
    duration: 1,
    surface,
    ball,
    targets,
    floor: -1,
  });
  return { delivery, ball, targets };
}

function play(movement: IAutoMovieMotionMovementRigid) {
  const { bodies } = compileMovement(movement);
  if (!bodies.length) throw new Error("The deck produced no body channels.");
  return {
    duration: Math.max(...bodies.map(({ end }) => end)),
    instants: bodies.flatMap((body) => body.instants),
    read: (time: number) => bodies.map((body) => body.pose(time).root),
  };
}

function watchToppled(target: "domino" | "pin"): IProfileEntityPlan {
  const { delivery: lane, targets } = delivery(target);
  const pins = targets.map(({ id }) => id);
  const plan = play(AutoMovieMotionProp.toppled({ deck: lane, pins }));
  const fallen = pins.filter((id) => plan.instants.some(({ name }) => name === `topple:${id}`));
  return {
    duration: plan.duration,
    read: (time) => ({ bodies: plan.read(time), pins: time >= plan.duration ? fallen : null }),
  };
}

/** Stage the release and subscribe to the authored watch on its compiler clock. */
export namespace deck {
  export function bake(): IProfileEntityPlan {
    return play(delivery("domino").delivery);
  }

  export function pocketed(): IProfileEntityPlan {
    const { delivery: lane, ball } = delivery("none");
    const pocket = { id: "catch", point: { x: 0, y: 0, z: 0.4 }, reach: 0.4 };
    const plan = play(AutoMovieMotionProp.pocketed({ deck: lane, balls: [ball.id], pockets: [pocket] }));
    const drop = plan.instants.find(({ name }) => name === `cross:${ball.id}:${pocket.id}`);
    return {
      duration: plan.duration,
      read: (time) => ({
        bodies: plan.read(time),
        pocket: drop !== undefined && time >= drop.time ? pocket.id : null,
      }),
    };
  }

  export function toppled(): IProfileEntityPlan {
    return watchToppled("domino");
  }

  /** Negative control: the heavier 1 kg pin slides without toppling past threshold. */
  export function standingPin(): IProfileEntityPlan {
    return watchToppled("pin");
  }
}
