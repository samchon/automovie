import type { IAutoMovieCompilerLocation, IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanExpression as Expression } from "./AutoMovieMotionHumanExpression";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.test.ts",
  line: 10,
  column: 3,
};

function admit(play: IAutoMovieMotionHumanPlay): void {
  const [action] = humanPerformer(location, "a", [play]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanExpression", () => {
  test("laugh splits each pulse into lead and rest around its note peak and keeps the 0.15 s recovery cut", () => {
    const heave = {
      jaw: [18, 0, 0] as const,
      chest: [6, 0, 0] as const,
      leftShoulder: [0, 8, 0] as const,
      rightShoulder: [0, 8, 0] as const,
    };
    const pulse = { duration: 0.21, peak: 0.09, angles: heave } as const;
    const play = Expression.laugh({
      approach: 0.125,
      recover: 0.375,
      pulses: [pulse, pulse, pulse, pulse, pulse, pulse],
    });
    assert.equal(play.law.policy?.decisive, "voice");
    assert.deepEqual(play.law.policy?.interrupts?.any, [
      { window: { start: "recover", end: 1 }, kind: "inertialize", entry: 0, blend: 0.15 },
    ]);
    const names = play.binding?.timing?.phases.map(({ name }) => name) ?? [];
    assert.deepEqual(
      names.filter((name) => name.startsWith("note")),
      ["note1", "note2", "note3", "note4", "note5", "note6"],
    );
    assert.equal(play.binding?.groups?.expression?.length, 6);
    admit(play);
  });

  test("painClutch binds gripOn for head/chest/neck and handBack for lowerBack with free-hand entry", () => {
    const cases: readonly {
      params: Expression.IPainClutch;
      expectedType: "gripOn" | "handBack";
      expectedSite: string;
    }[] = [
      {
        params: { site: "head", hand: "right", approach: 0.625, hold: 0.75, recover: 0.5, guard: { head: [10, 0, 0] } },
        expectedType: "gripOn",
        expectedSite: "templeRight",
      },
      {
        params: { site: "chest", hand: "left", approach: 0.625, hold: 0.5, recover: 0.5, guard: { chest: [8, 0, 0] } },
        expectedType: "gripOn",
        expectedSite: "sternum",
      },
      {
        params: { site: "back", hand: "right", turn: 15, approach: 0.625, hold: 0.75, recover: 0.5, guard: { spine: [8, 0, 0] } },
        expectedType: "handBack",
        expectedSite: "lowerBack",
      },
      {
        params: { site: "back", hand: "left", turn: 15, approach: 0.625, hold: 0.75, recover: 0.5, guard: { spine: [8, 0, 0] } },
        expectedType: "handBack",
        expectedSite: "lowerBack",
      },
      {
        params: { site: "neck", hand: "left", approach: 0.625, hold: 0.75, recover: 0.5, guard: { neck: [8, 0, 0] } },
        expectedType: "gripOn",
        expectedSite: "neckLeft",
      },
    ];
    for (const { params, expectedType, expectedSite } of cases) {
      const play = Expression.painClutch(params);
      assert.equal(play.law.policy?.decisive, "grip");
      assert.deepEqual(play.law.base, { type: "entered", props: { require: { free: [params.hand] } } });
      assert.deepEqual(play.law.policy?.interrupts?.any, [
        { window: { start: "release", end: 1 }, kind: "inertialize", entry: 0, blend: 0.15 },
      ]);
      const contact = play.binding?.groups?.expression?.[1];
      assert.equal(contact?.type, expectedType);
      if (contact?.type === "gripOn") {
        assert.deepEqual(contact.props.target, { type: "site", site: expectedSite });
      } else if (contact?.type === "handBack") {
        assert.equal(contact.props.site, expectedSite);
      }
      admit(play);
    }
  });

  test("cry covers cheekRight through all sob pulses and requires a free right hand", () => {
    const heave = {
      chest: [5, 0, 0] as const,
      leftShoulder: [0, 6, 0] as const,
      rightShoulder: [0, 6, 0] as const,
    };
    const sob = { duration: 0.5, peak: 0.2, angles: heave } as const;
    const play = Expression.cry({
      approach: 0.625,
      recover: 0.5,
      hands: { action: "coverCheek", side: "right" },
      pulses: [sob, sob, sob, sob, sob, sob, sob, sob],
    });
    assert.equal(play.law.policy?.decisive, "cover");
    assert.deepEqual(play.law.base, { type: "entered", props: { require: { free: ["right"] } } });
    const names = play.binding?.timing?.phases.map(({ name }) => name) ?? [];
    assert.deepEqual(
      names.filter((name) => name.startsWith("sob")),
      ["sob1", "sob2", "sob3", "sob4", "sob5", "sob6", "sob7", "sob8"],
    );
    const face = play.binding?.groups?.expression?.at(-1);
    assert.ok(face?.type === "reachFace");
    assert.equal(face.props.region, "cheekRight");
    assert.equal(face.props.start, "cover");
    assert.equal(face.props.end, "release");
    admit(play);
  });

  test("selfAction binds neckRoll and shoulderRoll orbits with rollPeak phases and no hand contacts", () => {
    const neckOrbit: Expression.IOrbit = {
      enter: { duration: 0.3, angles: { neck: [15, 0, 0] } },
      peak: { duration: 0.3, angles: { neck: [0, 15, 0] } },
      leave: { duration: 0.4, peak: 0.2, angles: { neck: [-10, 0, 0] } },
    };
    const shoulderOrbit: Expression.IOrbit = {
      enter: { duration: 0.3, angles: { leftShoulder: [0, 12, 0], rightShoulder: [0, 12, 0] } },
      peak: { duration: 0.3, angles: { leftShoulder: [0, 0, 12], rightShoulder: [0, 0, 12] } },
      leave: { duration: 0.4, peak: 0.2, angles: { leftShoulder: [0, -6, 0], rightShoulder: [0, -6, 0] } },
    };
    for (const [play, peaks] of [
      [
        Expression.selfAction({
          kind: "neckRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [neckOrbit],
        }),
        ["rollPeak1"],
      ],
      [
        Expression.selfAction({
          kind: "shoulderRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [shoulderOrbit, shoulderOrbit],
        }),
        ["rollPeak1", "rollPeak2"],
      ],
    ] as const) {
      assert.equal(play.law.policy?.decisive, "strokeStart");
      const names = play.binding?.timing?.phases.map(({ name }) => name) ?? [];
      assert.deepEqual(
        names.filter((name) => name.startsWith("rollPeak")),
        [...peaks],
      );
      assert.ok(play.binding?.groups?.expression?.every((op) => op.type === "add"));
      admit(play);
    }
  });
});
