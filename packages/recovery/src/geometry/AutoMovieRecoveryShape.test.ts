import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryShape } from "../index";

describe("AutoMovieRecoveryShape", (): void => {
  test(
    "assertImageChart accepts adjacent whole-pixel rows and refuses gaps or fractional columns",
    (): void => {
      // Pixel row r = v0 ? y / pitch ? 1/2, with u0 + x / pitch giving the
      // column limits.
      const chart = AutoMovieRecoveryShape.assertImageChart({
        width: 10,
        height: 10,
        camera: {
          type: "horizontal-orthographic",
          calibration: "supplied",
          azimuthRadians: 0,
          pixelPitchMm: 1,
          principalPointPx: [5, 5],
        },
      });
      const first = { yMm: 1.5, lowerMm: -3, upperMm: 2 };
      chart.assertRow(first);
      chart.assertRow({ yMm: 0.5, lowerMm: -2, upperMm: 3 }, first);
      assert.throws(
        (): void =>
          chart.assertRow({ yMm: 1.5, lowerMm: -3.3, upperMm: 2 }),
        /invalid-pixel-support/,
        "a fractional column",
      );
      assert.throws(
        (): void =>
          chart.assertRow({ yMm: -0.5, lowerMm: -2, upperMm: 3 }, first),
        /invalid-pixel-support/,
        "a gap of two rows",
      );
    },
  );

  test(
    "prepareCriticalBrackets marks pinches separately from unresolved plateaus",
    (): void => {
      function event(flat: boolean): Critical {
        return {
          level: 1.5,
          vertex: 7,
          p: [0, 0, 1.5],
          lower: 0,
          upper: 1,
          flat,
          manifold: true,
        };
      }
      const heights: number[] = [0, 1, 2, 3];

      const simple = new Set<number>([1.5]);
      const none: string[] = [];
      const noGaps: { beforeMm: number; afterMm: number; reason: string }[] = [];
      const bracket = AutoMovieRecoveryShape.prepareCriticalBrackets(
        [event(false)],
        heights,
        1,
        simple,
        none,
        noGaps,
      );
      assert.equal(bracket.bracketed.length, 1, "one bracket");
      assert.ok(
        nclose(bracket.bracketed[0]!.before, 1.49, 1e-12) &&
          nclose(bracket.bracketed[0]!.after, 1.51, 1e-12),
        "the bracket ends",
      );
      assert.equal(bracket.unsupportedVertices.size, 0, "supported");
      assert.equal(simple.has(1.5), false, "the level is swapped");
      assert.equal(none.length, 0, "no diagnostics");

      const flatLevels = new Set<number>([1.5]);
      const diagnostics: string[] = [];
      const gaps: { beforeMm: number; afterMm: number; reason: string }[] = [];
      const flat = AutoMovieRecoveryShape.prepareCriticalBrackets(
        [event(true)],
        heights,
        1,
        flatLevels,
        diagnostics,
        gaps,
      );
      assert.deepStrictEqual([...flat.unsupportedVertices], [7], "unsupported");
      assert.deepStrictEqual(
        diagnostics,
        [
          "Unresolved plateau at 1.5 mm",
        ],
        "a plateau diagnostic",
      );
      assert.equal(gaps.length, 1, "one gap");
    },
  );

  test(
    "prepareMeshIncidence preserves face incidence under vertex aliasing",
    (): void => {
      const vertices: [number, number, number][] = [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ];
      const input = {
        exactCoordinateAliases: true,
        triangles: [
          [0, 1, 2],
          [3, 2, 1],
        ] satisfies [number, number, number][],
      };
      const aliased = AutoMovieRecoveryShape.prepareMeshIncidence(input, vertices);
      assert.deepStrictEqual([...aliased.canon], [0, 1, 2, 0], "the canon");
      assert.deepStrictEqual(
        [...aliased.faceEdges.entries()].map(
          ([key, faces]: [string, Set<number>]): [string, number[]] => [
            key,
            [...faces],
          ],
        ),
        [
          ["0,1", [0, 1]],
          ["1,2", [0, 1]],
          ["0,2", [0, 1]],
        ],
        "every edge has both faces",
      );
      assert.deepStrictEqual(
        [0, 1, 2].map((vertex: number): number[] => [
          ...aliased.vertexFaces.get(vertex)!,
        ]),
        [
          [0, 1],
          [0, 1],
          [0, 1],
        ],
        "every vertex has both faces",
      );
      const plain = AutoMovieRecoveryShape.prepareMeshIncidence(
        { ...input, exactCoordinateAliases: false },
        vertices,
      );
      assert.deepStrictEqual([...plain.canon], [0, 1, 2, 3], "the identity canon");
    },
  );
});

type Critical = Parameters<
  typeof AutoMovieRecoveryShape.prepareCriticalBrackets
>[0][number];
