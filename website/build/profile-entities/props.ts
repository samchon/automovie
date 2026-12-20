import { AutoMovieCoreEntity } from "@automovie/core";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeArrow, AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";

import { PlaygroundBodies } from "@automovie/gallery/compute";
import type { IAutoMovieMotionHumanProp, IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionArcheryFlight,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCourt,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionProp,
} from "@automovie/motions";

import { deck } from "./deck";
import { admitted, origin, rest, rig, type ProfileEntityFactory } from "./plan";

/** Split a unit cube two metres above the floor into two equal shards. */
function split(): AutoMovieMotionProp.IFracturePlan {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [0, 1])
    for (const y of [0, 1])
      for (const z of [0, 1]) corners.push({ x, y, z });
  const root = { ...origin, position: { x: 0, y: 2, z: 0 } };
  return admitted(AutoMovieMotionProp.fracture({
    source: {
      entity: rig("block"), start: 0, end: 1, cycles: [], instants: [],
      pose: () => ({ root, links: {}, travels: {} }), rate: () => null,
    },
    time: 0,
    geometry: { corners, sites: [{ x: 0.25, y: 0.5, z: 0.5 }, { x: 0.75, y: 0.5, z: 0.5 }] },
  }));
}

/** Aim a real pass through a fixed aperture, then score the released sphere. */
function goals() {
  const model = admitted(AutoMovieArchetypeSphericalBall.create({ id: "ball", kind: "basketball" }));
  const goal: IAutoMovieMotionHumanProp = {
    subject: "goal", fixed: true, points: {},
    frame: { position: { x: 0, y: 0, z: 1.55 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
    affordances: [{ id: "mouth", kind: "aperture", frame: rest(), extent: null, width: 3, height: 2 }],
  };
  const film = admitted(AutoMovieMotionHumanPerformance.prepare({
    seed: "court-pass",
    performers: [{
      subject: "passer", body: PlaygroundBodies.get("m1").body, at: origin.position, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [goal, {
      subject: "ball",
      frame: { ...origin, position: { x: -0.26, y: 0.96 - model.dimensions.diameter! / 2, z: 0.42 } },
      points: {}, affordances: model.affordances, shapes: model.shapes(), body: model.body,
      held: { subject: "passer", side: "right", site: "grip" },
    }],
    composition: AutoMovieMotionHumanChain.subject("passer").play({
      name: "ballSport", anchor: "pass", template: AutoMovieMotionHumanCourt.chestPass,
      params: { prop: "ball", at: { x: 0, y: 1.32, z: 2.2 } },
    }).node,
  }));
  const cues = admitted(AutoMovieMotionProp.goals({ film, ball: "ball", goal }));
  const read = film.prop("ball");
  return { duration: film.end, read: (t: number) => ({ ball: read(t), scored: cues[0] !== undefined && t >= cues[0].time }) };
}

/** Include each reader's real simulation or launch in its preparation cost. */
export const propFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionArcheryFlight.solveAim": () => {
    const start: IAutoMovieVector3 = { x: 0, y: 1.5, z: 0 };
    const solved = admitted(AutoMovieMotionArcheryFlight.solveAim({
      origin: start,
      target: { x: 0, y: 1.5, z: 25 },
      speed: 55,
      carrierVelocity: { x: 0, y: 0, z: 4.5 },
    }));
    const flight = admitted(AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin: start,
      velocity: solved.velocity,
      start: 0,
      duration: solved.time,
      length: 0.78,
      floor: 0,
    }));
    return { duration: solved.time, read: (t: number) => ({ solved, arrow: flight.at(t).transform }) };
  },
  "AutoMovieMotionArcheryFlight.prepareTrajectory": () => {
    const flight = admitted(AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin: { x: 0, y: 1.5, z: 0 },
      velocity: { x: 0, y: 8, z: 45 },
      start: 0,
      duration: 1.5,
      length: 0.78,
      floor: 0,
    }));
    return { duration: flight.end, read: (t: number) => flight.at(t) };
  },
  "AutoMovieMotionArcheryFlight.prepare": () => {
    const arrow = admitted(AutoMovieArchetypeArrow.create({ id: "arrow", model: "westminster" }));
    const length: number = arrow.dimensions.length!;
    const targetPoint: IAutoMovieVector3 = { x: 0, y: 1.5, z: 25 };
    const solved = admitted(AutoMovieMotionArcheryFlight.solveAim({
      origin: { x: 0, y: 1.5, z: 0 },
      target: targetPoint,
      speed: 55,
    }));
    const nockOrigin: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      { x: 0, y: 1.5, z: 0 },
      AutoMovieGeometryVector3.normalize(solved.velocity),
      -length,
    );
    const plan = admitted(AutoMovieMotionArcheryFlight.prepare({
      entity: AutoMovieCoreEntity.fromModel(arrow),
      motion: {
        origin: nockOrigin,
        velocity: solved.velocity,
        start: 0,
        duration: 2.0,
        length,
        floor: 0,
        targets: [{
          kind: "plane",
          id: "bull",
          point: targetPoint,
          normal: { x: 0, y: 0, z: -1 },
          radius: 0.6,
        }],
      },
    }));
    return { duration: plan.end, read: (t: number) => plan.pose(t).root };
  },
  "AutoMovieMotionProp.bake": () => deck("bake"),
  "AutoMovieMotionProp.pocketed": () => deck("pocketed"),
  "AutoMovieMotionProp.toppled": () => deck("toppled"),
  "AutoMovieMotionProp.goals": goals,
  "AutoMovieMotionProp.fractureFall": () => {
    const plan = admitted(AutoMovieMotionProp.fractureFall({ source: split(), end: 0.5, floor: 0 }));
    return { duration: plan.end, read: plan.at };
  },
  "AutoMovieMotionProp.fractureSeparate": () => {
    const plan = admitted(AutoMovieMotionProp.fractureSeparate({
      source: split(), end: 0.5, floor: 0, velocities: [{ x: -0.4, z: 0 }, { x: 0.4, z: 0 }],
    }));
    return { duration: plan.end, read: plan.at };
  },
  "AutoMovieMotionProp.fractureSettle": () => {
    const plan = admitted(AutoMovieMotionProp.fractureSettle({ source: split(), end: 1, floor: 0 }));
    return { duration: plan.end, read: plan.at };
  },
  "AutoMovieMotionProp.vegetation": () => {
    const plan = admitted(AutoMovieMotionProp.vegetation({
      branch: {
        base: origin.position, direction: { x: 0, y: 1, z: 0 }, length: 2,
        radius: 0.1, tip: 0.08, stiffness: 1e7, density: 600, leaves: 0.4, damping: 0.2,
      },
      wind: { mean: { x: 8, y: 0, z: 0 }, gusts: { intensity: 0.12, length: 4, seed: "garden" } },
    }));
    return { duration: 3, read: (t: number) => plan(t).tip };
  },
};
