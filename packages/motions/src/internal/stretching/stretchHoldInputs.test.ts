import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { stretchHoldInputs } from "./stretchHoldInputs";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

type Context =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>;

async function standing(): Promise<Context> {
  return motionActionContext(await humanFixtureBody("m-average"), {
    kind: "crossBody",
  });
}

function withEntry(
  context: Context,
  entry: Partial<IAutoMovieMotionHumanEntryState>,
): Context {
  return { ...context, entry: { ...context.entry, ...entry } };
}

test("admits a bare two-foot ground stand", async () => {
  assert.equal(stretchHoldInputs(await standing()), true);
});

test("refuses each entry the compact hold cannot replay", async () => {
  const context: Context = await standing();
  const posture = context.entry.posture;
  const leg = posture.limbs.leftLeg;
  const cases: readonly [string, Partial<IAutoMovieMotionHumanEntryState>][] = [
    ["a seated base", { base: { kind: "seated" } }],
    ["a held prop", { holds: { left: "cup" } }],
    [
      "a used prop",
      { uses: { right: { tip: "tip", line: "forearm" } } },
    ],
    [
      "a support off the ground",
      {
        supports: context.entry.supports.map((support) => ({
          ...support,
          support: { kind: "prop", subject: "deck" },
        })),
      },
    ],
    ["authored digits", { posture: { ...posture, digits: {} } }],
    ["a body rotation", { posture: { ...posture, rotation: { about: { x: 0, y: 0, z: 0 }, turn: { x: 0, y: 0, z: 0, w: 1 } } } }],
  ];
  for (const [name, entry] of cases)
    assert.equal(stretchHoldInputs(withEntry(context, entry)), false, name);
  assert.ok(leg !== undefined, "the stand keys its legs");
  const contacts: readonly [string, Partial<IAutoMovieHumanLimbGoal>][] = [
    ["on", { on: "hips" }],
    ["clear", { clear: [] }],
    ["rests", { rests: [] }],
    ["clearanceOn", { clearanceOn: { clear: [], rests: [] } }],
  ];
  for (const [key, contact] of contacts)
    assert.equal(
      stretchHoldInputs(
        withEntry(context, {
          posture: {
            ...posture,
            limbs: { ...posture.limbs, leftLeg: { ...leg!, ...contact } },
          },
        }),
      ),
      false,
      key,
    );
});

test("admits a limb goal that only places the limb", async () => {
  const context: Context = await standing();
  const posture = context.entry.posture;
  const leg = posture.limbs.leftLeg!;
  assert.equal(
    stretchHoldInputs(
      withEntry(context, {
        posture: {
          ...posture,
          limbs: { ...posture.limbs, leftLeg: { point: leg.point, bend: leg.bend } },
        },
      }),
    ),
    true,
  );
});
