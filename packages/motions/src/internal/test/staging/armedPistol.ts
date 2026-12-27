import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieStagingGroup } from "@automovie/interface";

import { ORIGIN } from "../../statement/ORIGIN";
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
  const plays = (side: AutoMovieBodySide) => playActs({ seconds: 2, ...armed(), statements: [act(side), SHUT] });
  return { left: plays("left"), right: plays("right") };
}

const GRIPS = { primary: { radius: 0.019, round: 65 }, support: { radius: 0.036, round: 100, x: -0.012 } } as const;
export const KICK: AutoMovieMotionPistol.IKick = { move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -8, y: 0, z: 0 }, rises: 0.05, returns: 0.25 };
const CLOSING: AutoMovieMotionPistol.IClosing = { handArrives: 0.1, handCloses: 0.2, supportCloses: 0.2, looksArrives: 0.5, indexArrives: 0.2 };
export const START = { from: STAGE_START, body: "a", gun: "gun", grips: GRIPS, reach: limbsOf("a").arm(0.75), arrives: 0.6, tolerance: 2, closing: CLOSING } as const;
