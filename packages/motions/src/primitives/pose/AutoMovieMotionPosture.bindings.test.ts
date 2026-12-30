import type {
  IAutoMovieEnvironmentCoupling,
  IAutoMovieRigCouplingTable,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { readStillRigs } from "../../internal/test/matrix/readStillRigs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertCoordinateGap } from "../../internal/test/staging/assertCoordinateGap";
import { assertMissed } from "../../internal/test/staging/assertMissed";
import { assertNear } from "../../internal/test/staging/assertNear";
import { drawActs } from "../../internal/test/staging/drawActs";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { secondsOf } from "../../internal/test/staging/secondsOf";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPosture } from "./AutoMovieMotionPosture";

useStageCompiler();

const bodies: readonly IAutoMovieStagingBody[] = [
  placeReacher({ id: "driver", length: 0.4, at: ORIGIN }),
  placeReacher({ id: "other", length: 0.4, at: { x: 2, y: 0, z: 0 } }),
];
let rigs: ReturnType<typeof readStillRigs>;
beforeAll(() => {
  rigs = readStillRigs(bodies.map((body) => ({ body })));
});
const drive: IAutoMovieStagingGroup = AutoMovieMotionPosture.play({
  id: "drives", from: STAGE_START, body: "driver", pace: { type: "keyed" },
  keys: [{ when: 0.5, values: [{ of: "lift", value: 60 }] }],
});

/** Bind the place to the two posts without planning or playing a motion. */
function bind(props: Pick<AutoMovieMotionPosture.IFollow, "couplings" | "members" | "lasts">) {
  const act = AutoMovieMotionPosture.follow({ id: "tracks", from: STAGE_START, ...props });
  const read = AutoMovieKinematicsStagingReading.read({
    rigs,
    staging: {
      type: "staging", id: "posts", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null, report: [], bodies,
      end: { type: "instant", id: "close" },
      statements: [
        { type: "instant", id: STAGE_START.id, at: { type: "second", second: 0 } },
        { type: "instant", id: "close", at: { type: "second", second: 2 } },
        drive, act,
      ],
    },
  });
  assert.ok(read.value !== null);
  const statements = read.value.statements;
  const keyed = statements.find(({ statement }) => statement.type === "keys");
  assert.ok(keyed?.statement.type === "keys");
  assert.equal(keyed.statement.body, "driver");
  assert.equal(keyed.statement.keys[0]!.values[0]!.value, 60);
  return {
    act,
    errors: read.success ? [] : read.errors,
    resolved: statements.filter(({ statement }) => statement.type === "coupling"),
  };
}

test.each(["complete", "table", "coordinate", "times", "all"])("independent joints still follow with %s bindings to resolve", (kind: string): void => {
  const leader: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["west", "drive"], joint: "lift" };
  const follower: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["east", "drive"], joint: "lift" };
  const rows: readonly IAutoMovieRigCouplingTable.IRow[] = [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }];
  const ties: IAutoMovieEnvironmentCoupling[] = [];
  const missing: string[] = [];
  if (kind === "table" || kind === "all") {
    ties.push({ type: "table", leader, follower: { thing: ["north", "drive"], joint: "lift" }, rows });
    missing.push("north");
  }
  ties.push({ type: "table", leader, follower, rows });
  if (kind === "coordinate" || kind === "all") {
    ties.push({ type: "sum", terms: [{ coordinate: { thing: ["south", "drive"], joint: "lift" }, factor: 1 }], range: { least: 0, most: 0 } });
    missing.push("south");
  }
  if (kind === "times" || kind === "all") {
    ties.push({
      type: "sum",
      terms: [{ coordinate: leader, times: { thing: ["upper", "drive"], joint: "lift" }, factor: 1 }],
      range: { least: 0, most: 0 },
    });
    missing.push("upper");
  }
  const { act, errors, resolved } = bind({
    lasts: 1, couplings: ties,
    members: [
      { joint: follower, as: { type: "coordinate", coordinate: { body: "other", of: "lift" } } },
      { joint: leader, as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } },
    ],
  });
  assertNear(secondsOf(act)("end"), 1, "end of the binding");
  assert.deepEqual(resolved.map(({ address }) => address.path), [
    ["tracks", "way", missing.includes("north") ? "follows1" : "follows0"],
  ]);
  const { statement } = resolved[0]!;
  assert.ok(statement.type === "coupling" && statement.tie.type === "table");
  assert.deepEqual(statement.tie.leader, { type: "coordinate", coordinate: { body: "driver", of: "lift" } });
  assert.deepEqual(statement.tie.follower, { type: "coordinate", coordinate: { body: "other", of: "lift" } });
  assert.deepEqual(errors.map(({ kind, reason }) => [kind, reason]), missing.map((place) => [
    "reference", `The coupling joint "${place}/drive.lift" is missing from members.`,
  ]));
  assert.deepEqual(errors.map(({ segments }) => segments.slice(-1)[0]), missing.map((place) =>
    place === "north" ? "follower" : place === "south" ? "coordinate" : "times"));
});

test("a matching body and joint name do not bind a missing member of an open follow", (): void => {
  const leader = { thing: ["driver"], joint: "lift" };
  const { errors, resolved } = bind({
    lasts: null,
    members: [{ joint: leader, as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } }],
    couplings: [{
      type: "table", leader, follower: { thing: ["other"], joint: "lift" },
      rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }],
    }],
  });
  assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [
    ["reference", ["statements", 3, "statements", 1, "bindings", "couplings", 0, "follower"]],
  ]);
  assert.match(errors[0]!.reason, /other\.lift" is missing from members/);
  assert.deepEqual(resolved, []);
});

function coupled(id: string, rows: readonly IAutoMovieRigCouplingTable.IRow[], offset = 0): IAutoMovieStagingGroup {
  const leader: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["west"], joint: "lift" };
  const follower: IAutoMovieEnvironmentCoupling.IJoint = { thing: ["east"], joint: "lift" };
  const members: AutoMovieMotionPosture.IFollow["members"] = [
    { joint: leader, as: { type: "coordinate", coordinate: { body: "driver", of: "lift" } } },
    { joint: follower, as: { type: "coordinate", coordinate: { body: "other", of: "lift" } } },
  ];
  return AutoMovieMotionPosture.follow({
    id, from: offset === 0 ? STAGE_START : { ...STAGE_START, offset }, lasts: null, members,
    couplings: [{ type: "table", leader, follower, rows }],
  });
}

test("follow drives a coupled follower through playback", (): void => {
  const moved = AutoMovieMotionPosture.play({
    id: "moves", from: STAGE_START, body: "driver", pace: { type: "keyed" },
    keys: [
      { when: 0.5, values: [{ of: "lift", value: 70 }] },
      { when: 0.8, values: [{ of: "lift", value: 20 }] },
    ],
  });
  const played = playActs({
    seconds: 1.6, bodies,
    statements: [
      moved,
      coupled("links", [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }]),
    ],
  });
  for (const second of [0.25, 0.5, 0.9, 1.3])
    assertNear(played.value("other", "lift", second), played.value("driver", "lift", second), `follower matches leader at ${second} s`, 0.5);
  assertNear(played.value("other", "lift", 0.5), 70, "follower reaches 70 degrees", 0.5);
  assertNear(played.value("other", "lift", 1.3), 20, "follower returns to 20 degrees", 0.5);
});

test("follow reports the out-of-range coupling", (): void => {
  const impossible = drawActs({
    seconds: 1, bodies,
    statements: [
      drive,
      coupled("over", [{ leader: 40, follower: 40 }, { leader: 60, follower: 140 }]),
    ],
  });
  assertMissed(impossible, "deg", "over/way/follows0");
  // The rows add five degrees to the follower for each degree of the leader, from 40 to 40.
  assertCoordinateGap(impossible.played, "over/way/follows0", { body: "other", of: "lift" },
    (second) => 40 + 5 * (impossible.played.value("driver", "lift", second, undefined, "left") - 40));
  assert.ok([...impossible.errors, ...impossible.warnings].some(({ reason }) => reason.includes("over/way/follows0")));
  assertNear(impossible.played.value("other", "lift", 0.5), 100, "follower clamps at its upper range limit", 0.5);
});

test("a binding begins while both lifts move and carries the follower through the next bend", () => {
  const plays = (body: string) => AutoMovieMotionPosture.play({
    id: body + " starts", from: STAGE_START, body, pace: { type: "eased" },
    keys: [
      { when: 0, values: [{ of: "lift", value: 40 }] },
      { when: 1, values: [{ of: "lift", value: 60 }] },
      ...(body === "driver" ? [{ when: 1, values: [{ of: "lift", value: 30 }] } as const] : []),
    ],
  });
  const played = playActs({
    seconds: 2, bodies,
    statements: [plays("driver"), plays("other"), coupled("binding", [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }], 0.5)],
  });
  assertNear(played.second("binding/begin"), 0.5, "binding", 1e-9);
  for (const side of ["left", "right"] as const) {
    const states = played.reader.read({ second: 0.5, side, rates: true }).bodies;
    const [a, b] = states;
    assert.ok(a?.type === "present" && a.rates && b?.type === "present" && b.rates);
    assert.ok(a.rates[1]! > 10);
    assertNear(b.rates[1]!, a.rates[1]!, "rate at engagement", 0.5);
    for (const id of ["driver", "other"]) assertNear(played.value(id, "lift", 0.5, undefined, side), 50, "engagement", 0.5);
  }
  for (const [second, value] of [[1, 60], [1.5, 45], [2, 30]] as const)
    assertNear(played.value("other", "lift", second), value, "carried by the binding", 0.5);
});
