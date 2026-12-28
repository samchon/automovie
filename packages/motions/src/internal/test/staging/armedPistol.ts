import { AutoMovieArchetypeHandgun, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieStagingBody, IAutoMovieStagingGroup } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";
import { STAGE_START } from "./STAGE_START";
import { placeAthlete } from "./placeAthlete";
import { playActs } from "./playActs";
import { limbsOf } from "../../whole-body/limbsOf";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionPistol } from "../../../templates/archery/AutoMovieMotionPistol";

/** The primary grasp places the pistol from the first instant on either side. */
export function armed() {
  const person = placeAthlete("a", "m-average", "aim");
  const gun = AutoMovieArchetypePart.model("gun", AutoMovieArchetypePart.use(AutoMovieArchetypeHandgun.part({ frame: "fullSize", model: "g17", gripDepth: 0.05, triggerTravel: 0.012 }), { seed: 1 }));
  const body: IAutoMovieStagingBody = {
    id: gun.id, rig: { type: "reference", target: "part-model", id: gun.id },
  };
  return { bodies: [{ ...person, fixed: true }, body], declarations: [gun] };
}

/** The slide stays shut all the time. */
export const SHUT = AutoMovieMotionPosture.show({ id: "shut", from: STAGE_START, bends: [{ coordinate: { body: "gun", of: "slide" }, value: 0 }], arrives: 0, lasts: null });

/** An act with a pistol of one person who fires it with the one hand and with the other. */
export function onBoth(act: (side: AutoMovieBodySide) => IAutoMovieStagingGroup) {
  const plays = (side: AutoMovieBodySide) => playActs({ seconds: 2, ...armed(), statements: [act(side), SHUT] }, tracePistol);
  return { left: plays("left"), right: plays("right") };
}

/** Distinguish the initial grasp from the pose on each side of the handover from aim to recoil. */
export function tracePistol(played: Required<IPlayedActs>): string {
  const { motion, report, reader } = played;
  const person = motion.bodies.findIndex(({ id }) => id === "a");
  const gun = motion.bodies.findIndex(({ id }) => id === "gun");
  const clock = motion.instants.flatMap(({ statement: { path }, second }) =>
    path.length === 2 && (path[0] === "fires" || path[0] === "raises") ? [{ name: path[1], second }] : []);
  const launch = clock.find(({ name }) => name === "launch")?.second;
  const grasp = report.statements.find(({ statement }) => statement.path.includes("held") && statement.path.at(-1) === "holds");
  const initial = reader.read({ second: 0, side: "right" });
  const palms = initial.bodies[person]?.type === "present" ? played.pose("a", initial) : null;
  const grip = initial.bodies[gun]?.type === "present" ? played.pose("gun", initial)("grip") : null;
  // The grip site alone is not the contact. The primary and supporting
  // hands have different offsets and orientations around that site.
  const holds = motion.relations.flatMap(({ statement, interval, a, b }) => {
    if (statement.path.at(-1) !== "holds" ||
        !statement.path.some((part) => part === "held" || part === "helped")) return [];
    const samples = (["left", "right"] as const).map((side) => {
      const sample = reader.read({ second: interval.start, side, rates: true });
      const frames = [a, b].map((frame) => {
        if (frame.type !== "fixed") return null;
        const state = sample.bodies[frame.body];
        if (state?.type !== "present") return null;
        const i = 7 * frame.link;
        const f = state.frames;
        const link = {
          position: { x: f[i]!, y: f[i + 1]!, z: f[i + 2]! },
          rotation: { x: f[i + 3]!, y: f[i + 4]!, z: f[i + 5]!, w: f[i + 6]! },
        };
        return AutoMovieGeometryRigidTransform.prepareCompose(link)(frame.transform);
      });
      return { side, frames };
    });
    return [{ statement, interval, samples }];
  });
  const shown = clock.find(({ name }) => name === "shown")?.second;
  const arm = motion.bodies[person]?.rig.coordinates.flatMap(({ of, axis }, index) =>
    /UpperArm|LowerArm|Hand$|waist|chest|neck|head|Eye$/.test(of) ? [{ of, axis, index }] : []) ?? [];
  const times = new Set<number>();
  if (typeof shown === "number") times.add(shown);
  times.add(motion.interval.end);
  for (const { statement, answers } of report.statements) {
    if (statement.path.at(-1) !== "holds") continue;
    for (const { worst, outcome } of answers) if (outcome.type !== "met") {
      if (worst !== null) times.add(worst);
    }
  }
  const arms = [...times].flatMap((second) => (["left", "right"] as const).map((side) => {
    const sample = reader.read({ second, side, rates: true });
    const state = sample.bodies[person];
    if (state?.type !== "present") return { second, side, absent: true };
    const at = played.pose("a", sample);
    return {
      second, side, values: arm.map(({ index }) => state.values[index]), rates: arm.map(({ index }) => state.rates?.[index]),
      left: at("leftPalm").position, right: at("rightPalm").position,
      grip: sample.bodies[gun]?.type === "present" ? played.pose("gun", sample)("grip").position : null,
    };
  }));
  const seam = launch === null || launch === undefined ? [] : (["left", "right"] as const).map((side) => {
    const sample = reader.read({ second: launch, side, rates: true });
    const state = sample.bodies[person];
    const joints = state?.type === "present" ? motion.bodies[person]!.rig.coordinates.flatMap(({ of, axis }, index) =>
      of === "waist" || of === "chest" ? [{ of, axis, value: state.values[index], rate: state.rates?.[index] }] : []) : [];
    const sight = sample.bodies[gun]?.type === "present" ? played.pose("gun", sample)("sight") : null;
    return { side, joints, sight };
  });
  const torso = motion.bodies[person];
  const outgoing = launch === null || launch === undefined || !torso ? [] : torso.rig.coordinates.flatMap(({ of, axis }, index) => {
    if (of !== "waist" && of !== "chest") return [];
    const curve = motion.curves[torso.coordinates[index]!];
    if (!curve || curve.kind !== "scalar") return [];
    const next = curve.times.findIndex((time) => time > launch);
    if (next <= 0) return [];
    const from = curve.times[next - 1]!;
    const to = curve.times[next]!;
    const at = 4 * (next - 1);
    const start = 2 * curve.coefficients[at + 2]!;
    const end = start + 6 * (to - from) * curve.coefficients[at + 3]!;
    return [{ of, axis, from, to, start, end }];
  });
  return JSON.stringify({
    clock, axes: arm.map(({ of, axis }) => of + "." + axis), arms,
    outgoing, seam, grip, left: palms?.("leftPalm"), right: palms?.("rightPalm"),
    initial: grasp?.answers.filter(({ interval }) => interval.start === 0), holds,
    start: motion.bodies[gun]?.start?.root, placements: motion.bodies[gun]?.placements,
  }, (_, value: unknown) => typeof value === "number" ? String(value) : value);
}

const GRIPS = { primary: { radius: 0.019, round: 65 }, support: { radius: 0.036, round: 100, x: -0.012 } } as const;
export const KICK: AutoMovieMotionPistol.IKick = { move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -8, y: 0, z: 0 }, rises: 0.05, returns: 0.25 };
const CLOSING: AutoMovieMotionPistol.IClosing = { handArrives: 0.1, handCloses: 0.2, supportCloses: 0.2, looksArrives: 0.5, indexArrives: 0.2, depth: 0.002, spread: 0.015 };
export const START = { from: STAGE_START, body: "a", gun: "gun", grips: GRIPS, reach: limbsOf("a").arm(0.75), arrives: 0.6, tolerance: 2, closing: CLOSING } as const;
