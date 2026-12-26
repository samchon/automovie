import { AutoMovieArchetypeHandgun, AutoMovieArchetypeTarget } from "@automovie/archetypes";
import { AutoMovieMotionPistol } from "@automovie/motions";

import { START, frame, mark, place, stand, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const raise = mark("ready/shown", 0.45);
  const held = {
    body: "performer", gun: "prop", side: "right", toward: frame("mark", "face"),
    reach: 0.56, arrives: 0.86, tolerance: 3, stood: START,
    grips: { primary: { radius: 0.025, round: -80 }, support: { radius: 0.05, round: 70 } },
    closing: { handArrives: 0.24, handCloses: 0.17, supportCloses: 0.21, looksArrives: 0.42, indexArrives: 0.12 },
  } as const;
  return {
    actors: [{ id: "performer", x: 0, z: 0, facing: 0 }],
    props: [
      { model: AutoMovieArchetypeHandgun.create({
          id: "prop", frame: "compact", ...AutoMovieArchetypeHandgun.REFERENCE.compact,
        }, seed), start: place(-0.18, 1.07, 0.36) },
      { model: AutoMovieArchetypeTarget.create({ id: "mark", kind: "archery", ...AutoMovieArchetypeTarget.REFERENCE.archery }, seed),
        start: place(0, 0, 5.3, 180), fixed: true },
    ],
    statements: [
      stand("performer"),
      AutoMovieMotionPistol.carry({
        ...held, id: "ready", from: START, until: raise, how: AutoMovieMotionPistol.READY_CARRIAGES.lowReady,
      }),
      AutoMovieMotionPistol.fire({
        ...held, id: "cue", from: raise, travel: AutoMovieArchetypeHandgun.REFERENCE.compact.triggerTravel,
        lock: 0.02, breaks: 0.47, recovers: 0.48, stays: 0.46,
        trigger: { meets: 0.29, releases: 0.23 },
        kick: { move: { x: 0, y: 0.015, z: -0.04 }, turn: { x: -9, y: 0, z: 0 }, rises: 0.09, returns: 0.37 },
        shots: [],
      }),
    ],
    end: mark("cue/end", 0.23),
    events: [
      { id: "ready/shown", label: "Low ready" },
      { id: "cue/shown", label: "Sight picture" },
      { id: "cue/launch", label: "Recoil cue" },
      { id: "cue/end", label: "Settle" },
    ],
    checks: ["Watch the support hand stay with the grip.", "Inspect the wrists and the sight line after the simulated recoil."],
    camera: { eye: { x: -2.4, y: 1.52, z: -0.75 }, target: { x: 0, y: 1.3, z: 0.35 } },
  };
}
