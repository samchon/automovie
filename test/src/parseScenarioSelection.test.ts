import { parseScenarioSelection } from "./parseScenarioSelection";
import { assert, test } from "./support/unit";
import { verifyScenarioSelectionContract } from "./support/verifyScenarioSelectionContract";

void test("preserves narrow selection across parsing, discovery, and sharding", verifyScenarioSelectionContract);

void test("accumulates separately authored option groups without changing the argv", () => {
  const argv = [
    "--exclude", "slow", "--include=target", "--include", " first ", "second",
    "--exclude=old", "--shard=1/3",
  ];
  const original = argv.slice();
  assert.deepEqual(parseScenarioSelection(argv), {
    include: ["target", " first ", "second"],
    exclude: ["slow", "old"],
    shard: { index: 1, count: 3 },
  });
  assert.deepEqual(argv, original);
  assert.deepEqual(parseScenarioSelection([]), { include: [], exclude: [] });
});

void test("rejects empty groups, option-like terms and unexpected argv before selection", () => {
  for (const [argv, reason] of [
    [["--include", "--exclude=other"], /--include requires at least one/],
    [["--exclude", ""], /--exclude requires a nonblank term/],
    [["--include=-wrong"], /--include requires a nonblank term/],
    [["--include=valid", "orphan"], /Unexpected argument "orphan"/],
    [["--include", "valid", "--typo"], /Unexpected argument "--typo"/],
  ] as const)
    assert.throws(() => parseScenarioSelection(argv), reason);
});

void test("does not admit malformed or repeated shard options", () => {
  for (const argv of [
    ["--shard"],
    ["--shard=1.5/4"],
    ["--shard=-1/4"],
    ["--shard=4/4"],
    ["--shard=0/0"],
    ["--shard=0/2", "--shard=1/2"],
  ])
    assert.throws(() => parseScenarioSelection(argv), /--shard/);
});
