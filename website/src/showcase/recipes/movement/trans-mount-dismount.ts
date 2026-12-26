import { AutoMovieArchetypeBicycle } from "@automovie/archetypes";
import { AutoMovieMotionMount } from "@automovie/motions";

import { START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const fixed = { type: "held", value: 0 } as const;
  const pin = { x: fixed, y: fixed, z: fixed };
  const saddle = {
    body: "cyclist", on: frame("bike", "seat"), side: "left", mount: "bike",
    holds: [
      { a: frame("bike", "leftGrip"), b: frame("cyclist", "leftPalm") },
      { a: frame("bike", "rightGrip"), b: frame("cyclist", "rightPalm") },
    ],
    step: { a: frame("bike", "leftPedal"), b: frame("cyclist", "leftToePads") },
    rests: { a: frame("bike", "rightPedal"), b: frame("cyclist", "rightToePads") },
    seatHold: pin, clears: 0.035,
  } as const;
  const leave = mark("mount/seated", 0.84);
  return {
    actors: [{ id: "cyclist", x: 0.43, z: -0.12, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeBicycle.create({ ...AutoMovieArchetypeBicycle.REFERENCE, id: "bike" }, seed),
      fixed: true, start: { ...place(0, 0, 0), values: [{ of: "crank", value: 180 }] },
    }],
    statements: [
      AutoMovieMotionMount.mount({
        ...saddle, id: "mount", from: START, until: leave,
        times: { holds: 0.72, steps: 0.56, rises: 0.61, behind: 0.51, over: 0.58, planted: 0.5, seated: 0.45 },
      }),
      AutoMovieMotionMount.dismount({
        ...saddle, id: "leave", from: leave, onto: ["floor"], footHold: pin,
        landing: { out: 0.44, otherAhead: 0.17, sideAhead: -0.06, hipsAhead: 0.04 },
        times: { rises: 0.45, over: 0.63, behind: 0.58, down: 0.65, lands: 0.45, stands: 0.51 },
      }),
    ],
    end: mark("leave/stands", 0.4),
    events: [
      { id: "mount/steps", label: "Near foot on pedal" },
      { id: "mount/over", label: "Leg above saddle" },
      { id: "mount/seated", label: "Both feet on pedals" },
      { id: "leave/behind", label: "Swing off" },
      { id: "leave/stands", label: "On the ground" },
    ],
    checks: ["Inspect saddle clearance on both crossings.", "Watch which foot bears the rider and when the hands release."],
    camera: { eye: { x: 3.95, y: 1.52, z: -1.55 }, target: { x: 0, y: 1, z: 0 } },
  };
}
