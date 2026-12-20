import type { IAutoMovieQuaternion, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "../xpbd/IBody";
import type { IBox } from "../xpbd/IBox";
import { boxBody } from "../xpbd/boxBody";
import { prepareBoxStep } from "../xpbd/prepareBoxStep";
import { representable } from "../xpbd/representable";

export function prepareBoxes(input: {
  gravity: Vector;
  timestep: number;
  steps: number;
  boxes: readonly IBox[];
  velocities: readonly { step: number; box: number; velocity: Vector }[];
}): {
  step(): void;
  read(): { center: Vector; orientation: IAutoMovieQuaternion }[];
} {
  const { timestep, steps } = input;
  if (!(timestep > 0 && timestep <= Number.MAX_VALUE && Number.isSafeInteger(steps) && steps > 0))
    throw new RangeError("Require a positive timestep and whole step count.");
  const bodies: IBody[] = input.boxes.map((box, i) => boxBody(box, i));
  const moving: IBody[] = bodies.filter((body) => body.mass !== null);
  const events = new Map<number, Map<IBody, Vector>>();
  for (const { step, box, velocity } of input.velocities) {
    const body: IBody | undefined = bodies[box];
    if (!body?.inverseMass || !Number.isSafeInteger(step) || step < 0 || step >= steps || !representable(velocity))
      throw new RangeError("A velocity needs a dynamic box and a zero-based step in the run.");
    let changes: Map<IBody, Vector> | undefined = events.get(step);
    if (!changes) events.set(step, changes = new Map());
    if (changes.has(body)) throw new RangeError("Two velocity assignments target the same box and step.");
    changes.set(body, { ...velocity });
  }
  // Newton f895949f newton/tests/test_rigid_contact.py:878-945,1052
  // uses eight substeps and two weighted contact passes for the box drop.
  const substeps: number = 8;
  const advance = prepareBoxStep(bodies, { ...input.gravity }, timestep / substeps, 2);
  let index: number = 0;
  return {
    step() {
      if (index >= steps) throw new RangeError("The box trajectory is complete.");
      const changes = events.get(index);
      if (changes) for (const [body, velocity] of changes) body.velocity = velocity;
      for (let i: number = 0; i < substeps; ++i) advance();
      ++index;
    },
    read: () => moving.map(({ center, orientation }) => ({ center: { ...center }, orientation: { ...orientation } })),
  };
}
