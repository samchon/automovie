import { AutoMovieArchetypeHandFan } from "@automovie/archetypes";
import { AutoMovieMotionContact } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { grip, point } from "./handling";
import { satin } from "./satin";
import { stroke } from "./tools";

export function recipe(seed: number): ISceneRecipe {
  const fan = AutoMovieArchetypeHandFan.REFERENCE.folding;
  return {
    actors: [{ id: "guest", x: 0, z: 0, facing: 0 }],
    props: satin([{ model: AutoMovieArchetypeHandFan.create({ ...fan, id: "fan", kind: "folding" }, seed) }]),
    statements: [
      stand("guest"),
      AutoMovieMotionContact.drive({
        id: "open", from: START, ...grip("guest", "right", frame("fan", "grip")), stance: FREE,
        coordinate: { body: "fan", of: "spread" }, pace: { type: "eased" }, lasts: null,
        values: [{ value: fan.openAngle, when: 0.57 }],
      }),
      stroke(frame("fan", "tip"), point(-0.18, 1.49, 0.23), [point(-0.17, 1.35, 0.46)],
        5, 0.5, mark("open/value0")),
    ],
    end: mark("work/end", 0.18),
    events: [
      { id: "open/value0", label: "Spread the ribs" },
      { id: "work/ready", label: "Lift the fan to the cheek" },
      { id: "work/done", label: "Finish the fifth flick" },
    ],
    checks: ["Look for motion at the wrist and a clear gap between the ribs and the face."],
  };
}
