import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { prepareReferenceBoardBindings } from "./prepareReferenceBoardBindings";
import { prepareReferenceBoardEdge } from "./prepareReferenceBoardEdge";

const front = { x: 0, y: 0.027, z: -0.265 };
const rear = { x: 0, y: 0.027, z: 0.265 };
const left = { x: 0.125, y: 0, z: 0 };
const right = { x: -0.125, y: 0, z: 0 };
const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };
const rotation = { x: 0, y: 0, z: Math.sin(Math.PI / 12), w: Math.cos(Math.PI / 12) };
const frame = (film: number): IAutoMovieRigidTransform => ({
  position: { x: film, y: 0.0625, z: 0 },
  rotation,
});
const affordances: readonly IAutoMovieAffordance[] = [
  { id: "frontBinding", kind: "surface", frame: { translation: front, rotation: identity, scale: unit }, extent: null },
  { id: "rearBinding", kind: "surface", frame: { translation: rear, rotation: identity, scale: unit }, extent: null },
  { id: "leftEdge", kind: "socket", frame: { translation: left, rotation: identity, scale: unit }, extent: null },
  { id: "rightEdge", kind: "socket", frame: { translation: right, rotation: identity, scale: unit }, extent: null },
];
const prop = AutoMovieMotionHumanObject.prop(
  "board",
  { affordances },
  { type: "rigid", ...frame(0) },
  (film) => ({ type: "rigid", ...frame(film) }),
);
const reader: IAutoMovieMotionHumanPropReader = {
  prop,
  frame: (film) => prop.motion?.(film) ?? prop.frame,
};
const bare: IAutoMovieMotionHumanPropReader = {
  prop: { subject: "bare", frame: frame(0), points: {} },
  frame,
};
const context = {
  offset: 4,
  prop(subject: string): IAutoMovieMotionHumanPropReader {
    if (subject === "board") return reader;
    if (subject === "bare") return bare;
    throw Error("Missing prop " + subject);
  },
  entry: {
    feet: {
      left: { ankle: { x: 0, y: 0, z: 0.2 } },
      right: { ankle: { x: 0, y: 0, z: -0.2 } },
    },
  },
};

function expected(film: number, local: IAutoMovieVector3): IAutoMovieVector3 {
  const cos30 = Math.sqrt(3) / 2;
  return {
    x: film + local.x * cos30 - local.y / 2,
    y: 0.0625 + local.x / 2 + local.y * cos30,
    z: local.z,
  };
}

function equalPosition(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert(
    Math.hypot(
      actual.x - expected.x,
      actual.y - expected.y,
      actual.z - expected.z,
    ) < 1e-12,
  );
}

test("staggered ankles choose distinct stock pads carried by the rolled board", (): void => {
  const read = prepareReferenceBoardBindings(context, { board: "board" });
  for (const time of [1, 0, 0.5, 1]) {
    const result = read(time);
    assert(result.success);
    equalPosition(result.left.position, expected(4 + time, rear));
    equalPosition(result.right.position, expected(4 + time, front));
    assert(Math.abs(result.left.position.z - result.right.position.z - 0.53) < 1e-12);
    equalPosition(
      AutoMovieEngineQuaternion.rotateVector(result.left.rotation, { x: 0, y: 1, z: 0 }),
      { x: -0.5, y: Math.sqrt(3) / 2, z: 0 },
    );
  }
});

test("ties put the left ankle on the front pad", (): void => {
  const ankle = { x: 0, y: 0, z: 0 };
  const read = prepareReferenceBoardBindings(
    { ...context, entry: { feet: { left: { ankle }, right: { ankle } } } },
    { board: "board" },
  );
  const result = read(0);
  assert(result.success);
  equalPosition(result.left.position, expected(4, front));
});

test("binding failures distinguish a missing board from missing sites", (): void => {
  for (const [name, kind] of [["missing", "participant"], ["bare", "affordance"]] as const) {
    const refusal = prepareReferenceBoardBindings(context, { board: name })(0);
    assert(!refusal.success);
    assert.equal(refusal.kind, kind);
    assert.equal(refusal.axis, "board");
    assert.equal(refusal.value, name);
  }
});

test("only the lower declared edge can bite within two centimetres of snow", (): void => {
  const low = prepareReferenceBoardEdge(context, { board: "board", edge: "rightEdge" });
  const high = prepareReferenceBoardEdge(context, { board: "board", edge: "leftEdge" });
  for (const time of [0, 0.5, 1]) {
    assert.equal(low({ time, snow: 0 }), true);
    assert.equal(high({ time, snow: 0.125 }), false);
  }
  assert.equal(low({ time: 1, snow: 0.019 }), true);
  assert.equal(low({ time: 1, snow: 0.021 }), false);
  assert.equal(prepareReferenceBoardEdge(context, { board: "bare", edge: "leftEdge" })({ time: 0, snow: 0 }), false);
});
