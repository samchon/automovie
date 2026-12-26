import { AutoMovieArchetypeChoppingBlock, AutoMovieArchetypeSledgehammer } from "@automovie/archetypes";

import { type ISceneRecipe, frame, mark, place, stand } from "../../catalog/stage";
import { offset, point } from "./handling";
import { satin } from "./satin";
import { hold, stroke } from "./tools";

export function recipe(seed: number): ISceneRecipe {
  const handle = frame("hammer", "grip");
  return {
    actors: [{ id: "smith", x: 0, z: 0, facing: 0 }],
    props: satin([
      {
        model: AutoMovieArchetypeChoppingBlock.create({ ...AutoMovieArchetypeChoppingBlock.REFERENCE, id: "block" }, seed),
        fixed: true, start: place(-0.1, 0, 0.92),
      },
      { model: AutoMovieArchetypeSledgehammer.create({
        id: "hammer", kind: "sledgehammer", ...AutoMovieArchetypeSledgehammer.REFERENCE.sledgehammer,
      }, seed) },
    ]),
    statements: [
      stand("smith"),
      hold("smith", "right", handle), hold("smith", "left", offset(handle, 0, 0, 0.17)),
      stroke(frame("hammer", "face"), point(-0.2, 2.05, 0.27), [
        point(-0.16, 1.45, 1), frame("block", "top"), point(-0.12, 0.91, 0.98),
      ], 1, 1.8),
    ],
    end: mark("work/end", 0.22),
    events: [
      { id: "work/ready", label: "Wind up overhead" },
      { id: "work/done", label: "Recover after the blow" },
    ],
    camera: { eye: { x: -3.5, y: 1.25, z: 1.4 }, target: { x: 0, y: 1, z: 0.4 } },
    checks: ["Inspect the two hands and the hammer face as it meets the top of the block."],
  };
}
