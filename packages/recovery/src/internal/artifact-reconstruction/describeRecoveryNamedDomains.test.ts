import type {
  IAutoMovieRecoveryDomainAddress,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieRecoveryTensorFamily,
  IAutoMovieRecoveryTensorReport,
} from "@automovie/interface";

import { recoveryPrismOracle as prism } from "../../../../../tooling/test-runner/src/support/recovery/recoveryPrismOracle";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeRecoveryNamedDomains } from "./describeRecoveryNamedDomains";
import { reconstructRecovery } from "./reconstructRecovery";

describe("describeRecoveryNamedDomains", (): void => {
  const bundle: prism.Input = prism.makeInput(false);
  const result: IAutoMovieRecoveryReconstruction = reconstructRecovery(bundle);

  /** A declared family bounded by both saved squares; its geometry is not read here. */
  function family(id: string): IAutoMovieRecoveryTensorFamily {
    return {
      id,
      geometry: { type: "bicubic-atlas", topologyDomain: "surface", controls: [], patches: [], tolerance: 1e-6, maxCells: 1, maxVertices: 1 },
      replacedGroups: [],
      boundaries: ["square.0", "square.2"].map((curveName: string) => ({ curveName, controlIds: [[0, 1, 2, 3]], phaseIntervals: [3] })),
    };
  }
  function report(id: string, delegatedGroups: IAutoMovieRecoveryDomainAddress[]): IAutoMovieRecoveryTensorReport {
    return {
      id,
      delegatedGroups,
      endCurves: [],
      complete: true,
      approximationQualified: true,
      counts: { retainedCoarseCells: 0, omittedZeroAreaTriangles: 0, unresolvedVertexNormals: 0, maxErrorBoundMm: 0 },
      primitiveRanges: [
        { patch: "p", firstTriangle: 0, triangleCount: 2, u0: 0, u1: 1, v0: 0, v1: 1, approximationBoundMm: 0 },
        // An empty range carries no emitted geometry.
        { patch: "q", firstTriangle: 2, triangleCount: 0, u0: 0, u1: 1, v0: 0, v1: 1, approximationBoundMm: 0 },
      ],
      diagnostics: ["realized"],
    };
  }

  test("binds a uniquely named family to its report and owns its delegated group", (): void => {
    const named = describeRecoveryNamedDomains(
      { ...bundle, tensorFamilies: [family("cap")] },
      { ...result, tensorReports: [report("cap", [{ interval: 0, group: 0 }])] },
    );
    assert.equal(named.members.length, 1);
    const [member] = named.members;
    assert.deepEqual(
      [member.id, member.kind, member.attempted, member.admitted, member.curves],
      ["tensor-family:0:cap", "tensor-family", true, true, ["square.0", "square.2"]],
    );
    assert.deepEqual(member.emitted, [{ part: "cap", firstTriangle: 0, triangleCount: 2, patch: "p" }]);
    assert.deepEqual(member.diagnostics, ["realized"]);
    assert.deepEqual([...named.owners], [["0:0", "tensor-family:0:cap"]]);
    assert.deepEqual(named.diagnostics, []);
  });

  test("leaves a declaration without a unique report unknown and the report retained", (): void => {
    const unreported = describeRecoveryNamedDomains({ ...bundle, tensorFamilies: [family("cap")] }, result);
    const [member] = unreported.members;
    assert.deepEqual([member.attempted, member.admitted, member.emitted], [null, null, []]);
    assert.match(member.diagnostics[0], /No unique declared name and actual report identity/u);
    const twice = describeRecoveryNamedDomains(
      { ...bundle, tensorFamilies: [family("cap"), family("cap")] },
      { ...result, tensorReports: [report("cap", [])] },
    );
    assert.ok(twice.members.every((entry): boolean => entry.admitted === null));
    assert.deepEqual(twice.diagnostics, [
      "tensor-family report 0 (cap) has no unique declared owner; the original report and geometry remain retained",
    ]);
  });

  test("withdraws ownership of a closed group two reports claim", (): void => {
    const claimed = describeRecoveryNamedDomains(
      { ...bundle, tensorFamilies: [family("a"), family("b")] },
      { ...result, tensorReports: [report("a", [{ interval: 0, group: 0 }]), report("b", [{ interval: 0, group: 0 }])] },
    );
    assert.equal(claimed.owners.size, 0);
    assert.deepEqual(claimed.diagnostics, ["Multiple reported owners claim closed group 0:0; delegation remains unknown"]);
  });
});
