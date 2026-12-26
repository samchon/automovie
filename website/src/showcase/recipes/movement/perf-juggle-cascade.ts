import { AutoMovieArchetypeBall } from "@automovie/archetypes";
import type { AutoMovieMotionReach } from "@automovie/motions";
import { AutoMovieMotionJuggling } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, place, stand } from "../../catalog/stage";
import { point } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  const balls = [
    { id: "red", color: "#D74C39" }, { id: "gold", color: "#FFC34A" }, { id: "blue", color: "#4395BA" },
  ] as const;
  const palm = (side: "left" | "right") => frame("juggler", side + "Palm");
  const caught = (side: "left" | "right", id: string, x = 0) => ({
    a: { type: "offset", from: palm(side), by: place(x, 0.035, 0).place } as const,
    b: frame(id, "grip"),
  });
  // Six catches restore all three balls to their original hands.
  const holds = [caught("right", "red", -0.035), caught("left", "gold"), caught("right", "blue", 0.035)];
  const tosses = [
    ["right", "red"], ["left", "gold"], ["right", "blue"],
    ["left", "red"], ["right", "gold"], ["left", "blue"],
  ] as const;
  const [first, ...more] = tosses.flatMap(([side], i): AutoMovieMotionReach.IRepeat.IPlace[] => {
    const sign = side === "left" ? 1 : -1;
    const end = palm(side);
    return [
      { end, target: point(sign * 0.31, 1.08, 0.37), share: i / 6, sets: null },
      { end, target: point(sign * 0.14, 1.21, 0.38), share: (i + 0.68) / 6, sets: null },
    ];
  });
  return {
    actors: [{ id: "juggler", x: 0, z: 0, facing: 0 }],
    props: balls.map(({ id, color }) => ({
      model: AutoMovieArchetypeBall.create({ id, color, diameter: 0.07, mass: 0.105 }, seed),
    })),
    statements: [
      stand("juggler"),
      AutoMovieMotionJuggling.juggle({
        id: "cascade", from: START, prepares: 0.65, before: holds, after: holds, lasts: 0.6, stance: FREE,
        pattern: {
          places: [first!, ...more], period: { least: 1.62, most: 1.62 }, count: 2,
          touches: tosses.map(([side, id], i) => ({
            ...caught(side, id), sets: null, from: i / 6, to: (i + 0.68) / 6,
          })),
        },
      }),
      { type: "instant", id: "return", bounds: [{ after: mark("cascade/thrown"), least: 0.81, most: 0.81 }] },
    ],
    end: mark("cascade/end"),
    events: [
      { id: "cascade/thrown", label: "First exchange" },
      { id: "return", label: "Red changes hands" },
      { id: "cascade/caught", label: "Gather three balls" },
      { id: "cascade/end", label: "Hold" },
    ],
    checks: ["Follow the red ball through each alternating catch.", "Inspect the crossing arcs and both hands at the final gather."],
    camera: { eye: { x: 0.4, y: 1.45, z: 3.2 }, target: { x: 0, y: 1.1, z: 0.15 } },
  };
}
