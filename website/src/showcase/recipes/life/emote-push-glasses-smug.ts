import { AutoMovieArchetypeSpectacles } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionSign } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, times } from "./performer";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [actor],
    props: [
      {
        model: AutoMovieArchetypeSpectacles.create({ id: "glasses", ...AutoMovieArchetypeSpectacles.REFERENCE }, seed),
      },
    ],
    statements: [
      stand(body),
      AutoMovieMotionContact.rest({
        id: "wear", from: START, a: frame(body, "noseBridge"), b: frame("glasses", "wear"),
        stance: FREE, lasts: null,
      }),
      AutoMovieMotionSign.phrase({
        id: "adjust", body, from: mark("start", 0.37), side: "right",
        signs: [
          { sign: "pushGlasses", times: times(0.52, 0.26, 0.42, 0.5, 0.64) },
          { sign: "liftChin", times: times(0.34, 0.75, 0.76), face: { mouthSmileLeft: 0.52, mouthSmileRight: 0.12 } },
        ],
      }),
    ],
    end: mark("adjust/end", 0.32),
    events: [
      { id: "adjust/shown0", label: "Touch the bridge" },
      { id: "adjust/shown1", label: "Chin up" },
      { id: "adjust/end", label: "Release" },
    ],
    checks: [
      "Watch the right index finger pass the bridge of the spectacles.",
      "Check the frame stays on the nose through the asymmetric smile.",
    ],
    camera: { eye: { x: -0.6, y: 1.62, z: 1.35 }, target: { x: 0, y: 1.51, z: 0 } },
  };
}
