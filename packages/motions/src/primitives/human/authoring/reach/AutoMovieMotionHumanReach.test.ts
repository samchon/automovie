import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanObject, AutoMovieMotionHumanReach as Reach } from "../../../../index";
import { authoredFeatureStageEquipment } from "../../../../executable/cases/feature/authoredFeatureStageEquipment";
import { helmetFeatures } from "../../../../executable/cases/feature/helmetFeatures";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { jacketFeatures } from "../../../../executable/cases/feature/jacketFeatures";
import { medalFeatures } from "../../../../executable/cases/feature/medalFeatures";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { reachArmFeatures } from "../../../../executable/cases/feature/reachArmFeatures";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { here } from "../../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { onUnlikePeople } from "../../../../internal/test/motions/onUnlikePeople";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { UNLIKE_PEOPLE } from "../../../../internal/test/people/UNLIKE_PEOPLE";

const session = motionSession.file();
const location = here();

const IDENTITY = AutoMovieGeometryQuaternion.identity();
const RIGHT_POINT: IAutoMovieVector3 = { x: -0.2, y: 1.1, z: 0.45 };
const LEFT_POINT: IAutoMovieVector3 = { x: 0.2, y: 1.1, z: 0.45 };

const REACH_PHASES: readonly playHumanOperand.IPhase[] = [
  { name: "reach", length: 0.6 },
  { name: "hold", length: 0.6, event: true },
  { name: "back", length: 0.6, event: true },
];

function palmArm(side: AutoMovieHumanSide, point: IAutoMovieVector3) {
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "palm" },
    target: { type: "world", transform: { position: point, rotation: IDENTITY } },
    align: "frame",
  };
  return {
    side,
    stages: [{ type: "goal" as const, goal, start: "hold", end: "back" }],
    start: "start",
    back: "end",
  };
}

/** An instant of the played operations. */
function act(event: string) {
  return { type: "event", subject: "a", event, action: "act" } as const;
}

/** Play every case and require that none has a finding, all of them in one comparison. */
function judge(cases: readonly playHumanOperand.IProps[]): void {
  assert.deepEqual(
    Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props, session)])),
    Object.fromEntries(cases.map(({ name }) => [name, []])),
  );
}

function admit<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
): void {
  const [action] = humanPerformer(location, "a", [{
    name: operation.type,
    law: {
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: operation.type, name: "reach" }],
      policy: {},
    },
    binding: { timing: { phases }, operands: { reach: operation } },
  }]).actions;
  assert.ok(action?.program.type === "program");
  const compiled = session().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
}

describe("AutoMovieMotionHumanReach", () => {
  test("two instantaneous goals cannot occupy the same cue even when their frames agree", () => {
    const arm = palmArm("right", RIGHT_POINT);
    const stage = { type: "goal", start: "hold", goal: arm.stages[0]!.goal } as const;
    assert.deepEqual(playHumanOperand({
      name: "coincident-arm-goals",
      location,
      phases: REACH_PHASES,
      declare: () => [Reach.arm<string>({ ...arm, stages: [stage, stage] })],
      promises: [{ type: "refuse", axis: "stages" }],
    }, session), []);
  });

  test("a lean preserves the requested arm reserve at a reachable palm target", () => {
    const arm = palmArm("right", RIGHT_POINT);
    const stage = arm.stages[0]!;
    const goal = { ...stage.goal, margin: { type: "share", share: 0.8 } as const };
    assert.deepEqual(playHumanOperand({
      name: "lean-with-reserve",
      location,
      phases: REACH_PHASES,
      declare: () => [Reach.arm<string>({ ...arm, recourse: ["lean"], stages: [{ ...stage, goal }] })],
      promises: [{
        type: "meet",
        a: { type: "socket", socket: "palmRight" },
        b: { type: "world", point: RIGHT_POINT },
        during: { type: "at", instants: [{ type: "event", subject: "a", event: "hold", action: "act" }] },
      }],
    }, session), []);
  });

  test("arm lays the palm on its world target through the hold and returns to entry on both bodies", () => {
    const cases = UNLIKE_PEOPLE.map((body) => ({
      name: `reach-arm-${body}`,
      location,
      performers: [{ subject: "a", body }],
      phases: REACH_PHASES,
      declare: () => [Reach.arm<string>(palmArm("right", RIGHT_POINT))],
      promises: [
        {
          type: "meet",
          a: { type: "socket", socket: "palmRight" },
          b: { type: "world", point: RIGHT_POINT },
          during: {
            type: "between",
            from: { type: "event", subject: "a", event: "hold", action: "act" },
            to: { type: "event", subject: "a", event: "back", action: "act" },
          },
        } as IMotionFeaturePromise,
        {
          type: "travel",
          point: { type: "joint", bone: "rightHand" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        } as IMotionFeaturePromise,
      ],
    }));
    assert.deepEqual(
      Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props, session)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });

  test("wipe draws the palm over the region toward the hand's own side on both bodies and both hands", () => {
    const at = (event: string) => ({ type: "event", subject: "a", event, action: "act" }) as const;
    const cases = UNLIKE_PEOPLE.flatMap((body) => (["left", "right"] as const).map((side) => {
      const palm = { type: "region", region: side === "left" ? "palmLeft" : "palmRight" } as const;
      return {
        name: `reach-wipe-${side}-${body}`,
        location,
        performers: [{ subject: "a", body }],
        phases: REACH_PHASES,
        declare: () => [Reach.face<string>({ side, region: "forehead", contact: "wipe", start: "hold", end: "back" })],
        promises: [
          {
            type: "meet", on: "surface", a: palm, b: { type: "region", region: "forehead" },
            during: { type: "between", from: at("hold"), to: at("back") }, within: 0.01,
          },
          {
            // Half the breadth of either body's hand is more than 3 centimetres.
            type: "travel", point: palm, from: at("hold"), to: at("back"),
            along: { x: side === "left" ? 1 : -1, y: 0, z: 0 }, minimum: 0.03,
          },
        ] satisfies readonly IMotionFeaturePromise[],
      };
    }));
    assert.deepEqual(
      Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props, session)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });

  test("a wipe follows the way it is given", () => {
    const at = (event: string) => ({ type: "event", subject: "a", event, action: "act" }) as const;
    const palm = { type: "region", region: "palmRight" } as const;
    assert.deepEqual(playHumanOperand({
      name: "reach-wipe-down-the-cheek",
      location,
      phases: REACH_PHASES,
      declare: () => [Reach.wipe<string>({
        side: "right", region: "cheekRight", start: "hold", end: "back",
        stroke: { from: { up: { metres: 0.02 } }, to: { up: { metres: -0.02 } } },
      })],
      promises: [
        {
          type: "travel", point: palm, from: at("hold"), to: at("back"), measure: "height",
          minimum: -0.045, maximum: -0.025,
        },
        { type: "travel", point: palm, from: at("hold"), to: at("back"), minimum: 0.035, maximum: 0.045 },
      ],
    }, session), []);
  });

  test("drink holds the rim at the mouth while the cup is tipped and comes upright", () => {
    const at = (event: string) => ({ type: "event", subject: "a", event, action: "act" }) as const;
    const lip = { type: "site", prop: "cup", site: "lip" } as const;
    const middle = { type: "site", prop: "cup", site: "body" } as const;
    const cases = UNLIKE_PEOPLE.map((body) => ({
      name: `reach-drink-${body}`,
      location,
      performers: [{ subject: "a", body }],
      props: [{
        ...AutoMovieMotionHumanObject.prop({
          id: "cup",
          location,
          subject: AutoMovieArchetypeDrinkware.create({
            location, kind: "cup", wall: 0.004, handleDiameter: 0.008, handleLoop: 0.025, handleOpening: 0.018, mass: 0.18,
          }, 1),
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        }),
        held: { subject: "a", side: "right" as const, site: "body" },
      }],
      phases: [
        { name: "raise", length: 0.8 },
        { name: "atLips", length: 0.5, event: true },
        { name: "tipped", length: 0.6, event: true },
        { name: "righting", length: 0.5, event: true },
        { name: "upright", length: 0.8, event: true },
      ],
      declare: () => [Reach.drink<string>({
        side: "right", prop: "cup", site: "lip", start: "atLips",
        tip: { start: "tipped", end: "righting", degrees: 40 }, end: "upright",
      })],
      promises: [
        {
          type: "meet", a: lip, b: { type: "region", region: "mouth" },
          during: { type: "between", from: at("atLips"), to: at("upright") },
        },
        // The cup stands ahead of the lips, and its middle comes up as it is tipped about the rim.
        {
          type: "past", point: middle, of: lip, along: { x: 0, y: 0, z: 1 }, minimum: 0.02,
          during: { type: "at", instants: [at("atLips"), at("tipped"), at("righting"), at("upright")] },
        },
        { type: "travel", point: middle, from: at("atLips"), to: at("tipped"), measure: "height", minimum: 0.02 },
        { type: "travel", point: middle, from: at("tipped"), to: at("upright"), measure: "height", maximum: -0.02 },
      ] satisfies readonly IMotionFeaturePromise[],
    }));
    assert.deepEqual(
      Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props, session)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });

  test("meet, face, leg, openPalmReturn, side and wrap bring the limb where they say on unlike people, and take it back", () => {
    playHumanOperand.keeps(onUnlikePeople(reachArmFeatures(), [
      "reach-meet-palms", "reach-face-cover-forehead", "reach-leg-sole-on-step",
      "reach-open-palm-and-return", "reach-side-nearer-hand", "reach-wrap-from-behind",
    ]));
  });

  test("overHead carries a shell and a neck loop over the crown before it seats them, on unlike people", () => {
    const above = (prop: string, subject: string): IMotionFeaturePromise => ({
      type: "past", point: { type: "site", prop, site: "wear" }, of: { type: "region", subject, region: "crown" },
      along: { x: 0, y: 1, z: 0 }, minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
      during: { type: "at", instants: ["lifted"] },
    });
    playHumanOperand.keeps([
      ...onUnlikePeople(helmetFeatures(authoredFeatureStageEquipment().helmet), ["helmet-put-on"])
        .map((worn) => ({ ...worn, promises: [...worn.promises, above("helmet", "a")] })),
      ...onUnlikePeople(medalFeatures(), ["medal-over-head"])
        .map((worn) => ({ ...worn, promises: [...worn.promises, above("medal", "b")] })),
    ]);
  });

  test("thread has the fingertips in the sleeve's opening and then the whole hand past its exit, on unlike people", () => {
    // Half the width of the jacket's square opening.
    const within = 0.19 / 2;
    playHumanOperand.keeps(onUnlikePeople(jacketFeatures(), ["handling-jacket-sleeves-in"]).map((worn) => ({
      ...worn,
      promises: [
        ...worn.promises,
        ...(["right", "left"] as const).flatMap((side): readonly IMotionFeaturePromise[] => {
          const at = (event: string) => ({ type: "at", instants: [{ type: "event", subject: "a", action: side, event }] } as const);
          return [
            {
              type: "meet", within, during: at("sleeveOpening"),
              a: { type: "region", region: side === "left" ? "middleTipLeft" : "middleTipRight" },
              b: { type: "site", prop: "jacket", site: `${side}SleeveOpening` },
            },
            {
              type: "past", along: { x: 0, y: -1, z: 0 }, minimum: 0, during: at("sleeveClear"),
              point: { type: "joint", bone: `${side}Hand` },
              of: { type: "site", prop: "jacket", site: `${side}SleeveExit` },
            },
          ];
        }),
      ],
    })));
  });

  test("both lays each palm on its own target at the same time", () => {
    judge(UNLIKE_PEOPLE.map((body) => ({
      name: `reach-both-${body}`, location, performers: [{ subject: "a", body }], phases: REACH_PHASES,
      declare: () => [Reach.both<string>({ left: palmArm("left", LEFT_POINT), right: palmArm("right", RIGHT_POINT) })],
      promises: ([["palmLeft", LEFT_POINT], ["palmRight", RIGHT_POINT]] as const).map(([socket, point]): IMotionFeaturePromise => ({
        type: "meet", a: { type: "socket", socket }, b: { type: "world", point },
        during: { type: "between", from: act("hold"), to: act("back") },
      })),
    })));
  });

  test("meet joins the fingertips, or lays the hand it is told over the other one", () => {
    const site = { type: "world", transform: { position: { x: 0, y: 1.1, z: 0.35 }, rotation: IDENTITY } } as const;
    const times = { contact: "hold", release: "back", back: "end" } as const;
    const during = { type: "between", from: act("hold"), to: act("back") } as const;
    judge(UNLIKE_PEOPLE.flatMap((body) => [
      {
        name: `reach-meet-fingertips-${body}`, location, performers: [{ subject: "a", body }], phases: REACH_PHASES,
        declare: () => [Reach.meet<string>({ site, times, contact: "fingertips" })],
        promises: [
          { type: "meet", a: { type: "region", region: "indexTipLeft" }, b: { type: "region", region: "indexTipRight" }, during },
          { type: "meet", a: { type: "region", region: "indexTipLeft" }, b: { type: "world", point: site.transform.position }, during },
        ],
      },
      ...(["left", "right"] as const).map((over) => ({
        name: `reach-meet-clasp-${over}-${body}`, location, performers: [{ subject: "a", body }], phases: REACH_PHASES,
        declare: () => [Reach.meet<string>({ site, times, contact: "clasp", over })],
        promises: [
          {
            type: "meet", during,
            a: { type: "region", region: over === "left" ? "palmLeft" : "palmRight" },
            b: { type: "region", region: over === "left" ? "handBackRight" : "handBackLeft" },
          },
          {
            type: "meet", during,
            a: { type: "region", region: over === "left" ? "handBackRight" : "handBackLeft" },
            b: { type: "world", point: site.transform.position },
          },
        ] satisfies readonly IMotionFeaturePromise[],
      })),
    ]));
  });

  test("point lays the index finger along the way to its target, wherever that is", () => {
    // Twenty metres away the way from the hand is the way from the chest within a degree.
    const ways = [{ x: -0.48, y: 0.2, z: 0.85 }, { x: 0.3, y: -0.1, z: 0.95 }].map((way) => {
      const length: number = Math.hypot(way.x, way.y, way.z);
      return { x: way.x / length, y: way.y / length, z: way.z / length };
    });
    judge(UNLIKE_PEOPLE.flatMap((body) => ways.map((along, i) => ({
      name: `reach-point-${i}-${body}`, location, performers: [{ subject: "a", body }], phases: REACH_PHASES,
      declare: () => [Reach.point<string>({
        side: "right", times: { point: "hold", relax: "back" },
        target: { type: "world", transform: { position: { x: -0.2 + 20 * along.x, y: 1.2 + 20 * along.y, z: 0.4 + 20 * along.z }, rotation: IDENTITY } },
      })],
      promises: [{
        type: "past", as: "share", along, minimum: Math.cos((5 * Math.PI) / 180),
        point: { type: "region", region: "indexTipRight" }, of: { type: "joint", bone: "rightIndexProximal" },
        during: { type: "between", from: act("hold"), to: act("back") },
      }],
    }))));
  });

  test("strike has the palm at its target at the stated instant and fastest on the way", () => {
    const target: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 0.45 };
    judge(UNLIKE_PEOPLE.map((body) => ({
      name: `reach-strike-${body}`, location, performers: [{ subject: "a", body }],
      phases: [{ name: "swing", length: 0.5 }, { name: "hit", length: 0.6, event: true }],
      declare: () => [Reach.strike<string>({
        limb: "rightArm", effector: { type: "hand", side: "right", surface: "palm" },
        target: { type: "world", transform: { position: target, rotation: IDENTITY } },
        outcome: { type: "land" }, speed: 4, start: "start", time: "hit", end: "end",
      })],
      promises: [
        {
          type: "meet", a: { type: "socket", socket: "palmRight" }, b: { type: "world", point: target },
          during: { type: "at", instants: [act("hit")] },
        },
        { type: "fastest", point: { type: "socket", socket: "palmRight" }, during: { type: "between", from: act("start"), to: act("hit") } },
      ],
    })));
  });

  test("travel makes a movement timed by it longer for a farther target", () => {
    const seconds = (body: string, point: IAutoMovieVector3): number | string => {
      const arm = palmArm("right", point);
      const feature = {
        name: `reach-travel-${body}-${point.y}`, location, performers: [{ subject: "a", body }],
        composition: playHumanOperand.compose({
          location,
          phases: {
            phases: [
              {
                name: "reach", event: false,
                length: {
                  type: "aimed", target: 0.05,
                  reach: Reach.travel({ limb: "rightArm", side: "right", target: arm.stages[0]!.goal.target }),
                },
              },
              { name: "hold", length: 0.2, fixed: true },
              { name: "back", length: 0.6, fixed: true },
            ],
          },
          declare: () => [Reach.arm<string>(arm)],
        }),
        promises: [],
      };
      const film = playMotionFeatureCase(session(), feature);
      if (!film.success) return film.errors.map(({ reason }) => reason).join("; ");
      return readMotionFeatureInstant(film.value, act("hold"));
    };
    assert.deepEqual(UNLIKE_PEOPLE.map((body) => {
      const near = seconds(body, { x: -0.2, y: 0.85, z: 0.3 });
      const far = seconds(body, { x: -0.2, y: 1.35, z: 0.45 });
      return typeof near === "string" || typeof far === "string" ? [near, far] : near > 0 && near < far;
    }), UNLIKE_PEOPLE.map(() => true));
  });

  test("both, meet, wrap, face, point, thread, openPalmReturn, overHead, strike, leg, side and travel declare valid reach operations", () => {
    const hold = [
      { name: "reach", length: 0.6, fixed: true, event: false },
      { name: "hold", length: 0.6, fixed: true },
      { name: "back", length: 0.6, fixed: true },
    ] as const;

    const both = Reach.both<string>({
      left: palmArm("left", LEFT_POINT),
      right: palmArm("right", RIGHT_POINT),
    });
    assert.equal(both.type, "reachBoth");
    admit(both, hold);

    const met = Reach.meet<string>({
      site: { type: "world", transform: { position: { x: 0, y: 1.2, z: 0.35 }, rotation: IDENTITY } },
      contact: "palms",
      times: { contact: "hold", release: "back", back: "end" },
    });
    assert.equal(met.type, "reachBoth");
    assert.equal(met.props.left.shape, "flat");
    admit(met, hold);

    const wrapped = Reach.wrap<string>({ partner: "b", on: "chestRight", side: "right", time: "hold", end: "back", back: "end" });
    assert.equal(wrapped.type, "reachArm");
    assert.equal(wrapped.props.keep?.onPartner?.region, "chestRight");
    admit(wrapped, hold);

    const face = Reach.face<string>({
      side: "right",
      region: "chin",
      contact: "touch",
      start: "hold",
      end: "back",
    });
    assert.equal(face.type, "reachFace");
    admit(face, hold);

    const pointed = Reach.point<string>({
      side: "right",
      target: { type: "world", transform: { position: { x: -0.8, y: 1.6, z: 2.5 }, rotation: IDENTITY } },
      times: { point: "hold", relax: "back" },
    });
    assert.equal(pointed.type, "reachPoint");
    admit(pointed, hold);

    const threaded = Reach.thread<string>({
      garment: "jacket",
      limb: "rightArm",
      opening: "rightSleeveOpening",
      direction: "on",
      times: { opening: "hold", clear: "back" },
    });
    assert.equal(threaded.type, "reachThread");
    admit(threaded, hold);

    const openPalm = Reach.openPalmReturn<string>({
      side: "right",
      target: { type: "world", transform: { position: RIGHT_POINT, rotation: IDENTITY } },
      time: "hold",
      holdEnd: "back",
    });
    assert.equal(openPalm.type, "reachOpenPalmReturn");
    admit(openPalm, hold);

    const overHead = Reach.overHead<string>({
      prop: "helmet",
      wear: "wear",
      times: { lifted: "reach", placed: "hold", release: "back" },
    });
    assert.equal(overHead.type, "reachOverHead");
    admit(overHead, hold);

    const struck = Reach.strike<string>({
      limb: "rightArm",
      effector: { type: "hand", side: "right", surface: "palm" },
      target: { type: "world", transform: { position: { x: -0.15, y: 1.35, z: 0.55 }, rotation: IDENTITY } },
      outcome: { type: "land" },
      speed: 4,
      start: "start",
      time: "hold",
      end: "end",
    });
    assert.equal(struck.type, "strike");
    admit(struck, hold);

    const leg = Reach.leg<string>({
      side: "right",
      stages: [{
        type: "goal",
        goal: {
          effector: { type: "foot", side: "right", point: "sole" },
          target: { type: "world", transform: { position: { x: -0.15, y: 0.35, z: 0.3 }, rotation: IDENTITY } },
          align: "frame",
        },
        start: "hold",
        end: "back",
      }],
      back: "end",
    });
    assert.equal(leg.type, "reachLeg");
    admit(leg, hold);

    const sided = Reach.side<string>(
      {
        type: "strain",
        goal: {
          goal: {
            effector: { type: "hand", side: "right", surface: "palm" },
            target: { type: "world", transform: { position: RIGHT_POINT, rotation: IDENTITY } },
            align: "frame",
          },
        },
      },
      Reach.arm<string>(palmArm("left", LEFT_POINT)),
      Reach.arm<string>(palmArm("right", RIGHT_POINT)),
    );
    assert.equal(sided.type, "sided");
    admit(sided, hold);

    const travel = Reach.travel({
      limb: "rightArm",
      side: "right",
      target: { type: "world", transform: { position: RIGHT_POINT, rotation: IDENTITY } },
    });
    assert.deepEqual(travel, {
      type: "effector",
      limb: "rightArm",
      side: "right",
      target: { type: "world", transform: { position: RIGHT_POINT, rotation: IDENTITY } },
    });
  });
});
