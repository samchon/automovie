import {
  AutoMovieEngineMotionPlanting,
  AutoMovieEngineSound,
} from "@automovie/engine";
import type {
  AutoMovieAcousticMaterial,
  AutoMovieHumanoidBone,
  IAutoMovieCompiledShotSource,
  IAutoMovieFootPlant,
  IAutoMovieFootfall,
  IAutoMovieModel,
  IAutoMoviePinStanceTargets,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieResolvedBone,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { performShotFootfalls } from "../../../../packages/engine/src/film/internal/performShotFootfalls";
import { nclose, vclose } from "../internal/predicates";
import { productionSoundCompiled } from "../internal/productionSoundCompiled";
import { productionSoundTimeline } from "../internal/productionSoundTimeline";
import { shotContractFixture } from "../internal/shotContractFixture";

/**
 * A footstep is a contact between the foot and the surface under it, as fast as
 * the stance planting saw the foot land.
 *
 * Scenarios:
 *
 * 1. A foot descending from swing into stance records its touchdown velocity as
 *    the displacement into the run's first sample over that step; a foot
 *    planted from the first sample records none.
 * 2. The performed shot turns each touchdown run into one footfall at the run's
 *    start, its plant target and its touchdown velocity, and nothing for a run
 *    without a touchdown.
 * 3. A walker in wooden heels steps on a stone patch and then on a wood patch:
 *    each planned footstep pairs the heel's `wood` with that surface's class,
 *    at the touchdown speed.
 * 4. A footfall off every patch meets the undeclared `soft` ground.
 */
export function test_engine_sound_contact_footstep(): void {
  const planted: IAutoMoviePinStanceTargets.IResult =
    AutoMovieEngineMotionPlanting.pinStanceTargets({
      legs: [
        { foot: "leftFoot", upper: "leftUpperLeg", lower: "leftLowerLeg" },
        { foot: "rightFoot", upper: "rightUpperLeg", lower: "rightLowerLeg" },
      ],
      times: [0, 0.1, 0.2, 0.3],
      resolved: [
        sample({ x: 0, y: 0.3, z: 0 }, { x: 0.3, y: 0, z: 0 }),
        sample({ x: 0.1, y: 0.1, z: 0 }, { x: 0.3, y: 0, z: 0 }),
        sample({ x: 0.2, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }),
        sample({ x: 0.2, y: 0, z: 0 }, { x: 0.3, y: 0, z: 0 }),
      ],
      groundAt: (): number => 0,
      tolerance: 0.02,
    });
  const left: IAutoMovieFootPlant = planted.plants.find(
    (plant: IAutoMovieFootPlant): boolean => plant.foot === "leftFoot",
  )!;
  const right: IAutoMovieFootPlant = planted.plants.find(
    (plant: IAutoMovieFootPlant): boolean => plant.foot === "rightFoot",
  )!;
  TestValidator.predicate(
    "the run entered from swing records the step into it",
    nclose(left.start, 0.2) &&
      left.touchdown !== undefined &&
      vclose(left.touchdown, { x: 1, y: -1, z: 0 }, 1e-9) &&
      right.touchdown === undefined,
  );

  const footfalls: IAutoMovieFootfall[] = performShotFootfalls([
    {
      node: "walker",
      plants: [
        {
          foot: "leftFoot",
          start: 0.6,
          end: 0.9,
          position: { x: 1, y: 0, z: -3 },
          touchdown: { x: 0, y: -0.8, z: 0.6 },
        },
        {
          foot: "rightFoot",
          start: 0,
          end: 0.4,
          position: { x: 5, y: 0, z: -3 },
        },
        {
          foot: "rightFoot",
          start: 0.3,
          end: 0.5,
          position: { x: -1, y: 0, z: -3 },
          touchdown: { x: 0, y: -0.3, z: 0.4 },
        },
        {
          foot: "rightFoot",
          start: 0.95,
          end: 1.2,
          position: { x: 5, y: 0, z: -3 },
          touchdown: { x: 0, y: -2, z: 0 },
        },
      ],
    },
  ]);
  TestValidator.predicate(
    "each touchdown run is one footfall, in time order",
    footfalls.length === 3 &&
      footfalls[0]!.foot === "rightFoot" &&
      footfalls[0]!.time === 0.3 &&
      vclose(footfalls[0]!.point, { x: -1, y: 0, z: -3 }, 0) &&
      vclose(footfalls[0]!.velocity, { x: 0, y: -0.3, z: 0.4 }, 0) &&
      footfalls[1]!.foot === "leftFoot" &&
      footfalls[1]!.time === 0.6 &&
      footfalls[2]!.time === 0.95,
  );

  const base: IAutoMovieCompiledShotSource = productionSoundCompiled();
  const compiled: IAutoMovieCompiledShotSource = {
    ...base,
    eventSamples: [],
    scene: {
      ...base.scene,
      nodes: [
        {
          id: "walker",
          model: "walker-model",
          transform: {
            translation: { x: 0, y: 0, z: -3 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
          motion: null,
          pose: null,
        },
      ],
      space: {
        id: "yard",
        surfaces: [
          patch("paving", -2, 0, "stone"),
          patch("deck", 0, 2, "wood"),
        ],
        walkable: ["paving", "deck"],
      },
    },
    models: [walker("wood")],
    shot: { ...base.shot, footfalls },
  };
  const plan: IAutoMovieProductionSoundPlan =
    AutoMovieEngineSound.deriveProductionSoundPlan({
      timeline: productionSoundTimeline(),
      contracts: new Map([["sound-shot", shotContractFixture("sound-shot")]]),
      compiled: new Map([["sound-shot", compiled]]),
    });
  const steps: IAutoMovieProductionSoundEvent[] = footfalls.map(
    (footfall: IAutoMovieFootfall): IAutoMovieProductionSoundEvent =>
      plan.events.find(
        (event: IAutoMovieProductionSoundEvent): boolean =>
          event.event === footfall.id,
      )!,
  );
  TestValidator.predicate(
    "wooden heels on stone, then on wood, at the touchdown speeds",
    steps.every(
      (step: IAutoMovieProductionSoundEvent): boolean =>
        step.kind === "contact" &&
        step.contact!.participants[0]!.subject === "walker" &&
        step.contact!.participants[0]!.material === "wood",
    ) &&
      strikes(steps[0]!, "paving", "stone", 0.5) &&
      strikes(steps[1]!, "deck", "wood", 1),
  );
  TestValidator.predicate(
    "a foot off every patch meets the soft ground",
    strikes(steps[2]!, "ground", "soft", 2),
  );
}

function sample(
  left: IAutoMovieVector3,
  right: IAutoMovieVector3,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  return new Map([
    ["leftFoot", bone("leftFoot", left)],
    ["rightFoot", bone("rightFoot", right)],
  ]);
}

function bone(
  name: AutoMovieHumanoidBone,
  worldPosition: IAutoMovieVector3,
): IAutoMovieResolvedBone {
  return {
    bone: name,
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition,
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

/** A level square floor patch spanning `[from, to]` on X and Z −5 to −1. */
function patch(
  id: string,
  from: number,
  to: number,
  acoustic: AutoMovieAcousticMaterial,
): IAutoMovieSurface {
  return {
    id,
    kind: "floor",
    polygon: [
      { x: from, y: 0, z: -5 },
      { x: to, y: 0, z: -5 },
      { x: to, y: 0, z: -1 },
      { x: from, y: 0, z: -1 },
    ],
    anchor: { x: 0, y: 0, z: 0 },
    acoustic,
  };
}

function walker(footwear: AutoMovieAcousticMaterial): IAutoMovieModel {
  return {
    id: "walker-model",
    name: null,
    origin: "generated",
    parts: [],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
    footwear,
  };
}

/** The footstep strikes `surface` of `material` at `speed` m/s, both 0.3 m. */
function strikes(
  event: IAutoMovieProductionSoundEvent,
  surface: string,
  material: AutoMovieAcousticMaterial,
  speed: number,
): boolean {
  const contact: IAutoMovieProductionSoundEvent.IContact = event.contact!;
  return (
    contact.participants.length === 2 &&
    contact.participants[1]!.subject === surface &&
    contact.participants[1]!.material === material &&
    contact.participants.every(
      (
        participant: IAutoMovieProductionSoundEvent.IContactParticipant,
      ): boolean => participant.sizeMeters === 0.3,
    ) &&
    nclose(contact.impactSpeed, speed, 1e-12)
  );
}
