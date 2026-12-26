import { AutoMovieArchetypeCamera } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionReach } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { offset } from "./handling";
import { satin } from "./satin";
import { look } from "./social";
import { hold } from "./tools";

export function recipe(seed: number): ISceneRecipe {
  const finder = frame("camera", "viewfinder");
  return {
    actors: [{ id: "photographer", x: 0, z: 0, facing: 0 }],
    props: satin([{ model: AutoMovieArchetypeCamera.create({ id: "camera", model: "x100vi" }, seed) }]),
    statements: [
      stand("photographer"),
      hold("photographer", "right", frame("camera", "grip")),
      hold("photographer", "left", frame("camera", "support")),
      AutoMovieMotionReach.bring({
        id: "frame", from: START, end: finder, target: offset(frame("photographer", "rightEye"), 0, 0, 0.03),
        arrives: 0.94, stays: null, stance: FREE,
      }),
      look("photographer", finder, mark("frame/arrival")),
      AutoMovieMotionContact.press({
        id: "shutter", from: mark("frame/arrival"), end: frame("photographer", "rightIndexPad"),
        sites: [{ on: frame("camera", "button"), when: 0.55, lasts: 0.11 }], force: null, clear: 0.006,
      }),
    ],
    end: mark("shutter/end", 0.45),
    camera: { eye: { x: -1.55, y: 1.65, z: 1.16 }, target: { x: 0, y: 1.38, z: 0.15 } },
    events: [
      { id: "frame/arrival", label: "Line up the viewfinder" },
      { id: "shutter/contact0", label: "Press the shutter" },
      { id: "shutter/end", label: "Release the button" },
    ],
    checks: ["Watch the index pad separately from the grip and the lens support."],
  };
}
