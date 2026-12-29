import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStaging } from "@automovie/interface";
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

/** Only the straight closing fixture admits zero yaw at all four landings. */
function holdLandings(stage: IAutoMovieStaging, id: string): IAutoMovieStaging {
  const changed: string[] = [];
  const statements = stage.statements.map((group) => {
    if (group.type !== "group" || group.id !== id + "Walks") return group;
    return { ...group, statements: group.statements.map((way) => {
      if (way.type !== "group" || way.id !== "way") return way;
      return { ...way, statements: way.statements.map((touch) => {
        if (touch.type !== "relation" || !/^touch[3578]$/u.test(touch.id)) return touch;
        const { hold } = touch;
        assert(hold);
        assert.deepEqual(hold.turnY, { type: "bounded", least: -10, most: 10 });
        changed.push(touch.id);
        return { ...touch, hold: { ...hold, turnY: { type: "held", value: 0 } as const } };
      }) };
    }) };
  });
  assert.deepEqual(changed, ["touch3", "touch5", "touch7", "touch8"]);
  return { ...stage, statements };
}
