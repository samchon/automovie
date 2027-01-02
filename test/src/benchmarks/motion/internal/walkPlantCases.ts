import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStaging, IAutoMovieStagingPhasePose } from "@automovie/interface";
import assert from "node:assert/strict";

import { SDK_MISS } from "./SDK_MISS.ts";
import { sdkBody } from "./sdkBody.ts";
import { sdkFrames } from "./sdkFrames.ts";
import { sdkStage } from "./sdkStage.ts";
import { sdkWalk } from "./sdkWalk.ts";
import { walkEdits } from "./walkEdits.ts";

/** Move the same walker first, then add a neighbour without moving the walker or changing the floor. */
export function walkPlantCases() {
  const human = sdkBody("person");
  const compiler = new AutoMovieCompiler();
  const layouts = {
    solo: [{ id: "person-1", x: 0 }],
    translated: [{ id: "person-1", x: 1.5 }],
    pair: [{ id: "person-0", x: 0 }, { id: "person-1", x: 1.5 }],
  };
  try {
    return Object.entries(layouts).map(([layout, people]) => {
      const staging = sdkStage(compiler, {
        id: "plants", floor: 15.5, end: sdkFrames.moment("start", 2.85),
        people: people.map(({ id, x }) => ({ id, human, at: { x, z: 0 } })),
        statements: [],
      });
      const walk = (person: string, x: number, metres: number) => sdkWalk({
        id: person + "Walks", person, at: { x, z: 0 }, from: sdkFrames.moment("start"),
        metres, steps: 4, seconds: 0.55, within: SDK_MISS,
      });
      const original = {
        ...staging,
        statements: [...staging.statements, ...people.map(({ id, x }) => walk(id, x, 1.25))],
      };
      const subject = people.at(-1)!;
      const edited = {
        ...original,
        statements: [...original.statements.slice(0, -1), walk(subject.id, subject.x, 1.3)],
      };
      const declarations = [human];
      const edits = walkEdits({ staging: original, edited, declarations });
      const cases = { ...edits, held: holdLandings(original, subject.id) };
      return {
        layout, declarations,
        requests: Object.entries(cases).map(([name, stage]) => ({
          name, staging: stage,
          goals: people.map(({ id, x }) => ({ id, x, z: name === "distance" && id === subject.id ? 1.3 : 1.25 })),
        })),
      };
    });
  } finally {
    compiler.close();
  }
}

/** Zero authored root yaw at landing keys so the straight closing fixture holds zero yaw at landings. */
function holdLandings(stage: IAutoMovieStaging, id: string): IAutoMovieStaging {
  let zeroed = 0;
  const zeroBeatLandYaw = (beat: IAutoMovieStagingPhasePose.IBeat): IAutoMovieStagingPhasePose.IBeat => ({
    ...beat,
    keys: beat.keys.map((key) => {
      if (key.name !== "land" || key.root?.yaw === undefined) return key;
      ++zeroed;
      return { ...key, root: { ...key.root, yaw: 0 } };
    }) as unknown as typeof beat.keys,
  });
  const statements = stage.statements.map((group) => {
    if (group.type !== "group" || group.id !== id + "Walks") return group;
    assert(group.phasePose !== undefined);
    const { repeat } = group.phasePose;
    const cycle = repeat.cycle.map(zeroBeatLandYaw) as unknown as typeof repeat.cycle;
    const last = repeat.last?.map(zeroBeatLandYaw) as unknown as typeof repeat.last;
    return {
      ...group,
      phasePose: {
        ...group.phasePose,
        repeat: { ...repeat, cycle, ...(last !== undefined ? { last } : {}) },
      },
    };
  });
  assert.equal(zeroed, 4);
  return { ...stage, statements };
}
