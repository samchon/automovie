import type { AutoMovieCompiler } from "@automovie/compiler";
import { createProfileCompiler } from "../profileCompiler";
import { AutoMovieArchetypeArrow, AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { PlaygroundBodies } from "@automovie/gallery/compute";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionArcheryFlight,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCourt,
  AutoMovieMotionHumanGait,
  AutoMovieMotionProjectile,
  AutoMovieMotionProp,
} from "@automovie/motions";

import { deck } from "./deck";
import {
  admitted,
  compileMovement,
  modelRef,
  origin,
  posed,
  profileEntityLocation,
  rest,
  suppliedRig,
  type ProfileEntityFactory,
} from "./plan";

/** A unit cube held two metres above the floor before fracturing. */
function blockSource() {
  const root = suppliedRig("block");
  const corners: IAutoMovieVector3[] = [];
  for (const x of [0, 1])
    for (const y of [0, 1])
      for (const z of [0, 1]) corners.push({ x, y, z });
  const source: IAutoMovieMotionMovementEntity = {
    type: "entity",
    model: modelRef("block", "supplied-model"),
    course: { type: "placement", placement: { ...origin, position: { x: 0, y: 2, z: 0 } } },
    start: 0,
    end: 1,
  };
  return {
    root,
    source,
    geometry: {
      corners,
      sites: [
        { x: 0.25, y: 0.5, z: 0.5 },
        { x: 0.75, y: 0.5, z: 0.5 },
      ],
    },
  };
}

/** Aim a real pass through a fixed aperture, then score the released sphere. */
function goals() {
  const ball = AutoMovieArchetypeSphericalBall.create(
    {
      location: profileEntityLocation,
      id: "ball",
      kind: "basketball",
      grip: "two-hand",
    },
    1,
  );
  const compiler: AutoMovieCompiler = createProfileCompiler();
  let diameter: number;
  try {
    diameter = admitted(compiler.model.compile(ball)).model.dimensions.diameter!;
  } finally {
    compiler.close();
  }
  const goalModel: IAutoMovieModelDeclaration = {
    type: "model",
    id: "goal",
    name: "goal",
    draw: { family: "goal", units: {} },
    location: profileEntityLocation,
    materials: [],
    parts: [],
    joints: [],
    sites: [
      {
        id: "mouth",
        kind: "aperture",
        at: { part: null },
        width: 3,
        height: 2,
      },
    ],
    physics: null,
  };
  const pass = AutoMovieMotionHumanCourt.chestPass({
    prop: "ball",
    at: { x: 0, y: 1.32, z: 2.2 },
    flightDuration: 0.42,
    prepare: 0.35,
    attack: 0.2,
    follow: 0.25,
    hold: 0.2,
    relax: 0.4,
    depth: 0,
    pitch: 0,
    marks: {
      ready: { x: 0, y: -0.25, z: 0.25 },
      stroke: { x: 0, y: 0, z: 0.5 },
      strokeEnd: { x: 0.25, y: 0, z: 0.75 },
    },
  });
  const actions = AutoMovieMotionHumanChain.subject("passer").play({
    ...pass,
    id: "pass",
    location: profileEntityLocation,
  }).actions;
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "court-pass",
    location: profileEntityLocation,
    performers: [
      {
        id: "passer",
        seed: "court-pass",
        location: profileEntityLocation,
        source: {
          type: "spawn",
          subject: PlaygroundBodies.source("m1", "passer"),
          frame: origin,
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions,
      },
    ],
    props: [
      {
        id: "goal",
        location: profileEntityLocation,
        subject: modelRef("goal", "model"),
        fixed: true,
        points: {},
        frame: { position: { x: 0, y: 0, z: 1.55 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      },
      {
        id: "ball",
        location: profileEntityLocation,
        subject: modelRef("ball", "model"),
        frame: { ...origin, position: { x: -0.26, y: 0.96 - diameter / 2, z: 0.42 } },
        points: {},
        held: { subject: "passer", side: "right", site: "grip" },
      },
    ],
  };
  const flight = AutoMovieMotionProjectile.bound({
    model: modelRef("ball", "model"),
    shape: { type: "round", radius: diameter / 2, gyration: 2 / 3 },
    from: {
      source: {
        type: "entity",
        model: modelRef("ball", "model"),
        course: { type: "placement", placement: { ...origin, position: { x: 0, y: 1.32, z: 0.42 } } },
      },
      site: "grip",
      at: 0,
      through: { point: { x: 0, y: 1.32, z: 2.2 } },
    },
    planes: [{ point: origin.position, normal: { x: 0, y: 1, z: 0 } }],
    end: 2,
  });
  const scored = compileMovement(
    AutoMovieMotionProp.goals({ flight, ball: ball.id, goal: goalModel.id }),
    [ball, goalModel],
    performance,
  );
  const body = scored.bodies.at(-1)!;
  const goalCue = body.instants.find(({ name }) => name === `cross:${ball.id}:${goalModel.id}`);
  return {
    duration: body.end,
    read: (t: number) => ({
      ball: body.pose(t).root,
      scored: goalCue !== undefined && t >= goalCue.time,
    }),
  };
}

/** Include each reader's real simulation or launch in its preparation cost. */
export const propFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionArcheryFlight.prepare": () => {
    const arrow = AutoMovieArchetypeArrow.create(
      {
        location: profileEntityLocation,
        id: "arrow",
        model: "westminster",
        pinch: 0.03,
        dragCoefficient: 1.5,
      },
      1,
    );
    const compiler: AutoMovieCompiler = createProfileCompiler();
    let length: number;
    try {
      length = admitted(compiler.model.compile(arrow)).model.dimensions.length!;
    } finally {
      compiler.close();
    }
    const targetPoint: IAutoMovieVector3 = { x: 0, y: 1.5, z: 25 };
    const body = compileMovement(
      AutoMovieMotionArcheryFlight.prepare({
        model: modelRef("arrow", "model"),
        motion: {
          origin: { x: 0, y: 1.5, z: -length },
          velocity: { type: "speed", point: targetPoint, speed: 55 },
          start: 0,
          end: 2,
          length,
          embed: 0.04,
          roll: origin.rotation,
          floor: 0,
          targets: [
            {
              type: "plane",
              id: "bull",
              point: targetPoint,
              normal: { x: 0, y: 0, z: -1 },
              radius: 0.6,
            },
          ],
        },
      }),
      [arrow],
    ).bodies.at(-1)!;
    return { duration: body.end, read: (t: number) => body.pose(t).root };
  },
  "AutoMovieMotionProjectile.bound": () => {
    const ball = AutoMovieArchetypeSphericalBall.create(
      { location: profileEntityLocation, id: "bound-ball", kind: "basketball", grip: "two-hand" },
      1,
    );
    const compiler: AutoMovieCompiler = createProfileCompiler();
    let radius: number;
    try {
      radius = admitted(compiler.model.compile(ball)).model.dimensions.diameter! / 2;
    } finally {
      compiler.close();
    }
    const body = compileMovement(
      AutoMovieMotionProjectile.bound({
        model: modelRef("bound-ball", "model"),
        shape: { type: "round", radius, gyration: 2 / 3 },
        from: {
          source: {
            type: "entity",
            model: modelRef("bound-ball", "model"),
            course: { type: "placement", placement: { ...origin, position: { x: 0, y: 1.5, z: 0 } } },
          },
          site: "grip",
          at: 0,
          through: { point: { x: 0, y: 1.5, z: 3 } },
        },
        planes: [{ point: origin.position, normal: { x: 0, y: 1, z: 0 } }],
        end: 2,
      }),
      [ball],
    ).bodies.at(-1)!;
    return { duration: body.end, read: (t: number) => body.pose(t).root };
  },
  "AutoMovieMotionProjectile.stick": () => {
    const arrow = AutoMovieArchetypeArrow.create(
      { location: profileEntityLocation, id: "stick-arrow", model: "westminster", pinch: 0.03, dragCoefficient: 1.5 },
      1,
    );
    const compiler: AutoMovieCompiler = createProfileCompiler();
    let length: number;
    try {
      length = admitted(compiler.model.compile(arrow)).model.dimensions.length!;
    } finally {
      compiler.close();
    }
    const body = compileMovement(
      AutoMovieMotionProjectile.stick({
        model: modelRef("stick-arrow", "model"),
        start: 0,
        from: { ...origin, position: { x: 0, y: 1.5, z: 0 } },
        velocity: { x: 0, y: 1, z: 20 },
        length,
        embed: AutoMovieMotionProjectile.EMBED.arrow,
        targets: [
          {
            type: "plane",
            id: "target",
            point: { x: 0, y: 1.5, z: 10 },
            normal: { x: 0, y: 0, z: -1 },
            radius: 1,
          },
        ],
        floor: 0,
        end: 2,
      }),
      [arrow],
    ).bodies.at(-1)!;
    return { duration: body.end, read: (t: number) => body.pose(t).root };
  },
  "AutoMovieMotionProp.bake": deck.bake,
  // @todo The sledge of the archetypes names no site where its runners touch the
  //   ground, which `drag` rests it on. Once it does, that sledge behind a
  //   harness horse replaces both rigs.
  "AutoMovieMotionProp.drag": () => {
    const hook = (id: string) => ({
      id,
      link: "base",
      affordance: { id, kind: "hook" as const, frame: rest(), extent: null },
    });
    const leaderRig = {
      type: "supplied-model" as const,
      id: "draught-leader",
      location: profileEntityLocation,
      source: {
        type: "rig" as const,
        entity: {
          profile: null,
          rig: {
            id: "draught-leader",
            bones: [{ bone: "base", parent: null, rest: rest(), joint: { type: "fixed" as const } }],
          },
          bodies: [],
          sites: [hook("collar")],
          slots: [],
          effectors: [],
        },
      },
    };
    const sledgeRig = {
      type: "supplied-model" as const,
      id: "sledge",
      location: profileEntityLocation,
      source: {
        type: "rig" as const,
        entity: {
          profile: null,
          rig: {
            id: "sledge",
            bones: [{ bone: "base", parent: null, rest: rest(), joint: { type: "fixed" as const } }],
          },
          bodies: [],
          sites: [hook("hitch"), hook("runners")],
          slots: [],
          effectors: [],
        },
      },
    };
    const leader: IAutoMovieMotionMovementEntity = {
      type: "entity",
      model: modelRef("draught-leader", "supplied-model"),
      course: { type: "translation", frame: origin, velocity: { x: 0, y: 0, z: 1 } },
      start: 0,
      end: 3,
    };
    return posed(
      AutoMovieMotionProp.drag({
        model: modelRef("sledge", "supplied-model"),
        ground: { type: "plane", height: 0 },
        coupling: "hitch",
        leader,
        site: "collar",
        length: 1.5,
        rests: ["runners"],
      }),
      [leaderRig, sledgeRig],
    );
  },
  "AutoMovieMotionProp.line": () => {
    const actions = AutoMovieMotionHumanChain.subject("walker").play({
      id: "walk",
      location: profileEntityLocation,
      ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 1.5 } }),
    }).actions;
    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "line-walk",
      location: profileEntityLocation,
      performers: [
        {
          id: "walker",
          seed: "line-walk",
          location: profileEntityLocation,
          source: {
            type: "spawn",
            subject: PlaygroundBodies.source("m1", "walker"),
            frame: origin,
          },
          profile: { proficiency: { type: "level", level: "trained" } },
          actions,
        },
      ],
      props: [],
    };
    const moved = compileMovement(
      AutoMovieMotionProp.line({
        id: "lead",
        radius: 0.012,
        through: [
          { type: "root", entity: "walker" },
          { type: "world", transform: { position: { x: 0, y: 1, z: 2.5 }, rotation: origin.rotation } },
        ],
        length: 3.5,
        color: "#8a5a2b",
      }),
      [],
      performance,
    );
    const line = moved.line;
    if (line === undefined) throw new Error("Missing taut line reader");
    return { duration: 1.2, read: (t: number) => line.points(t) };
  },
  "AutoMovieMotionProp.pocketed": deck.pocketed,
  "AutoMovieMotionProp.toppled": deck.toppled,
  "AutoMovieMotionProp.goals": goals,
  "AutoMovieMotionProp.fractureFall": () => {
    const { root, source, geometry } = blockSource();
    const moved = compileMovement(
      AutoMovieMotionProp.fractureFall({ source, time: 0, geometry, end: 0.5, floor: 0 }),
      [root],
    );
    const shards = moved.bodies.filter((body) => body.piece !== undefined);
    return { duration: 0.5, read: (t: number) => shards.map((body) => body.pose(t).root) };
  },
  "AutoMovieMotionProp.fractureSeparate": () => {
    const { root, source, geometry } = blockSource();
    const moved = compileMovement(
      AutoMovieMotionProp.fractureSeparate({
        source,
        time: 0,
        geometry,
        end: 0.5,
        floor: 0,
        velocities: [{ x: -0.4, z: 0 }, { x: 0.4, z: 0 }],
      }),
      [root],
    );
    const shards = moved.bodies.filter((body) => body.piece !== undefined);
    return { duration: 0.5, read: (t: number) => shards.map((body) => body.pose(t).root) };
  },
  "AutoMovieMotionProp.fractureSettle": () => {
    const { root, source, geometry } = blockSource();
    const moved = compileMovement(
      AutoMovieMotionProp.fractureSettle({ source, time: 0, geometry, end: 1, floor: 0 }),
      [root],
    );
    const shards = moved.bodies.filter((body) => body.piece !== undefined);
    return { duration: 1, read: (t: number) => shards.map((body) => body.pose(t).root) };
  },
  "AutoMovieMotionProp.vegetation": () => {
    const body = compileMovement(
      AutoMovieMotionProp.vegetation({
        branch: {
          base: origin.position,
          direction: { x: 0, y: 1, z: 0 },
          length: 2,
          radius: 0.1,
          tip: 0.08,
          stiffness: 1e7,
          density: 600,
          leaves: 0.4,
          damping: 0.2,
        },
        wind: { mean: { x: 8, y: 0, z: 0 }, gusts: { intensity: 0.12, length: 4, seed: "garden" } },
      }),
    ).bodies[0]!;
    return { duration: 3, read: (t: number) => body.pose(t) };
  },
};
