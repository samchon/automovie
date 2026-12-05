import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { vclose } from "../../internal/vclose";
import type { ISurfacesContext as IHumanSupportStepPlantsSurfacesContext } from "../../../../../packages/motions/src/internal/carrier-support/human-support-step-plants/ISurfacesContext";
import { prepareSurfaces } from "../../../../../packages/motions/src/internal/carrier-support/human-support-step-plants/prepareSurfaces";
import { local as humanSupportStepPlantsLocal } from "../../../../../packages/motions/src/internal/carrier-support/human-support-step-plants/local";
import { holds as humanSupportStepPlantsHolds } from "../../../../../packages/motions/src/internal/carrier-support/human-support-step-plants/holds";
import type { ISurface as IHumanSupportStepPlantsSurface } from "../../../../../packages/motions/src/internal/carrier-support/human-support-step-plants/ISurface";
import { fit as humanSupportStepPlantsFit } from "../../../../../packages/motions/src/internal/carrier-support/human-support-step-plants/fit";

/**
 * Check support-face readback and sole placement on moving material.
 *
 * Scenarios:
 *
 * 1. Starting at 3 s, read the turned tread at 3.5 s and project a world point
 *    into its local plane. Admit the near point, reject points too high or
 *    laterally outside, and admit an unbounded face.
 * 2. Read a moving face at its own displayed site.
 * 3. On the yawed 0.20 m deck, correct a 0.10 m sole centred 0.07 m off centre
 *    inward by 0.02 m. Refuse a sole wider than its face.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify the placed second, local frame and dimensions used to test bearing.
 * @evidence contracts/development/testing.md#behavioral-verification The source clock, local support coordinates, finite-face tests and rotated-foot correction are checked directly.
 * @evidence contracts/development/testing.md#independent-expectations Frame rotation gives the expected local coordinates, and centre offset plus sole half-width minus deck half-width gives the overhang.
 */
export function test_motions_carrier_human_support_step_plants(): void {
  const quarter = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(90);
  const read: number[] = [];
  function affordance(
    id: string,
    kind: IAutoMovieAffordance["kind"],
    extent: Pick<IAutoMovieAffordance, "width" | "depth">,
  ): IAutoMovieAffordance {
    return {
      id,
      kind,
      frame: {
        translation: { x: 0, y: 0, z: 0.5 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      extent: null,
      ...extent,
    };
  }
  function context(
    affordances: IAutoMovieAffordance[],
  ): IHumanSupportStepPlantsSurfacesContext {
    return {
      offset: 3,
      prop: () => ({
        prop: { affordances },
        frame: (seconds: number) => {
          read.push(seconds);
          return { position: { x: 1, y: 0.2, z: 0 }, rotation: quarter };
        },
      }),
    };
  }
  const [tread, ...rest] = prepareSurfaces(
    context([
      affordance("tread", "surface", { width: 0.4, depth: 1 }),
      affordance("rail", "handle", {}),
      {
        ...affordance("wall", "surface", { width: 0.4, depth: 1 }),
        frame: {
          ...affordance("wall", "surface", {}).frame,
          rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
            x: 1,
            y: 0,
            z: 0,
          })(90),
        },
      },
    ]),
    "escalator",
  )(0.5);
  TestValidator.predicate(
    "the surfaces",
    rest.length === 0 &&
      read[0] === 3.5 &&
      vclose(tread!.origin, { x: 1.5, y: 0.2, z: 0 }, ROUNDING) &&
      tread!.width === 0.4 &&
      tread!.depth === 1,
  );
  TestValidator.predicate(
    "a local point",
    vclose(
      humanSupportStepPlantsLocal(tread!, { x: 1.5, y: 0.25, z: 0.3 }),
      { x: -0.3, y: 0.05, z: 0 },
      ROUNDING,
    ),
  );
  TestValidator.equals(
    "held",
    [
      humanSupportStepPlantsHolds(tread!, { x: 1.5, y: 0.25, z: 0.1 }),
      humanSupportStepPlantsHolds(tread!, { x: 1.5, y: 0.35, z: 0.1 }),
      humanSupportStepPlantsHolds(tread!, { x: 1.5, y: 0.25, z: 0.3 }),
    ],
    [true, false, false],
  );
  const [open] = prepareSurfaces(
    context([affordance("deck", "surface", {})]),
    "deck",
  )(0);
  TestValidator.predicate(
    "unbounded",
    humanSupportStepPlantsHolds(open!, { x: 50, y: 0.2, z: -40 }),
  );
  const dynamic: IHumanSupportStepPlantsSurfacesContext = {
    offset: 3,
    prop: () => ({
      prop: {
        affordances: [
          affordance("stepFace", "surface", { width: 0.2, depth: 0.5 }),
        ],
      },
      frame: () => {
        throw new Error("The displayed material site owns this face");
      },
      prepareSite: (id: string) => {
        if (id !== "stepFace")
          throw new Error("Expected the moving deck surface");
        return (seconds: number) => ({
          position: { x: seconds, y: 0.2, z: 0 },
          rotation: quarter,
        });
      },
    }),
  };
  const surfaces = prepareSurfaces(dynamic, "deck");
  for (const at of [1.7, 0.3, 1.7]) {
    const [face] = surfaces(at);
    TestValidator.predicate(
      `read the displayed material at ${at} s`,
      face?.id === "stepFace" &&
        face.origin.x === at + 3 &&
        face.width === 0.2 &&
        face.depth === 0.5,
    );
  }
  const deck: IHumanSupportStepPlantsSurface = {
    ...tread!,
    width: 0.2,
    depth: 0.5,
  };
  const sole: IAutoMovieVector3[] = [0.02, 0.12].flatMap(
    (x: number): IAutoMovieVector3[] =>
      [-0.1, 0.1].map((z: number): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          deck.origin,
          AutoMovieEngineQuaternion.rotateVector(deck.rotation, {
            x,
            y: 0,
            z,
          }),
        ),
      ),
  );
  const shift: IAutoMovieVector3 | null = humanSupportStepPlantsFit(
    deck,
    sole,
  );
  TestValidator.predicate(
    "the yawed footprint's outside toe moves inward in its material frame",
    shift !== null &&
      vclose(shift, { x: 0, y: 0, z: 0.02 }, ROUNDING) &&
      humanSupportStepPlantsFit({ ...deck, width: 0.09 }, sole) === null,
  );
}

/** Rounding of a quarter turn, metres. */
const ROUNDING: number = 1e-12;
