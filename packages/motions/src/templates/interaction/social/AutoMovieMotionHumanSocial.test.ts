import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { AutoMovieMotionHumanSocial } from "../../../index";

describe("AutoMovieMotionHumanSocial", () => {
  /**
   * Every public mutual record casts each role to the action its contract
   * names.
   *
   * A mutual record is data: it names the roles and chooses the ordinary
   * action, with its parameters, that each role performs for one cast. The
   * gallery and productions bind the roles to playings and join them through
   * `AutoMovieMotionHumanChain.together`, so a wrong partner or action key
   * places a role against the wrong body or an unregistered law.
   *
   * Scenarios, one row per record, cast `a`, `b`, `c`, `d` in role order:
   *
   * 1. The record's name and roles, in placement order.
   * 2. Each role's action key and parameters: the partner is the opposite
   *    role's subject, and the shared parameters reach the role unchanged.
   */
  test("casts every role of each mutual record to its action", () => {
    interface IRow {
      record: IAutoMovieMotionHumanMutual;
      name: string;
      params: object;
      acts: Record<string, IAutoMovieMotionHumanMutual.IAct>;
    }
    const window = { from: 1, to: 1.5 };
    const table = {
      table: { x: 0, y: 0.75, z: 0 },
      surface: { prop: "table", point: "top" },
      sway: 6,
      pin: 45,
      timing: { approach: 1, ready: 0.3, struggle: 2, press: 0.6, hold: 0.5, recover: 1 },
    };
    const leftPad = { prop: "table", point: "leftPad" };
    const rightPad = { prop: "table", point: "rightPad" };
    const rows: IRow[] = [
      {
        record: AutoMovieMotionHumanSocial.hug(),
        name: "hug",
        params: {},
        acts: {
          one: {
            name: "touch",
            params: {
              target: { kind: "person", subject: "b", region: "upperBack" },
              other: { kind: "person", subject: "b", region: "lowerBack" },
              hand: "right",
              effector: "palm",
              kind: "hold",
              hold: 1,
            },
          },
          other: {
            name: "touch",
            params: {
              target: { kind: "person", subject: "a", region: "upperBack" },
              other: { kind: "person", subject: "a", region: "lowerBack" },
              hand: "right",
              effector: "palm",
              kind: "hold",
              hold: 1,
            },
          },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.shoulderClasp(),
        name: "shoulderClasp",
        params: { hold: 2 },
        acts: {
          one: {
            name: "touch",
            params: {
              target: { kind: "person", subject: "b", region: "shoulderLeft" },
              hand: "right",
              effector: "palm",
              kind: "hold",
              hold: 2,
            },
          },
          other: {
            name: "touch",
            params: {
              target: { kind: "person", subject: "a", region: "shoulderLeft" },
              hand: "right",
              effector: "palm",
              kind: "hold",
              hold: 2,
            },
          },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.bump(),
        name: "fistBump",
        params: { window },
        acts: {
          one: { name: "fistBump", params: { partner: "b", window } },
          other: { name: "fistBump", params: { partner: "a", window } },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.toast(),
        name: "toast",
        params: { glasses: { host: "g1", guest: "g2" } },
        acts: {
          host: { name: "fistBump", params: { partner: "b", prop: "g1" } },
          guest: { name: "fistBump", params: { partner: "a", prop: "g2" } },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.toastOfFour(),
        name: "toastOfFour",
        params: { at: { x: 0, y: 1.3, z: 0 } },
        acts: {
          host: { name: "fistBump", params: { partner: "b", at: { x: 0, y: 1.3, z: 0 } } },
          guest: { name: "fistBump", params: { partner: "a", at: { x: 0, y: 1.3, z: 0 } } },
          third: { name: "fistBump", params: { partner: "d", at: { x: 0, y: 1.3, z: 0 } } },
          fourth: { name: "fistBump", params: { partner: "c", at: { x: 0, y: 1.3, z: 0 } } },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.rockPaperScissors(),
        name: "rockPaperScissors",
        params: {},
        acts: {
          one: { name: "shakeFist", params: { count: 3 } },
          other: { name: "shakeFist", params: { count: 3 } },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.armWrestle(),
        name: "armWrestle",
        params: { ...table, winner: "other", pads: { one: leftPad, other: rightPad } },
        acts: {
          one: {
            name: "armWrestleRole",
            params: { ...table, partner: "b", role: "loser", pad: leftPad, partnerPad: rightPad },
          },
          other: {
            name: "armWrestleRole",
            params: { ...table, partner: "a", role: "winner", pad: rightPad, partnerPad: leftPad },
          },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.thumbWrestle(),
        name: "thumbWrestle",
        params: {},
        acts: {
          one: { name: "handshake", params: { partner: "b", pumps: 5 } },
          other: { name: "handshake", params: { partner: "a", pumps: 5 } },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.carry(),
        name: "carry",
        params: { carry: "piggyback", hold: 3 },
        acts: {
          bearer: { name: "bearing", params: { carry: "piggyback", hold: 3, lift: 0, of: "b" } },
          borne: { name: "borne", params: { carry: "piggyback", hold: 3, lift: 0, partner: "a" } },
        },
      },
      {
        record: AutoMovieMotionHumanSocial.supportWalk(),
        name: "supportWalk",
        params: { duration: 4 },
        acts: {
          helped: {
            name: "supportedWalk",
            params: { duration: 4, helper: "b", second: "c" },
          },
          helper: {
            name: "supportingWalk",
            params: { duration: 4, of: "a", beside: "c", side: "left" },
          },
          second: {
            name: "supportingWalk",
            params: { duration: 4, of: "a", beside: "b", side: "right" },
          },
        },
      },
    ];
    for (const row of rows) {
      const roles: string[] = Object.keys(row.acts);
      const cast: Record<string, string> = Object.fromEntries(
        roles.map((role: string, index: number): [string, string] => [role, "abcd"[index]!]),
      );

      // 1. Name and roles in placement order.
      assert.equal(row.record.name, row.name);
      assert.deepEqual(row.record.roles, roles, `${row.name} roles`);

      // 2. Each role's action and parameters.
      for (const role of roles)
        assert.deepEqual(
          row.record.act(role, row.params, cast),
          row.acts[role],
          `${row.name} ${role}`,
        );
    }
  });

  /**
   * Each factory hands out a record of its own, so one caller's edit never
   * reaches another's.
   *
   * Scenarios:
   *
   * 1. Two calls of each factory return distinct records whose role lists are
   *    distinct arrays; renaming one record leaves a later call's name as the
   *    contract gives it.
   * 2. `helpUp`'s helper act prefers the squat; bending a joint of the
   *    preferred posture one act returned leaves the next act's posture as it
   *    was.
   */
  test("hands out a fresh record on every call", () => {
    const factories: readonly (() => IAutoMovieMotionHumanMutual)[] = [
      AutoMovieMotionHumanSocial.hug,
      AutoMovieMotionHumanSocial.shoulderClasp,
      AutoMovieMotionHumanSocial.bump,
      AutoMovieMotionHumanSocial.toast,
      AutoMovieMotionHumanSocial.toastOfFour,
      AutoMovieMotionHumanSocial.rockPaperScissors,
      AutoMovieMotionHumanSocial.armWrestle,
      AutoMovieMotionHumanSocial.thumbWrestle,
      AutoMovieMotionHumanSocial.carry,
      AutoMovieMotionHumanSocial.helpUp,
      AutoMovieMotionHumanSocial.supportWalk,
      AutoMovieMotionHumanSocial.grappling,
    ];
    // 1. Records and role lists are not shared.
    for (const factory of factories) {
      const first: IAutoMovieMotionHumanMutual = factory();
      const name: string = first.name;
      first.name = "edited";
      const second: IAutoMovieMotionHumanMutual = factory();
      assert.equal(second.name, name);
      assert.notStrictEqual(second.roles, first.roles, `${name} roles`);
    }

    // 2. The preferred posture is not shared between acts.
    const cast = { helper: "a", helped: "b" } as const;
    const prefer = (): IAutoMovieMotionHumanLieDown.IPose => {
      const params = AutoMovieMotionHumanSocial.helpUp().act("helper", {}, cast)
        .params as IAutoMovieMotionHumanSupport.IParams;
      return params.stances[0]!.prefer!;
    };
    const first: IAutoMovieMotionHumanLieDown.IPose = prefer();
    const second: IAutoMovieMotionHumanLieDown.IPose = prefer();
    const before: IAutoMovieMotionHumanLieDown.IPose = structuredClone(second);
    first.pitch += 90;
    for (const bone of Object.keys(first.joints) as (keyof IAutoMovieMotionHumanJoints.Angles)[])
      first.joints[bone] = [90, 90, 90];
    assert.deepEqual(second, before);
  });
});
