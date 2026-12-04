import { TestValidator } from "@nestia/e2e";

import { parseScenarioSelection } from "../parseScenarioSelection";
import { prepareScenarioFilter } from "../prepareScenarioFilter";
import { selectScenarioNames } from "../selectScenarioNames";

/** Verify exact scenario selection across argument parsing, discovery, and sharding. */
export async function verifyScenarioSelectionContract(): Promise<void> {
  TestValidator.equals("default request", parseScenarioSelection([]), {
    include: [],
    exclude: [],
  });
  TestValidator.equals(
    "all groups and equals options accumulate",
    parseScenarioSelection([
      "--include",
      "alpha",
      "beta",
      "--exclude",
      "slow",
      "--include=gamma",
      "--exclude=old",
      "--include",
      "delta",
      "--exclude",
      "stale",
    ]),
    {
      include: ["alpha", "beta", "gamma", "delta"],
      exclude: ["slow", "old", "stale"],
    },
  );
  for (const argv of [
    ["--include"],
    ["--exclude"],
    ["--include", "--exclude", "slow"],
    ["--include", "alpha", "--include"],
    ["--exclude", "slow", "--exclude"],
    ["--include="],
    ["--exclude=   "],
    ["--include", "\t"],
    ["--include", ""],
    ["--exclude", "\n"],
    ["--include=-wrong"],
    ["--inculde", "alpha"],
    ["--include", "alpha", "--typo"],
    ["alpha", "--include", "beta"],
    ["--"],
    ["-x"],
    ["--include=alpha", "beta"],
    ["--include", "alpha", "-x"],
  ]) {
    let discovered: boolean = false;
    let rejected: boolean = false;
    try {
      await prepareScenarioFilter(argv, async (): Promise<void> => {
        discovered = true;
      });
    } catch {
      rejected = true;
    }
    TestValidator.predicate(
      `invalid argv ${JSON.stringify(argv)}`,
      rejected && !discovered,
    );
  }

  const names: string[] = [
    "test_alpha.ts",
    "test_alpha_slow.ts",
    "test_beta.ts",
  ];
  TestValidator.equals(
    "default retains all",
    [...selectScenarioNames(parseScenarioSelection([]), names)],
    names,
  );
  TestValidator.equals(
    "exclude-only request",
    [...selectScenarioNames(parseScenarioSelection(["--exclude=slow"]), names)],
    [names[0], names[2]],
  );
  TestValidator.equals(
    "include and exclude intersect",
    [
      ...selectScenarioNames(
        parseScenarioSelection(["--include", "alpha", "--exclude", "slow"]),
        names,
      ),
    ],
    [names[0]],
  );
  function defaultCandidate(name: string): boolean {
    return name === names[1];
  }
  TestValidator.equals(
    "default candidates precede sharding and accept exclusions of other names",
    [
      ...selectScenarioNames(
        parseScenarioSelection(["--exclude=test_beta.ts", "--shard=0/2"]),
        names,
        defaultCandidate,
      ),
    ],
    [names[1]],
  );
  TestValidator.equals(
    "explicit include can select a name outside the default candidates",
    [
      ...selectScenarioNames(
        parseScenarioSelection(["--include=test_alpha.ts"]),
        names,
        defaultCandidate,
      ),
    ],
    [names[0]],
  );
  for (const argv of [
    ["--include=unknown"],
    ["--exclude=unknown"],
    ["--include", "alpha", "unknown"],
    ["--exclude", "slow", "unknown"],
    ["--include=alpha", "--exclude=alpha"],
  ]) {
    let rejected: boolean = false;
    try {
      selectScenarioNames(parseScenarioSelection(argv), names);
    } catch {
      rejected = true;
    }
    TestValidator.predicate(
      `unmatched or empty selection ${JSON.stringify(argv)}`,
      rejected,
    );
  }
  const admitted: boolean[] = [];
  const filter: Awaited<ReturnType<typeof prepareScenarioFilter>> =
    await prepareScenarioFilter(
      ["--include=alpha", "--exclude=slow"],
      async (probe: (name: string) => boolean): Promise<void> => {
        for (const name of names) admitted.push(probe(name));
      },
    );
  TestValidator.equals(
    "discovery admits no module",
    admitted,
    names.map((): boolean => false),
  );
  TestValidator.equals(
    "frozen execution set",
    [...names, "test_new_alpha.ts"].filter(filter),
    [names[0]],
  );
  let emptyRejected: boolean = false;
  try {
    await prepareScenarioFilter([], async (): Promise<undefined> => undefined);
  } catch {
    emptyRejected = true;
  }
  TestValidator.predicate("empty discovery refuses execution", emptyRejected);
  const failure: Error = new Error("synthetic discovery failure");
  let caught: unknown;
  try {
    await prepareScenarioFilter([], async (): Promise<never> => {
      throw failure;
    });
  } catch (error) {
    caught = error;
  }
  TestValidator.predicate("discovery failure is preserved", caught === failure);

  // 5. Shards partition the sorted selection; malformed shards refuse.
  TestValidator.equals(
    "shard is admitted",
    parseScenarioSelection(["--include=alpha", "--shard=2/8"]),
    { include: ["alpha"], exclude: [], shard: { index: 2, count: 8 } },
  );
  for (const argv of [
    ["--shard=8/8"],
    ["--shard=0/0"],
    ["--shard=-1/4"],
    ["--shard=1.5/4"],
    ["--shard=1"],
    ["--shard"],
    ["--shard=0/2", "--shard=1/2"],
  ]) {
    let shardRejected: boolean = false;
    try {
      parseScenarioSelection(argv);
    } catch {
      shardRejected = true;
    }
    TestValidator.predicate(`malformed shard ${argv.join(" ")}`, shardRejected);
  }
  const pool: string[] = ["e.ts", "c.ts", "a.ts", "d.ts", "b.ts"];
  const slices: string[][] = [0, 1].map((index: number): string[] => [
    ...selectScenarioNames(
      { include: [], exclude: [], shard: { index, count: 2 } },
      pool,
    ),
  ]);
  TestValidator.equals("first slice of two", slices[0], [
    "a.ts",
    "c.ts",
    "e.ts",
  ]);
  TestValidator.equals("second slice of two", slices[1], ["b.ts", "d.ts"]);
  TestValidator.equals(
    "one slice keeps the whole selection",
    [
      ...selectScenarioNames(
        { include: [], exclude: [], shard: { index: 0, count: 1 } },
        pool,
      ),
    ],
    ["a.ts", "b.ts", "c.ts", "d.ts", "e.ts"],
  );
}
