import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standingPerformanceState } from "../../test/motions/standingPerformanceState";
import { HumanMountOnTrajectories } from "./HumanMountOnTrajectories";
import type { IHumanMountOnTrajectoriesProps } from "./IHumanMountOnTrajectoriesProps";
import { prepareSeatedPalms } from "./prepareSeatedPalms";

test.each(["straight", "crossing"] as const)("both mount arms share each thigh station and still refuse a swept thumb collision during a %s climb", async (kind: "straight" | "crossing"): Promise<void> => {
  const { context }: standingPerformanceState.IResult = await standingPerformanceState();
  const { body, entry } = context;
  const palms: ReturnType<typeof prepareSeatedPalms> =
    prepareSeatedPalms(body, entry.posture);
  const contacts: number[] = [];
  const lower: number[] = [];
  let instant: number = 0;
  // Holding the legs straight obstructs the reach to the lap.
  let shift: number = 0;
  const props: IHumanMountOnTrajectoriesProps = {
    body,
    pose: entry.pose,
    plan: {
      posture(t: number): IAutoMovieMotionHumanPosture {
        lower.push(t);
        instant = t;
        return shift === 0 ? entry.posture : {
          ...entry.posture,
          root: { ...entry.posture.root, x: entry.posture.root.x + shift },
        };
      },
      events: [],
      contacts: [],
      end: 3,
    },
    duration: 3,
    climb: 2,
    materialSeat: true,
    ...(kind === "straight" ? {} : {
      crossing: { side: "left" as const, apex: 1, landing: 1.5 },
    }),
    swing: () => null,
    tempo: 1,
    palmStations: new Map(),
    palms: {
      ...palms,
      left: {
        ...palms.left,
        skin(thigh: IAutoMovieResolvedBone): IAutoMovieVector3 {
          contacts.push(instant);
          return palms.left.skin(thigh);
        },
      },
    },
  };
  const result: ReturnType<typeof HumanMountOnTrajectories> = HumanMountOnTrajectories(props);
  assert.ok(!result.success);
  const side: string = kind === "straight" ? "left" : "right";
  assert.ok(result.errors.some(({ reason }) => reason.includes(side + "ThumbDistal") && reason.includes(side + "UpperLeg")));
  assert.ok(contacts.some((t: number): boolean => t > 0 && t < 2));
  assert.equal(contacts.length, new Set(contacts).size);
  assert.equal(lower.length, new Set(lower).size);
  assert.ok(result.value !== null);
  lower.length = 0;
  for (const t of [2, 0, 1, 2]) result.value.posture(t);
  assert.deepEqual(lower, [2, 0, 1, 2]);
  if (kind === "crossing") return;
  contacts.length = lower.length = 0;
  const settled: ReturnType<typeof HumanMountOnTrajectories> = HumanMountOnTrajectories(props);
  assert.ok(!settled.success);
  assert.deepEqual(settled.errors, result.errors);
  assert.ok(lower.length > 0);
  assert.equal(contacts.length, 0);
  shift = 0.1;
  const moved: ReturnType<typeof HumanMountOnTrajectories> = HumanMountOnTrajectories(props);
  assert.ok(!moved.success);
  assert.ok(contacts.length > 0);
  const { palmStations: _placed, ...fresh } = props;
  const independent: ReturnType<typeof HumanMountOnTrajectories> = HumanMountOnTrajectories(fresh);
  assert.ok(!independent.success);
  assert.deepEqual(moved.errors, independent.errors);
});
