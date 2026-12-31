import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryDomainLedger } from "../contracts";

import { recoveryPrismOracle } from "../test/recovery/recoveryPrismOracle";
import { describeRecoveryDomains } from "./describeRecoveryDomains";
import { reconstructRecovery } from "./reconstructRecovery";

describe("describeRecoveryDomains", (): void => {
  type Member = IAutoMovieRecoveryDomainLedger["members"][number];
  const triangles = (rows: readonly { triangleCount: number }[]): number =>
    rows.reduce((sum: number, row): number => sum + row.triangleCount, 0);

  test("attributes every lofted range to its declared closed group", (): void => {
    const input: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
    const result = reconstructRecovery(input);
    const ledger: IAutoMovieRecoveryDomainLedger = describeRecoveryDomains(input, result);
    assert.deepEqual(ledger.members.map((member: Member): string => member.id), ["closed-group:0:0"]);
    const [group] = ledger.members;
    assert.ok(group !== undefined);
    assert.deepEqual(group.address, { interval: 0, group: 0 });
    assert.deepEqual(group.curves, ["square.0", "square.2"]);
    assert.deepEqual([group.attempted, group.admitted, group.delegatedTo], [true, true, null]);
    assert.equal(triangles(group.emitted), triangles(result.primitiveRanges));
    assert.deepEqual(ledger.unattributed, []);
  });

  test("records a declared unsupported group as refused with its reason", (): void => {
    const input: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(true);
    const ledger: IAutoMovieRecoveryDomainLedger = describeRecoveryDomains(input, reconstructRecovery(input));
    const omitted: Member | undefined = ledger.members.find((member: Member): boolean => member.id === "closed-group:0:1");
    assert.ok(omitted !== undefined);
    assert.deepEqual(omitted.curves, ["omitted.0", "omitted.2"]);
    assert.deepEqual([omitted.attempted, omitted.admitted, omitted.emitted], [false, false, []]);
    assert.deepEqual(omitted.diagnostics, ["General domain intentionally unsupported"]);
  });

  test("leaves unclaimed saved loops and undeclared ranges explicit", (): void => {
    const input: recoveryPrismOracle.Input = recoveryPrismOracle.makeInput(false);
    const result = reconstructRecovery(input);
    const intervals = (input.loft.intervals ?? []).map((interval) => ({ ...interval, groups: [] }));
    const ledger: IAutoMovieRecoveryDomainLedger = describeRecoveryDomains({ ...input, loft: { ...input.loft, intervals } }, result);
    assert.deepEqual(
      ledger.members.map((member: Member): string => member.id),
      ["unassigned-boundary:0:0:0", "unassigned-boundary:0:1:0"],
    );
    assert.ok(ledger.members.every((member: Member): boolean => member.admitted === false));
    assert.equal(triangles(ledger.unattributed), triangles(result.primitiveRanges));
  });
});
