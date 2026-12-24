import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionHumanPerson } from "../people/IMotionHumanPerson";
import { M_AVERAGE } from "../people/M_AVERAGE";

const SOURCE: string = "analytic-fixture";
const BASE_STATURE_MM: number = M_AVERAGE.params.body.anatomy.stature!;
const BASE_MASS_KG: number = 77.5;

/**
 * Build an attributed analytic human input with T-pose joint observations,
 * plantar/hand/trunk measurements, required anatomy tapes and exact dyadic
 * 49-carrier segment masses scaled to the supplied person.
 */
export function analyticHuman(options: analyticHuman.IOptions): IAutoMovieHumanInput {
  const {
    id,
    location,
    person = M_AVERAGE,
    floorY = 0,
    prior,
    observations,
    segmentMasses,
  } = options;
  const scale: number = (person.params.body.anatomy.stature ?? BASE_STATURE_MM) / BASE_STATURE_MM;
  const massFactor: number = person === M_AVERAGE
    ? 1
    : Math.max(0.25, Math.round((person.mass / BASE_MASS_KG) * 64) / 64);
  const defaultMassKg: number = BASE_MASS_KG * massFactor;
  const massKg: number | null = options.massKg === undefined ? defaultMassKg : options.massKg;
  const leftAnkleY: number = options.leftAnkleY ?? 0.09 * scale;
  const rightAnkleY: number = options.rightAnkleY ?? 0.09 * scale;
  const anatomy = person.params.body.anatomy;

  return {
    type: "human",
    id,
    location,
    parameters: {
      ...person.params,
      body: {
        anatomy: {
          ...anatomy,
          chestDepth: anatomy.chestDepth ?? 220 * scale,
          chestBreadth: anatomy.chestBreadth ?? 320 * scale,
          axillaryArmCircumference: anatomy.axillaryArmCircumference ?? 320 * scale,
        },
      },
    },
    ...(massKg === null ? {} : { massKg }),
    ...(prior === undefined ? {} : { prior }),
    ...(observations === null
      ? {}
      : { observations: observations ?? analyticHuman.observations(scale, leftAnkleY, rightAnkleY, floorY) }),
    ...(segmentMasses === null
      ? {}
      : { segmentMasses: segmentMasses ?? analyticHuman.segmentMasses(massFactor) }),
  };
}

/** Companion option and observation builders for {@link analyticHuman}. */
export namespace analyticHuman {
  /** Options controlling the attributed analytic human fixture. */
  export interface IOptions {
    readonly id: string;
    readonly location?: IAutoMovieCompilerLocation;
    readonly person?: IMotionHumanPerson;
    readonly leftAnkleY?: number;
    readonly rightAnkleY?: number;
    readonly floorY?: number;
    readonly massKg?: number | null;
    readonly prior?: IAutoMovieHumanInput["prior"];
    readonly observations?: readonly IAutoMovieHumanInput.IObservation[] | null;
    readonly segmentMasses?: readonly IAutoMovieHumanInput.ISegmentMass[] | null;
  }

  /** Complete attributed T-pose observations covering trunk, limbs, hands, feet and digits. */
  export function observations(
    scale: number = 1,
    leftAnkleY: number = 0.09 * scale,
    rightAnkleY: number = 0.09 * scale,
    floorY: number = 0,
  ): IAutoMovieHumanInput.IObservation[] {
    const frame: IAutoMovieHumanInput.IObservation["frame"] = "left-up-forward-m";
    const posture: IAutoMovieHumanInput.IObservation["posture"] = "T";
    const pt = (x: number, y: number, z: number): IAutoMovieVector3 => ({
      x: x * scale,
      y: floorY + y * scale,
      z: z * scale,
    });
    const row = (
      joint: IAutoMovieHumanInput.IObservation["joint"],
      center: IAutoMovieVector3,
      radius: number,
      extra: Partial<Omit<
        IAutoMovieHumanInput.IObservation,
        "joint" | "source" | "posture" | "frame" | "center" | "radius"
      >> = {},
    ): IAutoMovieHumanInput.IObservation => ({
      joint,
      source: SOURCE,
      posture,
      frame,
      center,
      radius: radius * scale,
      ...extra,
    });

    const rows: IAutoMovieHumanInput.IObservation[] = [
      row("hips", pt(0, 0.96, 0), 0.13, {
        transverse: { x: 1, y: 0, z: 0 },
        section: { breadth: 0.34 * scale, depth: 0.22 * scale },
      }),
      row("spine", pt(0, 1.08, 0), 0.1, {
        section: { breadth: 0.28 * scale, depth: 0.19 * scale },
      }),
      row("chest", pt(0, 1.21, 0), 0.12, {
        section: { breadth: 0.32 * scale, depth: 0.21 * scale },
      }),
      row("neck", pt(0, 1.42, -0.06), 0.05, {
        transverse: { x: 1, y: 0, z: 0 },
      }),
      row("atlas", pt(0, 1.47, -0.03), 0.045),
      row("head", pt(0, 1.52, 0), 0.087, {
        transverse: { x: 1, y: 0, z: 0 },
        toward: pt(0, 1.72, 0.02),
      }),
      row("jaw", pt(0, 1.5, 0), 0.01, {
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
        row(`${side}Eye`, pt(sign * 0.032, 1.59, 0.075), 0.012, {
          transverse: { x: 1, y: 0, z: 0 },
          toward: pt(sign * 0.032, 1.59, 0.095),
        }),
        row(`${side}Shoulder`, pt(sign * 0.07, 1.37, 0), 0.045, {
          transverse: { x: 0, y: 1, z: 0 },
        }),
        row(`${side}Scapula`, pt(sign * 0.19, 1.37, 0), 0.05),
        row(`${side}UpperArm`, pt(sign * 0.19, 1.37, 0), 0.05),
        row(`${side}LowerArm`, pt(sign * 0.46, 1.37, 0), 0.04),
        row(`${side}Hand`, pt(sign * 0.69, 1.37, 0), 0.03, {
          wristRadius: 0.03 * scale,
        }),
        row(`${side}ThumbMetacarpal`, pt(sign * 0.71, 1.37, 0.02), 0.011, {
          transverse: { x: 0, y: 1, z: 0 },
        }),
        row(`${side}ThumbProximal`, pt(sign * 0.74, 1.37, 0.035), 0.009),
        row(`${side}ThumbDistal`, pt(sign * 0.77, 1.37, 0.05), 0.007, {
          toward: pt(sign * 0.79, 1.37, 0.06),
        }),
      );

      for (const [index, digit] of (["Index", "Middle", "Ring", "Little"] as const).entries()) {
        const z: number = fingerZ[index]!;
        rows.push(
          row(`${side}${digit}Proximal`, pt(sign * 0.75, 1.37, z), 0.009, {
            transverse: { x: 0, y: 1, z: 0 },
          }),
          row(`${side}${digit}Intermediate`, pt(sign * 0.79, 1.37, z), 0.008),
          row(`${side}${digit}Distal`, pt(sign * 0.82, 1.37, z), 0.006, {
            toward: pt(sign * 0.84, 1.37, z),
          }),
        );
      }

      rows.push(
        row(`${side}UpperLeg`, pt(sign * 0.12, 0.93, 0), 0.085, {
          transverse: { x: 1, y: 0, z: 0 },
        }),
        row(`${side}LowerLeg`, pt(sign * 0.12, 0.5, 0), 0.055),
        row(`${side}Foot`, { x: sign * 0.12 * scale, y: ankleY, z: 0 }, 0.035, {
          transverse: { x: 1, y: 0, z: 0 },
          foot: {
            heel: { x: sign * 0.11 * scale, y: floorY, z: -0.06 * scale },
            heelMiddle: { x: sign * 0.12 * scale, y: floorY + 0.03 * scale, z: -0.06 * scale },
            heelBreadth: 0.06 * scale,
            ballMiddle: { x: sign * 0.12 * scale, y: floorY + 0.02 * scale, z: 0.14 * scale },
            ballBreadth: 0.09 * scale,
          },
        }),
        row(`${side}Subtalar`, { x: sign * 0.12 * scale, y: ankleY, z: 0 }, 0.035),
        row(`${side}Midfoot`, pt(sign * 0.12, 0.045, 0.095), 0.03, {
          toward: pt(sign * 0.12, 0.035, 0.155),
        }),
        row(`${side}HalluxProximal`, pt(sign * 0.11, 0.02, 0.16), 0.011, {
          transverse: { x: 1, y: 0, z: 0 },
        }),
        row(`${side}HalluxDistal`, pt(sign * 0.11, 0.02, 0.18), 0.009, {
          toward: pt(sign * 0.11, 0.02, 0.2),
        }),
      );

      for (const [index, digit] of ([2, 3, 4, 5] as const).entries()) {
        const x: number = sign * (0.11 + 0.012 * (index + 1));
        const z0: number = 0.155 - 0.005 * index;
        rows.push(
          row(`${side}Toe${digit}Proximal`, pt(x, 0.02, z0), 0.008, {
            transverse: { x: 1, y: 0, z: 0 },
          }),
          row(`${side}Toe${digit}Intermediate`, pt(x, 0.02, z0 + 0.015), 0.007),
          row(`${side}Toe${digit}Distal`, pt(x, 0.02, z0 + 0.027), 0.006, {
            toward: pt(x, 0.02, z0 + 0.039),
          }),
        );
      }
    }
    return rows;
  }

  /** Exact dyadic binary64 carrier masses summing to `77.5 * factor` kg across all 49 carriers. */
  export function segmentMasses(factor: number = 1): IAutoMovieHumanInput.ISegmentMass[] {
    const entry = (bone: AutoMovieHumanoidBone, massKg: number): IAutoMovieHumanInput.ISegmentMass => ({
      bone,
      massKg: massKg * factor,
      source: SOURCE,
    });
    const rows: IAutoMovieHumanInput.ISegmentMass[] = [
      entry("hips", 10),
      entry("spine", 8),
      entry("chest", 14),
      entry("neck", 2),
      entry("head", 4.5),
    ];
    for (const side of ["left", "right"] as const) {
      rows.push(
        entry(`${side}UpperArm`, 2.5),
        entry(`${side}LowerArm`, 1.5),
        entry(`${side}Hand`, 0.5),
        entry(`${side}ThumbMetacarpal`, 0.015625),
        entry(`${side}ThumbProximal`, 0.015625),
        entry(`${side}ThumbDistal`, 0.015625),
      );
      for (const digit of ["Index", "Middle", "Ring", "Little"] as const) {
        rows.push(
          entry(`${side}${digit}Proximal`, 0.015625),
          entry(`${side}${digit}Intermediate`, 0.015625),
          entry(`${side}${digit}Distal`, 0.015625),
        );
      }
      rows.push(
        entry(`${side}UpperLeg`, 9),
        entry(`${side}LowerLeg`, 4.5),
        entry(`${side}Foot`, 1),
        entry(`${side}Toes`, 0.265625),
      );
    }
    return rows;
  }
}
