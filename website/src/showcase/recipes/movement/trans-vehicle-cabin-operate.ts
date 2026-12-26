import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { AutoMovieMotionVehicleCabin } from "@automovie/motions";

import { START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const beat = (name: string, arrives: number) => ({
    name, arrives, root: null, named: [], joints: [], free: [], sets: null, turns: null,
  });
  const join = (site: string, end: string, from = "seat", to: string | null = null, sets = "begin") => ({
    a: frame("car", site), b: frame("driver", end), from, to, sets,
  });
  const drive = (of: string, first: string, last: string, value: number): AutoMovieMotionVehicleCabin.IDriven => ({
    coordinate: { body: "car", of }, pace: { type: "eased" },
    values: [{ beat: first, value: 0 }, { beat: last, value }, { beat: "park", value: 0 }],
  });
  return {
    actors: [{
      id: "driver", x: 0.408, z: 0.5869, y: AutoMovieArchetypeCar.FLOOR, facing: 0,
      values: (["left", "right"] as const).flatMap((side) => [
        { of: side + "UpperLeg", axis: "flexion", value: 104 },
        { of: side + "LowerLeg", axis: "flexion", value: 104 },
        { of: side + "UpperArm", axis: "x", value: 48 },
        { of: side + "LowerArm", axis: "flexion", value: 62 },
      ]),
    }],
    props: [{
      model: AutoMovieArchetypeCar.create({
        ...AutoMovieArchetypeCar.REFERENCE.sedan, id: "car", kind: "sedan", model: "corolla",
        cockpit: { transmission: "automatic", start: "button", parkingBrake: "button" },
      }, seed),
      fixed: true, start: { ...place(0, 0, 0), values: [{ of: "driverDoor", value: 48 }] },
    }],
    statements: [
      AutoMovieMotionVehicleCabin.operate({
        id: "drive", from: START, aims: [], returns: [], bearings: [],
        goes: {
          beats: [beat("seat", 1.3), beat("steer", 0.89), beat("grip", 0.56), beat("shift", 0.48), beat("park", 0.97)],
          contacts: [
            join("driverSeat", "seat"), join("driverLeftRest", "leftSole"),
            join("leftSteeringGrip", "leftPalm"), join("rightSteeringGrip", "rightPalm", "seat", "steer"),
            join("gearKnob", "rightPalm", "grip", null, "steer"), join("accelerator", "rightToePads"),
          ],
          balanced: [],
        },
        drives: [
          drive("wheel", "seat", "steer", 35), drive("accelerator", "seat", "steer", 0.024),
          drive("gearSelector", "grip", "shift", 9),
        ],
      }),
    ],
    end: mark("drive/end", 0.35),
    events: [
      { id: "drive/way/goes/seat", label: "Driver in position" },
      { id: "drive/way/goes/steer", label: "Steer and depress the pedal" },
      { id: "drive/way/goes/grip", label: "Hand leaves the rim" },
      { id: "drive/way/goes/shift", label: "Move the selector" },
      { id: "drive/worked", label: "Pedal released" },
    ],
    checks: ["Inspect the wheel hand and wrist at maximum steering lock.", "Follow the other hand from rim to selector and check the pedal."],
    camera: { eye: { x: 1.7, y: 1.27, z: -0.68 }, target: { x: 0.32, y: 0.89, z: 0.06 } },
  };
}
