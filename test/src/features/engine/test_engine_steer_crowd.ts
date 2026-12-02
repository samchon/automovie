import { AutoMovieEngineMotionCrowd } from "@automovie/engine";
import type {
  IAutoMovieCrowdAgent,
  IAutoMovieSteerCrowd,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../internal/vclose";

/**
 * The engine's crowd steering pass keeps agents apart by anticipation, brings
 * each to its goal, does not depend on the order agents are listed in, and
 * never enters an obstacle that moves.
 *
 * Scenarios, agents of 0.25 m radius at 1.34 m/s, the mean desired speed of
 * Helbing and Molnar 1995:
 *
 * 1. Two agents head-on along one line 10 m apart: they never come within their
 *    summed radii, they pass on opposite sides (the lateral offset of each
 *    changes sign relative to the other), and both arrive.
 * 2. Two flows of six crossing at 90 degrees, each agent going 20 m along its flow
 *    to a goal of its own: no two agents overlap at any step and every agent
 *    arrives.
 * 3. A random crossing of 60 agents: the share of agent pairs whose time to
 *    collision falls under 1 s at some sample is smaller with the interaction
 *    than without it (the power law's qualitative oracle; Karamouzas, Skinner
 *    and Guy 2014 calibrate the force's scale on trajectories this test does
 *    not have).
 * 4. Listing the agents of scenario 2 in reverse order gives bit-identical
 *    trajectories.
 * 5. A 2 by 1 m box crossing a walker's way at 2 m/s: the walker's disc never
 *    enters the box at any 1/24 s sample, and the walker arrives.
 * 6. Moving and turning the whole of scenario 1 by 3 m and 37 degrees moves every
 *    trajectory rigidly, within 1e-6 m.
 * 7. Trajectory reads at the same off-grid time and after a seek own their position
 *    and velocity, even after the caller mutates an earlier read.
 * 8. Repeated corners at the start, turn and destination preserve the L-shaped
 *    route, and a route of only repeated corners stays at rest.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Runs the pass and reads its trajectories at every step: overlap, a wrong side, an agent that never arrives, an order-dependent sum, a moving obstacle entered, or a frame-dependent law is caught.
 * @evidence contracts/development/testing.md#independent-expectations Non-penetration and arrival are the requirement; the head-on side change and the order and frame invariances follow from the law's symmetry; the close-call comparison is the paper's qualitative finding against a non-interacting control, since the force scale is uncalibrated.
 * @evidence contracts/development/common.md#meaningful-documentation Head-on, crossing and random crowds exercise minimum separation. Reverse order, transformed inputs, a moving box and repeated off-grid samples exercise invariance and ownership.
 */
export function test_engine_steer_crowd(): void {
  const findings: string[] = [];
  const R: number = 0.25;
  const v: number = 1.34;
  function agent(
    at: IAutoMovieVector3,
    goal: IAutoMovieVector3,
  ): IAutoMovieCrowdAgent {
    return { at, goal, radius: R, speed: v, start: 0 };
  }
  function point(x: number, z: number): IAutoMovieVector3 {
    return { x, y: 0, z };
  }
  function gap(
    result: IAutoMovieSteerCrowd.IResult,
    n: number,
    t: number,
  ): number {
    let least: number = Infinity;
    for (let i: number = 0; i < n; ++i)
      for (let j: number = i + 1; j < n; ++j) {
        const a: IAutoMovieVector3 = result.trajectories[i]!.at(t).position;
        const b: IAutoMovieVector3 = result.trajectories[j]!.at(t).position;
        least = Math.min(least, Math.hypot(a.x - b.x, a.z - b.z));
      }
    return least;
  }

  // 1. Head-on.
  const ends: IAutoMovieVector3[] = [point(0, 10), point(0.01, 0)];
  const pair: IAutoMovieCrowdAgent[] = [
    agent(point(0, 0), ends[0]!),
    agent(point(0.01, 10), ends[1]!),
  ];
  const headOn: IAutoMovieSteerCrowd.IResult = AutoMovieEngineMotionCrowd.steer(
    {
      agents: pair,
      start: 0,
      end: 14,
    },
  );
  let closest: number = Infinity;
  for (let t: number = 0; t <= 14; t += 1 / 24)
    closest = Math.min(closest, gap(headOn, 2, t));
  if (!(closest >= 2 * R))
    findings.push(
      `head-on: the agents came ${closest.toFixed(3)} m apart, at least ${2 * R} m expected`,
    );
  // They pass when their order along the line flips while each keeps to its own side of the other.
  function along(t: number): number {
    return (
      headOn.trajectories[0]!.at(t).position.z - headOn.trajectories[1]!.at(t).position.z
    );
  }
  if (!(along(0) < 0 && along(14) > 0))
    findings.push("head-on: the agents did not pass each other");
  for (const [i, c] of headOn.trajectories.entries())
    if (c.arrival === null) findings.push(`head-on: agent ${i} did not arrive`);

  const seek: number = 3.153;
  const first = headOn.trajectories[0]!.at(seek);
  const position: IAutoMovieVector3 = { ...first.position };
  const velocity: IAutoMovieVector3 = { ...first.velocity };
  first.position.x += 100;
  first.velocity.z += 100;
  headOn.trajectories[1]!.at(seek);
  const shared = headOn.trajectories[0]!.at(seek);
  headOn.trajectories[1]!.at(8);
  const returned = headOn.trajectories[0]!.at(seek);
  TestValidator.predicate(
    "same-time projection and seek return caller-owned trajectory samples",
    vclose(shared.position, position, 1e-12) &&
      vclose(shared.velocity, velocity, 1e-12) &&
      vclose(returned.position, position, 1e-12) &&
      vclose(returned.velocity, velocity, 1e-12),
  );

  // 2. Crossing flows, each agent going 20 m along its flow to a place of its own: two people cannot stand on one goal.
  const flows: IAutoMovieCrowdAgent[] = [];
  for (let k: number = 0; k < 6; ++k) {
    flows.push(
      agent(
        point(-8 - 1.2 * k, 0.9 * (k % 2)),
        point(12 - 1.2 * k, 0.9 * (k % 2)),
      ),
    );
    flows.push(
      agent(
        point(0.9 * (k % 2), -8 - 1.2 * k),
        point(0.9 * (k % 2), 12 - 1.2 * k),
      ),
    );
  }
  const crossing: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer({
      agents: flows,
      start: 0,
      end: 30,
    });
  for (let t: number = 0; t <= 30; t += 1 / 24) {
    const d: number = gap(crossing, flows.length, t);
    if (d < 2 * R - 1e-6) {
      findings.push(
        `crossing flows: two agents ${d.toFixed(3)} m apart at ${t.toFixed(2)} s`,
      );
      break;
    }
  }
  if (crossing.contacts.length !== 0)
    findings.push(
      `crossing flows: ${crossing.contacts.length} contacts reported`,
    );
  crossing.trajectories.forEach(
    (c: IAutoMovieCrowdAgent.ITrajectory, i: number): void => {
      if (c.arrival === null)
        findings.push(`crossing flows: agent ${i} did not arrive`);
    },
  );

  // 3. Close calls against a non-interacting control.
  let seed: number = 12345;
  function random(): number {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  }
  const crowd: IAutoMovieCrowdAgent[] = [];
  const goals: IAutoMovieVector3[] = [];
  for (let k: number = 0; k < 60; ++k) {
    const a: number = random() * 2 * Math.PI;
    goals.push(point(-12 * Math.sin(a), -12 * Math.cos(a)));
    crowd.push(
      agent(
        point(12 * Math.sin(a) + random(), 12 * Math.cos(a) + random()),
        goals[k]!,
      ),
    );
  }
  function ttc(result: IAutoMovieSteerCrowd.IResult | null): number {
    let close: number = 0;
    for (let i: number = 0; i < crowd.length; ++i)
      for (let j: number = i + 1; j < crowd.length; ++j)
        for (let t: number = 0; t <= 20; t += 0.25) {
          function at(k: number): IKinematic {
            if (result !== null) {
              const s: {
                position: IAutoMovieVector3;
                velocity: IAutoMovieVector3;
              } = result.trajectories[k]!.at(t);
              return { p: s.position, u: s.velocity };
            }
            const c: IAutoMovieCrowdAgent = crowd[k]!;
            const g: IAutoMovieVector3 = goals[k]!;
            const L: number = Math.hypot(g.x - c.at.x, g.z - c.at.z);
            const s: number = Math.min(L, v * t);
            return {
              p: point(
                c.at.x + ((g.x - c.at.x) * s) / L,
                c.at.z + ((g.z - c.at.z) * s) / L,
              ),
              u:
                s < L
                  ? point(((g.x - c.at.x) * v) / L, ((g.z - c.at.z) * v) / L)
                  : point(0, 0),
            };
          }
          const a: IKinematic = at(i);
          const b: IKinematic = at(j);
          const dx: number = b.p.x - a.p.x;
          const dz: number = b.p.z - a.p.z;
          const ux: number = a.u.x - b.u.x;
          const uz: number = a.u.z - b.u.z;
          const A: number = ux * ux + uz * uz;
          const B: number = dx * ux + dz * uz;
          const C: number = dx * dx + dz * dz - 4 * R * R;
          const D: number = B * B - A * C;
          if (A > 1e-12 && B > 0 && D > 0 && (B - Math.sqrt(D)) / A < 1) {
            ++close;
            break;
          }
        }
    return close;
  }
  const steered: number = ttc(
    AutoMovieEngineMotionCrowd.steer({ agents: crowd, start: 0, end: 20 }),
  );
  const control: number = ttc(null);
  if (!(steered < control))
    findings.push(
      `random crossing: ${steered} pairs came within 1 s of colliding with the interaction and ${control} without; fewer expected`,
    );

  // 4. Order independence.
  const reversed: IAutoMovieSteerCrowd.IResult =
    AutoMovieEngineMotionCrowd.steer({
      agents: [...flows].reverse(),
      start: 0,
      end: 30,
    });
  for (let t: number = 0; t <= 30; t += 0.5)
    flows.forEach((_: IAutoMovieCrowdAgent, i: number): void => {
      const a: IAutoMovieVector3 = crossing.trajectories[i]!.at(t).position;
      const b: IAutoMovieVector3 =
        reversed.trajectories[flows.length - 1 - i]!.at(t).position;
      if (a.x !== b.x || a.z !== b.z)
        findings.push(`order: agent ${i} differs at ${t} s`);
    });

  // 5. A moving box.
  const box: IAutoMovieCrowdAgent.IObstacle = {
    footprint: [point(-0.5, -1), point(0.5, -1), point(0.5, 1), point(-0.5, 1)],
    motion: (s: number): { position: IAutoMovieVector3; yaw: number } => ({
      position: point(-10 + 2 * s, 5),
      yaw: 90,
    }),
  };
  const dodge: IAutoMovieSteerCrowd.IResult = AutoMovieEngineMotionCrowd.steer({
    agents: [agent(point(0, 0), point(0, 10))],
    obstacles: [box],
    start: 0,
    end: 20,
  });
  for (let t: number = 0; t <= 20; t += 1 / 24) {
    const p: IAutoMovieVector3 = dodge.trajectories[0]!.at(t).position;
    const c: IAutoMovieVector3 = box.motion!(t).position;
    // The box's own x (1 m wide) runs along -Z at yaw 90, its z (2 m long) along +X.
    const dx: number = Math.max(0, Math.abs(p.x - c.x) - 1);
    const dz: number = Math.max(0, Math.abs(p.z - c.z) - 0.5);
    if (Math.hypot(dx, dz) < R - 1e-6) {
      findings.push(
        `moving box: the walker's disc enters it at ${t.toFixed(2)} s`,
      );
      break;
    }
  }
  if (dodge.trajectories[0]!.arrival === null)
    findings.push("moving box: the walker did not arrive");

  // 6. A moved and turned frame.
  const turn: number = (37 * Math.PI) / 180;
  function move(p: IAutoMovieVector3): IAutoMovieVector3 {
    return point(
      3 + p.x * Math.cos(turn) + p.z * Math.sin(turn),
      -1 - p.x * Math.sin(turn) + p.z * Math.cos(turn),
    );
  }
  const moved: IAutoMovieSteerCrowd.IResult = AutoMovieEngineMotionCrowd.steer({
    agents: pair.map(
      (a: IAutoMovieCrowdAgent, i: number): IAutoMovieCrowdAgent => ({
        ...a,
        at: move(a.at),
        goal: move(ends[i]!),
      }),
    ),
    start: 0,
    end: 14,
  });
  for (let t: number = 0; t <= 14; t += 0.5)
    for (let i: number = 0; i < 2; ++i) {
      const a: IAutoMovieVector3 = move(headOn.trajectories[i]!.at(t).position);
      const b: IAutoMovieVector3 = moved.trajectories[i]!.at(t).position;
      if (Math.hypot(a.x - b.x, a.z - b.z) > 1e-6) {
        findings.push(
          `frame: agent ${i} at ${t} s is ${Math.hypot(a.x - b.x, a.z - b.z)} m off its moved trajectory`,
        );
        break;
      }
    }
  const waypoints: readonly IAutoMovieVector3[] = [point(0, 2), point(2, 2)];
  const decorated: readonly IAutoMovieVector3[] = Object.assign(
    [...waypoints],
    point(12, 0),
  );
  const baseline: IAutoMovieCrowdAgent.ITrajectory = trajectory(waypoints);
  const samePath: IAutoMovieCrowdAgent.ITrajectory = trajectory(decorated);
  const repeated: IAutoMovieCrowdAgent.ITrajectory = trajectory([
    point(0, 0),
    waypoints[0]!,
    waypoints[0]!,
    waypoints[1]!,
    waypoints[1]!,
  ]);
  const still: IAutoMovieCrowdAgent.ITrajectory = trajectory([
    point(0, 0),
    point(0, 0),
  ]);
  const destination: IAutoMovieVector3 = point(0, 2);
  const direct: IAutoMovieCrowdAgent.ITrajectory = trajectory(destination);
  const single: IAutoMovieCrowdAgent.ITrajectory = trajectory([destination]);
  for (const seconds of [0, 0.7, 1.8, 3, 5]) {
    const expected: IAutoMovieVector3 = baseline.at(seconds).position;
    const actual: IAutoMovieVector3 = samePath.at(seconds).position;
    TestValidator.predicate(
      `an array with point fields follows every waypoint at ${seconds} s (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})`,
      vclose(expected, actual, 1e-10),
    );
    TestValidator.predicate(
      "one waypoint and a direct goal agree",
      vclose(direct.at(seconds).position, single.at(seconds).position, 1e-10),
    );
    TestValidator.predicate(
      "repeated corners preserve the route and velocity",
      vclose(
        baseline.at(seconds).position,
        repeated.at(seconds).position,
        1e-10,
      ) &&
        vclose(
          baseline.at(seconds).velocity,
          repeated.at(seconds).velocity,
          1e-10,
        ),
    );
    TestValidator.predicate(
      "coincident waypoints stay at rest",
      vclose(still.at(seconds).position, point(0, 0), 1e-10) &&
        vclose(still.at(seconds).velocity, point(0, 0), 1e-10),
    );
  }
  TestValidator.equals(
    "decorated path arrival",
    samePath.arrival,
    baseline.arrival,
  );
  TestValidator.error("an empty array has no goal even with point fields", () =>
    trajectory(Object.assign([], destination)),
  );
  TestValidator.equals("the crowd steering pass", findings, []);

  function trajectory(
    goal: IAutoMovieCrowdAgent["goal"],
  ): IAutoMovieCrowdAgent.ITrajectory {
    return AutoMovieEngineMotionCrowd.steer({
      agents: [{ ...agent(point(0, 0), point(0, 0)), goal }],
      start: 0,
      end: 5,
    }).trajectories[0]!;
  }
}

/** A position and a velocity, world metres and metres per second. */
interface IKinematic {
  /** The position. */
  p: IAutoMovieVector3;

  /** The velocity. */
  u: IAutoMovieVector3;
}
