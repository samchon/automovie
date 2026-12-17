import {
  AutoMovieArchetypeCar as Car,
  AutoMovieArchetypeHorse as Horse,
  AutoMovieArchetypeTable as Table,
} from "@automovie/archetypes";
import assert from "node:assert/strict";

import type { IModelTrial } from "./IModelTrial";
import { compareModelTrials } from "./compareModelTrials";
import { measureModelFamily } from "./measureModelFamily";
import { modelTrial } from "./modelTrial";
import { qualifyModelFamily } from "./qualifyModelFamily";
import { verifyModelViews } from "./verifyModelViews";
import { verifyTableDemand } from "./verifyTableDemand";

/** Run the deterministic qualification independently of optional timings. */
export function run(revision: string, time: boolean): void {
  assert.ok(
    revision?.trim(),
    "Supply the source revision and worktree identifier",
  );
  const table: Table.IParams = { kind: "dining" };
  verifyTableDemand();
  const counter: Table.IParams = { kind: "serviceCounter" };
  const sedan: Car.IParams = { kind: "sedan", model: "corolla" };
  const van: Car.IParams = { kind: "van", model: "transitL1", drive: "right" };
  const diameter: NonNullable<typeof Car.BANDS.sedan.steeringDiameter> = Car.BANDS.sedan.steeringDiameter!;
  qualifyModelFamily<Table.IParams, Table.Affordance, Table.Dimension>(
    revision,
    [
      table,
      counter,
      { kind: "pupilDesk" },
      { ...table, height: Table.BANDS.dining.height.minimum },
      { ...table, height: Table.BANDS.dining.height.maximum },
    ],
    [
      { ...table, height: 0 },
      { ...table, depth: -1, mass: 0 },
    ],
    "front",
    Table.create,
    Table.prepare,
  );
  qualifyModelFamily<Car.IParams, Car.Affordance, Car.Dimension>(
    revision,
    [
      sedan,
      van,
      { kind: "pickup" },
      { kind: "hatchback" },
      { ...sedan, drive: "right" },
      { ...sedan, steeringDiameter: diameter.minimum },
      { ...sedan, steeringDiameter: diameter.maximum },
    ],
    [
      { ...sedan, steeringDiameter: 0 },
      { ...sedan, steeringDiameter: -1, pedalTravel: 0 },
    ],
    "frontLeftSpin",
    Car.create,
    Car.prepare,
  );
  const params: Horse.IParams = { tack: "saddle" };
  const animal: ReturnType<typeof Horse.create> = Horse.create(params, 42);
  const copy: ReturnType<typeof Horse.create> = Horse.create(params, 42);
  assert.ok(animal.success && copy.success);
  const state: { leftStirrupSwing: number } = { leftStirrupSwing: 1 };
  const first: ReturnType<typeof animal.value.articulate> = animal.value.articulate(
    state,
  );
  const second: typeof first = copy.value.articulate(state);
  assert.ok(first.success && second.success);
  assert.notDeepEqual(first.value.parts, animal.value.parts);
  assert.deepEqual(first, second);
  const reference: IModelTrial = modelTrial(
    revision,
    { params, state, seed: 42 },
    first.value,
    [...animal.warnings ?? [], ...first.warnings ?? []],
  );
  const repeated: IModelTrial = modelTrial(
    revision,
    { params, state, seed: 42 },
    second.value,
    [...copy.warnings ?? [], ...second.warnings ?? []],
  );
  assert.deepEqual(compareModelTrials(reference, repeated), []);
  console.log(JSON.stringify({ reference }));
  const slab: { length: number; depth: number; height: number } =
    { length: 1.2, depth: 0.8, height: 0.74 };
  const dining: Table.IParams = { ...table, ...slab };
  const desk: ReturnType<typeof Table.create> = Table.create(dining, 42);
  const plannedDesk: typeof desk = Table.prepare().edit(dining, 42).read({
    type: "model",
  });
  assert.ok(desk.success && plannedDesk.success);
  const car: ReturnType<typeof Car.create> = Car.create(sedan, 42);
  const plannedCar: typeof car = Car.prepare().edit(sedan, 42).read({
    type: "model",
  });
  assert.ok(car.success && plannedCar.success);
  const turn: Partial<Record<Car.Affordance, number>> = {
    wheel: 30,
    frontLeftSuspension: 0.01,
  };
  const steered: ReturnType<typeof car.value.articulate> = car.value.articulate(
    turn,
  );
  const plannedSteer: typeof steered = plannedCar.value.articulate(turn);
  assert.ok(steered.success && plannedSteer.success);
  const failures: unknown[] = [];
  for (const [direct, candidate, rectangle] of [
    [desk.value, plannedDesk.value, slab],
    [steered.value, plannedSteer.value, undefined],
    [first.value, second.value, undefined],
  ] as const) {
    try {
      verifyModelViews(direct, candidate, rectangle);
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length)
    throw new AggregateError(failures, "Model views diverged");
  if (time) {
    measureModelFamily<Table.IParams, Table.Affordance, Table.Dimension>(
      "table",
      table,
      counter,
      "front",
      Table.create,
      Table.prepare,
    );
    for (const kind of Car.KINDS)
      measureModelFamily<Car.IParams, Car.Affordance, Car.Dimension>(
        kind, kind === "sedan" ? sedan : kind === "van" ? van : { kind },
        kind === "van" ? sedan : van, "frontLeftSpin", Car.create, Car.prepare,
      );
  }
}
