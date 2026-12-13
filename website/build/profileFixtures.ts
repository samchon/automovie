import { type IPlaygroundComposition, SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionTarget } from "@automovie/interface";

const { act, person, mutual, object, seat }: typeof SceneBuild = SceneBuild;

/** Exercise public inputs that need a specific entry pose, prop or partner. */
export function profileFixtures(): Map<string, IPlaygroundComposition> {
  const fixtures: Map<string, IPlaygroundComposition> = new Map();
  function solo(action: SceneBuild.Action, ...entry: SceneBuild.Action[]): void {
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [...entry, action])],
      mutuals: [],
    });
  }
  // Expression, ritual and expressive template tests use these standing inputs.
  solo(act("laugh"));
  solo(act("cry"));
  solo(act("painClutch", { site: "head" }));
  solo(act("vocalize", { kind: "shout" }));
  solo(act("signOfCross"));
  solo(act("genuflect"));
  solo(act("mountainPose", { sway: 0 }));
  solo(act("fingerspell", {
    side: "left",
    approach: 0.25,
    letters: [
      { duration: 0.125, digits: [{ type: "pose", digit: "middle", flexion: [4, 2, 1] }] },
      { duration: 0.25, digits: [{ type: "pose", digit: "middle", flexion: [8, 4, 2] }] },
    ],
    recover: 0.375,
  }));
  solo(act("rockPaperScissors", {
    side: "left", sign: "rock", beat: 0.2, hold: 0.3, flexion: 75, pump: 15,
  }));

  // The everyday capture cases enter from standing or an occupied chair.
  solo(act("takeAKnee"));
  solo(act("squatSit"));
  solo(act("shiftStandingWeight", { by: 0.05, hold: 0.6, returnDuration: 0.8 }));
  solo(act("pointAt", {
    side: "right",
    target: {
      type: "world",
      transform: { position: { x: 0.2, y: 1.3, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    approach: 0.75,
    recovery: 0.75,
  }));
  solo(act("crawlDown", { toPalms: 1, settle: 1 }));
  solo(act("turnOver", { to: "supine" }), act("lieDown", { kind: "prone", hold: 0.25 }));
  solo(act("logRoll", { type: "halfTurns", halfTurns: 2, toward: "left" }),
    act("lieDown", { kind: "prone", hold: 0.25 }));
  const sit: SceneBuild.Action = act("seatedTransitionsSit", { seat: seat("chair") });
  for (const action of [
    sit,
    act("crossAnkleOverKnee", { side: "right", hold: 1.5 }),
    act("seatedHeelBounce", { side: "left", count: 4, cadence: 3, amplitude: 0.03 }),
  ])
    fixtures.set(action.name, {
      version: 3, seed: action.name,
      performers: [person("a", "m2", 0, 0.3, 0, action === sit ? [sit] : [sit, action])],
      objects: [object("chair", "createSeat", "office", 0, 0)],
      mutuals: [],
    });

  // Match the two-person capture and the social template tests.
  fixtures.set("kiss", {
    version: 3, seed: "kiss",
    performers: [
      person("a", "m1", 0, 0, 0, [act("kiss", { partner: "b", region: "cheekLeft" })]),
      person("b", "m1", 0, 0.45, 180, [act("stand", { hold: 6 })]),
    ],
    mutuals: [],
  });
  for (const pair of [
    mutual({ name: "hug", cast: { one: "a", other: "b" }, params: {} }),
    mutual({ name: "fistBump", cast: { one: "a", other: "b" }, params: { window: { start: 1, end: 1.5 } } }),
  ])
    fixtures.set("mutual:" + pair.name, {
      version: 3, seed: pair.name,
      performers: [
        person("a", "m1", 0, 0, 0, [act("stand", { hold: 0.5 })]),
        person("b", "m1", 0, pair.name === "hug" ? 0.45 : 0.7, 180, [act("stand", { hold: 0.5 })]),
      ],
      mutuals: [pair],
    });

  // Reuse the public stage-motion tests' fixed point in empty space.
  const at: IAutoMovieMotionTarget = {
    kind: "point", frame: "world", at: { x: 0, y: 0.9, z: 0.5 },
  };
  for (const name of [
    "chainPunch", "rearChainPunch", "backfist", "hammerfist", "palmHeel",
    "horizontalElbow", "risingElbow", "descendingElbow", "spinningElbow",
    "spinningBackfist", "headbutt", "sideKick", "backKick", "hookKick",
    "crescentKick", "meiaLuaDeFrente", "armada", "axeKick", "stomp",
    "legSweep", "spinningHookKick", "jumpingSideKick", "pushKick", "leadKnee", "rearKnee",
  ] as const)
    solo(act(name, { at }));
  solo(act("closeStrike", { at, technique: "horizontalElbow" }));
  solo(act("footStrike", { at, technique: "side" }));
  return fixtures;
}
