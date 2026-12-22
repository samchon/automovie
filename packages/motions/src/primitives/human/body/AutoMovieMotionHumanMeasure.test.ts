import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { F_SMALL } from "../../../internal/test/people/F_SMALL";
import { M_AVERAGE } from "../../../internal/test/people/M_AVERAGE";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.test.ts",
  line: 14,
  column: 3,
};

const SOURCE: string = "analytic-measure-fixture";

function scaledObservations(
  scale: number,
  leftAnkleY: number = 0.09 * scale,
  rightAnkleY: number = 0.09 * scale,
): IAutoMovieHumanInput.IObservation[] {
  const frame: IAutoMovieHumanInput.IObservation["frame"] = "left-up-forward-m";
  const posture: IAutoMovieHumanInput.IObservation["posture"] = "T";
  const pt = (x: number, y: number, z: number): IAutoMovieVector3 => ({
    x: x * scale,
    y: y * scale,
    z: z * scale,
  });
  const row = (
    joint: IAutoMovieHumanInput.IObservation["joint"],
    center: IAutoMovieVector3,
    extra: Partial<Omit<IAutoMovieHumanInput.IObservation, "joint" | "source" | "posture" | "frame" | "center">> = {},
  ): IAutoMovieHumanInput.IObservation => ({
    joint,
    source: SOURCE,
    posture,
    frame,
    center,
    ...extra,
  });

  const rows: IAutoMovieHumanInput.IObservation[] = [
    row("hips", pt(0, 0.96, 0), { transverse: { x: 1, y: 0, z: 0 } }),
    row("spine", pt(0, 1.08, 0)),
    row("chest", pt(0, 1.21, 0)),
    row("neck", pt(0, 1.42, -0.06), { transverse: { x: 1, y: 0, z: 0 } }),
    row("atlas", pt(0, 1.47, -0.03)),
    row("head", pt(0, 1.52, 0), {
      transverse: { x: 1, y: 0, z: 0 },
      toward: pt(0, 1.72, 0.02),
    }),
    row("jaw", pt(0, 1.5, 0), {
      transverse: { x: 1, y: 0, z: 0 },
      toward: pt(0, 1.47, 0.09),
    }),
  ];

  const fingerZ: readonly number[] = [0.012, 0, -0.01, -0.02];
  for (const [side, sign, ankleY] of [
    ["left", 1, leftAnkleY],
    ["right", -1, rightAnkleY],
  ] as const) {
    rows.push(
      row(`${side}Eye`, pt(sign * 0.032, 1.59, 0.075), {
        transverse: { x: 1, y: 0, z: 0 },
        toward: pt(sign * 0.032, 1.59, 0.095),
      }),
      row(`${side}Shoulder`, pt(sign * 0.07, 1.37, 0), { transverse: { x: 0, y: 1, z: 0 } }),
      row(`${side}Scapula`, pt(sign * 0.19, 1.37, 0)),
      row(`${side}UpperArm`, pt(sign * 0.19, 1.37, 0)),
      row(`${side}LowerArm`, pt(sign * 0.46, 1.37, 0)),
      row(`${side}Hand`, pt(sign * 0.69, 1.37, 0)),
      row(`${side}ThumbMetacarpal`, pt(sign * 0.71, 1.37, 0.02), { transverse: { x: 0, y: 1, z: 0 } }),
      row(`${side}ThumbProximal`, pt(sign * 0.74, 1.37, 0.035)),
      row(`${side}ThumbDistal`, pt(sign * 0.77, 1.37, 0.05), { toward: pt(sign * 0.79, 1.37, 0.06) }),
    );
    for (const [index, digit] of (["Index", "Middle", "Ring", "Little"] as const).entries()) {
      const z: number = fingerZ[index]!;
      rows.push(
        row(`${side}${digit}Proximal`, pt(sign * 0.75, 1.37, z), { transverse: { x: 0, y: 1, z: 0 } }),
        row(`${side}${digit}Intermediate`, pt(sign * 0.79, 1.37, z)),
        row(`${side}${digit}Distal`, pt(sign * 0.82, 1.37, z), { toward: pt(sign * 0.84, 1.37, z) }),
      );
    }
    rows.push(
      row(`${side}UpperLeg`, pt(sign * 0.12, 0.93, 0), { transverse: { x: 1, y: 0, z: 0 } }),
      row(`${side}LowerLeg`, pt(sign * 0.12, 0.5, 0)),
      row(`${side}Foot`, { x: sign * 0.12 * scale, y: ankleY, z: 0 }, {
        transverse: { x: 1, y: 0, z: 0 },
        foot: {
          heel: { x: sign * 0.11 * scale, y: 0, z: -0.06 * scale },
          heelMiddle: { x: sign * 0.12 * scale, y: 0.03 * scale, z: -0.06 * scale },
          heelBreadth: 0.06 * scale,
          ballMiddle: { x: sign * 0.12 * scale, y: 0.02 * scale, z: 0.14 * scale },
          ballBreadth: 0.09 * scale,
        },
      }),
      row(`${side}Subtalar`, { x: sign * 0.12 * scale, y: ankleY, z: 0 }),
      row(`${side}Midfoot`, pt(sign * 0.12, 0.045, 0.095), { toward: pt(sign * 0.12, 0.035, 0.155) }),
      row(`${side}HalluxProximal`, pt(sign * 0.11, 0.02, 0.16), { transverse: { x: 1, y: 0, z: 0 } }),
      row(`${side}HalluxDistal`, pt(sign * 0.11, 0.02, 0.18), { toward: pt(sign * 0.11, 0.02, 0.2) }),
    );
    for (const [index, digit] of ([2, 3, 4, 5] as const).entries()) {
      const x: number = sign * (0.11 + 0.012 * (index + 1));
      const z0: number = 0.155 - 0.005 * index;
      rows.push(
        row(`${side}Toe${digit}Proximal`, pt(x, 0.02, z0), { transverse: { x: 1, y: 0, z: 0 } }),
        row(`${side}Toe${digit}Intermediate`, pt(x, 0.02, z0 + 0.015)),
        row(`${side}Toe${digit}Distal`, pt(x, 0.02, z0 + 0.027), { toward: pt(x, 0.02, z0 + 0.039) }),
      );
    }
  }
  return rows;
}

function measuredHuman(
  id: string,
  person: typeof M_AVERAGE,
  scale: number,
  tapes: { chestDepth: number; chestBreadth: number; axillaryArmCircumference: number },
  options: {
    readonly ankles?: { readonly left: number; readonly right: number };
    readonly includeObservations?: boolean;
    readonly includeMassKg?: boolean;
  } = {},
): IAutoMovieHumanInput {
  const { ankles, includeObservations = true, includeMassKg = true } = options;
  return {
    type: "human",
    id,
    location,
    ...(includeMassKg ? { massKg: person.mass } : {}),
    parameters: {
      ...person.params,
      body: {
        anatomy: {
          ...person.params.body.anatomy,
          ...tapes,
        },
      },
    },
    ...(includeObservations ? { observations: scaledObservations(scale, ankles?.left, ankles?.right) } : {}),
  };
}

const ALL_MEASURE_NAMES: readonly (keyof IAutoMovieBodyMeasure)[] = [
  "stature",
  "mass",
  "hipHeight",
  "hipHalfWidth",
  "waistHeight",
  "chestHeight",
  "neckHeight",
  "headHeight",
  "eyeHeight",
  "shoulderHeight",
  "shoulderHalfWidth",
  "upperArm",
  "forearm",
  "hand",
  "thigh",
  "shank",
  "ankleHeight",
  "footLength",
  "heel",
  "footBreadth",
  "handBreadth",
  "chestDepth",
  "chestBreadth",
  "upperArmRadius",
  "forearmRadius",
  "thighRadius",
  "shankRadius",
  "headRadius",
];

describe("compiler humanoid body measures", () => {
  test("measure and bodyMeasure agree across small and average analytic bodies and preserve the ankle/sole leg chain", () => {
    const compiler = motionSession();
    const average: IAutoMovieHumanInput = measuredHuman("m-average", M_AVERAGE, 1, {
      chestDepth: 220,
      chestBreadth: 320,
      axillaryArmCircumference: 320,
    });
    const small: IAutoMovieHumanInput = measuredHuman("f-small", F_SMALL, 0.85, {
      chestDepth: 180,
      chestBreadth: 260,
      axillaryArmCircumference: 220,
    });

    const read = (human: IAutoMovieHumanInput): IAutoMovieBodyMeasure => {
      const full = compiler.model.product(human, { type: "measure" });
      if (!full.success) assert.fail(JSON.stringify(full.errors));
      for (const name of ALL_MEASURE_NAMES) {
        const single = compiler.model.product(human, { type: "bodyMeasure", name });
        if (!single.success) assert.fail(`${human.id}.${name}: ${JSON.stringify(single.errors)}`);
        assert.ok(Math.abs(single.value - full.value[name]) < 1e-12, `${human.id}.${name}`);
      }
      return full.value;
    };

    const avg: IAutoMovieBodyMeasure = read(average);
    const sml: IAutoMovieBodyMeasure = read(small);

    for (const [m, scale] of [[avg, 1], [sml, 0.85]] as const) {
      const armWrist: number = m.upperArm + m.forearm;
      const armTip: number = armWrist + m.hand;
      const legAnkle: number = m.thigh + m.shank;
      const legSole: number = legAnkle + m.ankleHeight;
      assert.ok(Math.abs(armWrist - 0.5 * scale) < 1e-12);
      assert.ok(Math.abs(armTip - 0.65 * scale) < 1e-12);
      assert.ok(Math.abs(legAnkle - 0.84 * scale) < 1e-12);
      assert.ok(Math.abs(legSole - m.hipHeight) < 1e-12);
      assert.ok(armTip > armWrist && legSole > legAnkle);
    }

    assert.ok(sml.upperArm + sml.forearm + sml.hand < avg.upperArm + avg.forearm + avg.hand);
    assert.ok(sml.thigh + sml.shank + sml.ankleHeight < avg.thigh + avg.shank + avg.ankleHeight);
    assert.ok(sml.stature < avg.stature);
    assert.ok(sml.mass < avg.mass);
  });

  test("asymmetric ankle observations preserve mean ankleHeight, leg chain closure and floor lower than the lower ankle", () => {
    const compiler = motionSession();
    const asymmetric: IAutoMovieHumanInput = measuredHuman(
      "asymmetric-ankles",
      M_AVERAGE,
      1,
      { chestDepth: 220, chestBreadth: 320, axillaryArmCircumference: 320 },
      { ankles: { left: 0.09, right: 0.08 } },
    );

    const measured = compiler.model.product(asymmetric, { type: "measure" });
    if (!measured.success) assert.fail(JSON.stringify(measured.errors));
    assert.ok(Math.abs(measured.value.ankleHeight - 0.085) < 1e-12);
    assert.ok(Math.abs(measured.value.thigh + measured.value.shank + measured.value.ankleHeight - measured.value.hipHeight) < 1e-12);

    const soleLeft = compiler.model.product(asymmetric, { type: "humanoidSite", site: "soleLeft" });
    const soleRight = compiler.model.product(asymmetric, { type: "humanoidSite", site: "soleRight" });
    if (!soleLeft.success) assert.fail(JSON.stringify(soleLeft.errors));
    if (!soleRight.success) assert.fail(JSON.stringify(soleRight.errors));

    const lowerAnkle: number = Math.min(0.09, 0.08);
    const leftFloor: number = 0.09 + soleLeft.value.point.y;
    const rightFloor: number = 0.08 + soleRight.value.point.y;
    assert.ok(Math.abs(leftFloor) < 1e-12);
    assert.ok(Math.abs(rightFloor) < 1e-12);
    assert.ok(leftFloor < lowerAnkle && rightFloor < lowerAnkle);
  });

  test("generated bodies without observations resolve consistent measures while missing evidence refuses separately", () => {
    const compiler = motionSession();
    const tapes = { chestDepth: 220, chestBreadth: 320, axillaryArmCircumference: 320 };
    const generated: IAutoMovieHumanInput = measuredHuman(
      "m-generated",
      M_AVERAGE,
      1,
      tapes,
      { includeObservations: false },
    );

    const generatedMeasure = compiler.model.product(generated, { type: "measure" });
    if (!generatedMeasure.success) assert.fail(JSON.stringify(generatedMeasure.errors));
    for (const name of ["stature", "mass", "upperArm", "forearm", "hand", "thigh", "shank", "ankleHeight"] as const) {
      const single = compiler.model.product(generated, { type: "bodyMeasure", name });
      if (!single.success) assert.fail(`generated.${name}: ${JSON.stringify(single.errors)}`);
      assert.ok(Math.abs(single.value - generatedMeasure.value[name]) < 1e-12, `generated.${name}`);
    }
    assert.ok(Math.abs(generatedMeasure.value.stature - M_AVERAGE.params.body.anatomy.stature! / 1000) < 1e-12);

    const incompleteObservations: IAutoMovieHumanInput = {
      ...generated,
      id: "m-incomplete-observations",
      observations: scaledObservations(1).filter((row) => row.joint === "hips"),
    };
    assert.equal(compiler.model.product(incompleteObservations, { type: "measure" }).success, false);
    for (const name of ["upperArm", "forearm", "hand", "thigh", "shank", "ankleHeight"] as const) {
      assert.equal(
        compiler.model.product(incompleteObservations, { type: "bodyMeasure", name }).success,
        false,
        `expected ${name} to refuse with incomplete observations`,
      );
    }

    const statureOnly = compiler.model.product(incompleteObservations, { type: "bodyMeasure", name: "stature" });
    if (!statureOnly.success) assert.fail(JSON.stringify(statureOnly.errors));
    assert.ok(Math.abs(statureOnly.value - M_AVERAGE.params.body.anatomy.stature! / 1000) < 1e-12);

    const withoutMass: IAutoMovieHumanInput = measuredHuman(
      "m-no-mass",
      M_AVERAGE,
      1,
      tapes,
      { includeMassKg: false },
    );
    assert.equal(compiler.model.product(withoutMass, { type: "bodyMeasure", name: "mass" }).success, false);
    assert.equal(compiler.model.product(withoutMass, { type: "measure" }).success, false);
    const armWithoutMass = compiler.model.product(withoutMass, { type: "bodyMeasure", name: "upperArm" });
    if (!armWithoutMass.success) assert.fail(JSON.stringify(armWithoutMass.errors));
    assert.ok(Math.abs(armWithoutMass.value - 0.27) < 1e-12);
  });
});
