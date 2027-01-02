import type { IAutoMovieStaging, IAutoMovieStagingPhasePose } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IMotionStage } from "../stages/IMotionStage.ts";

/** Independent edits of the seed walk. Keep every unedited declaration by identity. */
export function walkEdits({ staging, edited }: IMotionStage) {
  assert(edited);
  const { bodies, statements } = staging;
  const last = bodies.at(-1)!;
  assert(last.id.startsWith("person-"));
  let moves = 0;
  const mark: IAutoMovieStaging = {
    ...staging,
    statements: statements.map((group) => {
      if (group.type !== "group" || group.id !== last.id + "Walks") return group;
      if (group.phasePose !== undefined) {
        const updated: IAutoMovieStagingPhasePose = bumpFirstSwingLift(group.phasePose, 0.02);
        ++moves;
        return { ...group, phasePose: updated };
      }
      return {
        ...group,
        statements: group.statements.map((way) => {
          if (way.type !== "group" || way.id !== "way") return way;
          return {
            ...way,
            statements: way.statements.map((touch) => {
              if (touch.type !== "relation" || touch.id !== "touch5") return touch;
              const { a } = touch;
              assert(a.type === "offset" && a.from.type === "offset");
              const { by } = a.from;
              ++moves;
              return {
                ...touch,
                a: {
                  ...a,
                  from: {
                    ...a.from,
                    by: { ...by, position: { ...by.position, z: by.position.z + 0.02 } },
                  },
                },
              };
            }),
          };
        }),
      };
    }),
  };
  assert.equal(moves, 1);
  const insert: IAutoMovieStaging = {
    ...staging,
    statements: [
      statements[0]!,
      { type: "instant", id: "unrelated", at: { type: "second", second: 0.1 } },
      ...statements.slice(1),
    ],
  };
  const reverse: IAutoMovieStaging = {
    ...staging,
    bodies: [bodies[0]!, ...bodies.slice(1).reverse()],
    statements: [statements[0]!, ...statements.slice(1).reverse()],
  };
  return { original: staging, distance: edited, mark, insert, ...(bodies.length > 2 && { reverse }) };
}

function bumpFirstSwingLift(
  phasePose: IAutoMovieStagingPhasePose,
  delta: number,
): IAutoMovieStagingPhasePose {
  let changed = false;
  const cycle = phasePose.repeat.cycle.map((beat) => {
    if (changed) return beat;
    const keys = beat.keys.map((key) => {
      if (changed || key.targets === undefined) return key;
      const targets = key.targets.map((target) => {
        if (changed || target.mode !== "swing" || typeof target.lift !== "number") return target;
        changed = true;
        return { ...target, lift: target.lift + delta };
      });
      return { ...key, targets };
    }) as unknown as typeof beat.keys;
    return { ...beat, keys };
  }) as unknown as typeof phasePose.repeat.cycle;
  assert.equal(changed, true, "Expected one swing lift target in phasePose");
  return { ...phasePose, repeat: { ...phasePose.repeat, cycle } };
}
