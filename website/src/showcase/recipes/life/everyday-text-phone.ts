import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import { AutoMovieMotionAttention, AutoMovieMotionFingerActs } from "@automovie/motions";
import { type ISceneRecipe, FREE, frame, mark, place, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";
import { carry } from "./handheld";

export function recipe(seed: number): ISceneRecipe {
  const screen = frame("phone", "face");
  return {
    actors: [actor],
    props: [
      { model: AutoMovieArchetypePhone.create({ id: "phone" }, seed) },
    ],
    statements: [
      stand(body),
      carry("phone", "left"),
      AutoMovieMotionFingerActs.text({
        id: "message", from: mark("start", 0.28), stance: FREE, returns: [],
        places: [{ end: frame("phone"), target: { type: "offset", from: { type: "world" }, by: place(0.045, 1.24, 0.36, 180).place }, arrives: 0.61, stance: FREE }],
        voices: [{
          id: "thumb", end: frame(body, "rightThumbPad"), force: null, clear: 0.006, hold: pivot,
          sites: [
            { on: offset(screen, -0.017, 0, -0.021), when: 0.93, lasts: 0.1 },
            { on: offset(screen, 0.012, 0, -0.028), when: 0.22, lasts: 0.09 },
            { on: offset(screen, -0.006, 0, -0.019), when: 0.19, lasts: 0.11 },
            { on: offset(screen, 0.021, 0, -0.035), when: 0.35, lasts: 0.16 },
          ],
        }],
      }),
      AutoMovieMotionAttention.attend({
        id: "read", body, from: mark("message/begin"), toward: screen, arrives: 0.47, follows: 0.3, lasts: mark("message/end"),
      }),
    ],
    end: mark("message/end", 0.64),
    events: [
      { id: "read/turned", label: "Read screen" },
      { id: "message/way/taps/way/thumb/contact0", label: "First key" },
      { id: "message/typed", label: "Send" },
    ],
    checks: [
      "Compare the thumb pad with the four contact marks.",
      "Check that the left hand carries the phone through the last tap.",
    ],
    camera: { eye: { x: -1.09, y: 1.61, z: 1.36 }, target: { x: 0, y: 1.31, z: 0.23 } },
  };
}
