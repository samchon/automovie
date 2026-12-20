import type {
  IAutoMovieMotionHumanPrecisionDeck as Deck,
  IAutoMovieMotionMovementRigid,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";

import { compileMovement, origin, type IProfileEntityPlan } from "./plan";

/** A homogeneous one-kilogram solid with its principal axes at the centre. */
function solid(
  id: string,
  position: IAutoMovieVector3,
  shape: IAutoMoviePhysicalShape,
  inertia: IAutoMovieVector3,
): Deck.IRigid {
  return {
    id,
    pose: { ...origin, position },
    profile: {
      id,
      mass: 1,
      centerOfMass: origin.position,
      joints: [],
      provenance: "Uniform unit-mass test solid, no equipment or soft layer.",
      materials: [{ id: "solid", friction: 0.2, restitution: 0.1, compliance: 0, damping: 0 }],
      segments: [
        {
          bone: "root",
          mass: 1,
          neutral: origin,
          centerOfMass: origin.position,
          inertia,
          inertiaRotation: origin.rotation,
          shapes: [shape],
        },
      ],
    },
  };
}

/** Moments about the axes through the box centre, from its half-extents. */
function moments({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: (y * y + z * z) / 3, y: (x * x + z * z) / 3, z: (x * x + y * y) / 3 };
}

/** A release on a short lane, ending either at a pin or over a catch pocket. */
export function deck(mode: "bake" | "pocketed" | "toppled"): IProfileEntityPlan {
  const shape = { material: "solid", transform: origin };
  const halfExtents = { x: 1, y: 0.05, z: 2 };
  const surface = solid(
    "lane",
    { x: 0, y: -halfExtents.y, z: mode === "pocketed" ? -2 : 0 },
    { ...shape, id: "bed", kind: "box", halfExtents },
    moments(halfExtents),
  );
  const radius = 0.1;
  const moment = 0.4 * radius ** 2;
  const ball: Deck.IBall = {
    ...solid(
      "ball",
      { x: 0, y: radius, z: -0.4 },
      { ...shape, id: "ball", kind: "sphere", radius },
      { x: moment, y: moment, z: moment },
    ),
    velocity: { x: 0, y: 0, z: 2 },
  };
  const targets: Deck.IRigid[] = [];
  if (mode !== "pocketed") {
    const size = { x: 0.05, y: 0.17, z: 0.05 };
    const points: IAutoMovieVector3[] = [];
    for (const x of [-size.x, size.x])
      for (const y of [-size.y, size.y])
        for (const z of [-size.z, size.z]) points.push({ x, y, z });
    targets.push(
      solid(
        "pin",
        { x: 0, y: size.y, z: 0.4 },
        { ...shape, id: "pin", kind: "hull", points },
        moments(size),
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
  const movement: IAutoMovieMotionMovementRigid =
    mode === "pocketed"
      ? AutoMovieMotionProp.pocketed({
          deck: delivery,
          balls: [ball.id],
          pockets: [{ id: "catch", point: { x: 0, y: 0, z: 0.4 }, reach: 0.4 }],
        })
      : mode === "toppled"
        ? AutoMovieMotionProp.toppled({
            deck: delivery,
            pins: targets.map(({ id }) => id),
          })
        : delivery;
  const moved = compileMovement(movement);
  const duration: number = moved.bodies.reduce(
    (end: number, body) => Math.max(end, body.end),
    1,
  );
  const instants = moved.bodies.flatMap((body) => body.instants);
  if (mode === "pocketed") {
    const drop = instants.find(({ name }) => name.includes("catch"));
    return {
      duration,
      read: (t: number) => ({
        bodies: moved.bodies.map((body) => body.pose(t).root),
        pocket: drop !== undefined && t >= drop.time ? "catch" : null,
      }),
    };
  }
  if (mode === "toppled") {
    const pins = targets
      .filter(({ id }) => instants.some(({ name }) => name.includes(id)))
      .map(({ id }) => id);
    return {
      duration,
      read: (t: number) => ({
        bodies: moved.bodies.map((body) => body.pose(t).root),
        pins: t >= duration ? pins : null,
      }),
    };
  }
  return {
    duration,
    read: (t: number) => moved.bodies.map((body) => body.pose(t).root),
  };
}
