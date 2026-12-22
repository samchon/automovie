import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieComposition,
  IAutoMovieIntent,
  IAutoMovieMotionCondition,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieSuppliedModel,
} from "@automovie/interface";
import {
  AutoMovieMotionComposition,
  AutoMovieMotionCondition,
  AutoMovieMotionFixture,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGait,
} from "@automovie/motions";
import { PlaygroundBodies } from "@automovie/gallery/compute";

import { createProfileCompiler } from "../profileCompiler";
import {
  admitted,
  compileMovement,
  modelRef,
  origin,
  profileEntityLocation,
  rest,
  suppliedRig,
  type IProfileEntityPlan,
  type ProfileEntityFactory,
} from "./plan";

function ballModel(id: string) {
  return AutoMovieArchetypeSphericalBall.create(
    { location: profileEntityLocation, kind: "football", id, grip: "power" },
    1,
  );
}

function judgePlan(
  condition: IAutoMovieMotionCondition,
  entries: readonly { movement: IAutoMovieMotionMovement; root: ReturnType<typeof ballModel> | IAutoMovieSuppliedModel }[],
): IProfileEntityPlan {
  const moved: IAutoMovieMotionMoved[] = entries.map(({ movement, root }) =>
    compileMovement(movement, [root]),
  );
  const compiler: AutoMovieCompiler = createProfileCompiler();
  try {
    const verdict = admitted(compiler.motion.audit.judge(moved, condition));
    const body = moved[0]!.bodies[0]!;
    const duration = body.end > 0 ? body.end : 2;
    return {
      duration,
      read: (t: number) => ({
        root: body.pose(t).root,
        holds: verdict.holds.length,
        breaches: verdict.breaches.length,
      }),
    };
  } finally {
    compiler.close();
  }
}

/** Exercise a composition builder alongside a compiled walk on the public SDK. */
function compositionPlan(build: (intent: IAutoMovieIntent) => IAutoMovieComposition): ProfileEntityFactory {
  return () => {
    const walkIntent: IAutoMovieIntent = { subject: "a", capability: "walk" };
    const node: IAutoMovieComposition = build(walkIntent);
    const track = AutoMovieMotionHumanChain.subject("a").play({
      id: "walk",
      location: profileEntityLocation,
      ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 2 } }),
    });
    const compiler: AutoMovieCompiler = createProfileCompiler();
    try {
      const performance = admitted(
        compiler.motion.author.prepare(
          {
            type: "performance",
            id: `profile-composition-${node.type}`,
            location: profileEntityLocation,
            performers: [
              {
                id: "a",
                location: profileEntityLocation,
                seed: node.type,
                source: {
                  type: "spawn",
                  subject: PlaygroundBodies.source("m1", "a"),
                  frame: origin,
                },
                profile: { proficiency: { type: "level", level: "trained" } },
                actions: track.actions,
              },
            ],
          },
          { keypoints: ["a"] },
        ),
      );
      return {
        duration: performance.interval.end,
        read: (t: number) => ({
          root: admitted(performance.read({ filmSecond: t })).performers[0]!.root,
          kind: node.type === "sequence" || node.type === "parallel" ? node.parts.length : 1,
        }),
      };
    } finally {
      compiler.close();
    }
  };
}

/** Condition judgments and composition builders exercised through the compiler SDK. */
export const compositionFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionComposition.at": compositionPlan((intent) =>
    AutoMovieMotionComposition.at("start", intent, 0.25),
  ),
  "AutoMovieMotionComposition.intent": compositionPlan((intent) =>
    AutoMovieMotionComposition.intent(intent),
  ),
  "AutoMovieMotionComposition.of": compositionPlan((intent) =>
    AutoMovieMotionComposition.of(intent),
  ),
  "AutoMovieMotionComposition.parallel": compositionPlan((intent) =>
    AutoMovieMotionComposition.parallel(intent, AutoMovieMotionComposition.intent(intent)),
  ),
  "AutoMovieMotionComposition.sequence": compositionPlan((intent) =>
    AutoMovieMotionComposition.sequence(intent, AutoMovieMotionComposition.intent(intent)),
  ),

  "AutoMovieMotionCondition.clear": () => {
    const a = ballModel("a");
    const b = ballModel("b");
    const placedA = compileMovement(
      {
        type: "entity",
        model: modelRef("a", "model"),
        course: { type: "placement", placement: origin },
      },
      [a],
    );
    const placedB = compileMovement(
      {
        type: "entity",
        model: modelRef("b", "model"),
        course: {
          type: "placement",
          placement: { ...origin, position: { x: 1, y: 0, z: 0 } },
        },
      },
      [b],
    );
    const compiler: AutoMovieCompiler = createProfileCompiler();
    let verdict;
    try {
      verdict = admitted(
        compiler.motion.audit.judge(
          [placedA, placedB],
          AutoMovieMotionCondition.clear({
            movers: [{ subject: "a", margin: 0.1 }, { subject: "b", margin: 0.1 }],
            from: 0,
            to: 2,
          }),
        ),
      );
    } finally {
      compiler.close();
    }
    const traveller = compileMovement(
      {
        type: "entity",
        model: modelRef("a", "model"),
        course: { type: "translation", frame: origin, velocity: { x: 0, y: 0, z: 0.5 } },
        start: 0,
        end: 2,
      },
      [a],
    ).bodies[0]!;
    return {
      duration: 2,
      read: (t: number) => ({
        root: traveller.pose(t).root,
        holds: verdict.holds.length,
        breaches: verdict.breaches.length,
      }),
    };
  },
  "AutoMovieMotionCondition.facing": () => {
    const a = ballModel("a");
    const moved = compileMovement(
      {
        type: "entity",
        model: modelRef("a", "model"),
        course: { type: "placement", placement: origin },
      },
      [a],
    );
    const compiler: AutoMovieCompiler = createProfileCompiler();
    let verdict;
    try {
      verdict = admitted(
        compiler.motion.audit.judge(
          [moved],
          AutoMovieMotionCondition.facing({
            body: { type: "root", entity: "a" },
            toward: { type: "world", transform: { position: { x: 0, y: 0, z: 5 }, rotation: origin.rotation } },
            aim: 0,
            half: 10,
            from: 0,
            to: 2,
          }),
        ),
      );
    } finally {
      compiler.close();
    }
    const traveller = compileMovement(
      {
        type: "entity",
        model: modelRef("a", "model"),
        course: { type: "translation", frame: origin, velocity: { x: 0, y: 0, z: 0.5 } },
        start: 0,
        end: 2,
      },
      [a],
    ).bodies[0]!;
    return {
      duration: 2,
      read: (t: number) => ({
        root: traveller.pose(t).root,
        holds: verdict.holds.length,
        breaches: verdict.breaches.length,
      }),
    };
  },
  "AutoMovieMotionCondition.docked": () => {
    const lift = suppliedRig(
      "lift",
      {
        bone: "car",
        parent: "base",
        rest: rest(),
        joint: { type: "prismatic", axis: { x: 0, y: 1, z: 0 }, limit: { type: "range", min: 0, max: 10 } },
      },
      {
        bone: "carDoor",
        parent: "base",
        rest: rest(),
        joint: { type: "prismatic", axis: { x: 1, y: 0, z: 0 }, limit: { type: "range", min: 0, max: 0.5 } },
      },
      {
        bone: "firstDoor",
        parent: "base",
        rest: rest(),
        joint: { type: "prismatic", axis: { x: 1, y: 0, z: 0 }, limit: { type: "range", min: 0, max: 0.5 } },
      },
    );
    const stops = {
      link: "car",
      values: [0, 3.2, 6.4],
      followers: [
        { link: "carDoor", engaged: 0.45, rest: 0 },
        { link: "firstDoor", stop: 1, engaged: 0.4, rest: 0 },
      ],
    };
    const placedLift = compileMovement(
      {
        type: "entity",
        model: modelRef("lift", "supplied-model"),
        course: { type: "placement", placement: origin },
      },
      [lift],
    );
    const compiler: AutoMovieCompiler = createProfileCompiler();
    let verdict;
    try {
      verdict = admitted(
        compiler.motion.audit.judge(
          [placedLift],
          AutoMovieMotionCondition.docked(
            { model: modelRef("lift", "supplied-model"), stops },
            1,
            { from: 2, to: 4 },
          ),
        ),
      );
    } finally {
      compiler.close();
    }
    const riding = compileMovement(
      AutoMovieMotionFixture.elevator({
        model: modelRef("lift", "supplied-model"),
        placement: origin,
        stops,
        landing: 0,
        rated: { speed: 1.6, acceleration: 1, jerk: 1.2 },
        doorDuration: 2,
        trips: [{ start: 0, to: 1 }],
      }),
      [lift],
    ).bodies[0]!;
    return {
      duration: riding.end,
      read: (t: number) => ({
        travels: riding.pose(t).travels,
        holds: verdict.holds.length,
        breaches: verdict.breaches.length,
      }),
    };
  },
  "AutoMovieMotionCondition.withConveyor": () => {
    const walker = ballModel("walker");
    const belt = suppliedRig("walkway", {
      bone: "belt",
      parent: "base",
      rest: rest(),
      joint: { type: "prismatic", axis: { x: 0, y: 0, z: 1 }, limit: { type: "range", min: -Infinity, max: Infinity } },
    });
    const walkway: AutoMovieMotionFixture.IConveyor<string> = {
      model: modelRef("walkway", "supplied-model"),
      placement: origin,
      band: "belt",
      incline: 0,
      pitch: 0.4,
      speed: 0.5,
      direction: 1,
      epoch: 0,
      ratings: [{ incline: 0, speed: 0.75 }],
      path: [origin.position, { x: 0, y: 0, z: 5 }, { x: 0, y: -0.4, z: 5 }, { x: 0, y: -0.4, z: 0 }],
    };
    return judgePlan(
      AutoMovieMotionCondition.withConveyor(walkway, {
        body: { type: "root", entity: "walker" },
        from: 0,
        to: 2,
      }),
      [
        {
          root: walker,
          movement: {
            type: "entity",
            model: modelRef("walker", "model"),
            course: { type: "translation", frame: { ...origin, position: { x: 0, y: 0, z: 0.5 } }, velocity: { x: 0, y: 0, z: 0.5 } },
            start: 0,
            end: 2,
          },
        },
        { root: belt, movement: AutoMovieMotionFixture.conveyor(walkway) },
      ],
    );
  },
};
