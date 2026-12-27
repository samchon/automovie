import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";

import { ORIGIN } from "../../statement/ORIGIN";
import type { IPlayedActs } from "./IPlayedActs";
import { STAGE_START } from "./STAGE_START";
import { placeAthlete } from "./placeAthlete";
import { placeModel } from "./placeModel";
import { playActs } from "./playActs";
import { limbsOf } from "../../whole-body/limbsOf";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { AutoMovieMotionPistol } from "../../../templates/archery/AutoMovieMotionPistol";

/** One person who stays where they stand, and a pistol beside them. */
export function armed() {
  const person = placeAthlete("a", "m-average", "aim");
  const gun = placeModel({ declaration: AutoMovieArchetypeHandgun.create({ id: "gun", frame: "fullSize", model: "g17", gripDepth: 0.05, triggerTravel: 0.012 }, 1), at: ORIGIN });
  return { bodies: [{ ...person, fixed: true }, gun.body], declarations: [gun.declaration] };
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
  const seam = launch === null || launch === undefined ? [] : (["left", "right"] as const).map((side) => {
    const sample = reader.read({ second: launch, side, rates: true });
    const state = sample.bodies[person];
    const joints = state?.type === "present" ? motion.bodies[person]!.rig.coordinates.flatMap(({ of, axis }, index) =>
      of === "waist" || of === "chest" ? [{ of, axis, value: state.values[index], rate: state.rates?.[index] }] : []) : [];
    const sight = sample.bodies[gun]?.type === "present" ? played.pose("gun", sample)("sight") : null;
    return { side, joints, sight };
  });
  return JSON.stringify({
    clock, grip, left: palms?.("leftPalm"), right: palms?.("rightPalm"),
    initial: grasp?.answers.filter(({ interval }) => interval.start === 0), holds, seam,
    start: motion.bodies[gun]?.start?.root, placements: motion.bodies[gun]?.placements,
  }, (_, value: unknown) => typeof value === "number" ? String(value) : value);
}

const GRIPS = { primary: { radius: 0.019, round: 65 }, support: { radius: 0.036, round: 100, x: -0.012 } } as const;
export const KICK: AutoMovieMotionPistol.IKick = { move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -8, y: 0, z: 0 }, rises: 0.05, returns: 0.25 };
const CLOSING: AutoMovieMotionPistol.IClosing = { handArrives: 0.1, handCloses: 0.2, supportCloses: 0.2, looksArrives: 0.5, indexArrives: 0.2 };
export const START = { from: STAGE_START, body: "a", gun: "gun", grips: GRIPS, reach: limbsOf("a").arm(0.75), arrives: 0.6, tolerance: 2, closing: CLOSING } as const;
