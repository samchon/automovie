import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanPerformanceRead } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceRead";
import { HumanPerformanceRest } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceRest";
import type { IHumanMaterialContactFace } from "../../../../../packages/motions/src/posture/internal/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../../../../packages/motions/src/posture/internal/IHumanMaterialContactSite";
import { humanMaterialContactStill } from "../../../../../packages/motions/src/posture/internal/humanMaterialContactStill";

/**
 * A prop is certified at rest only until the first second a layer can move it,
 * and a certified prop reads its placed frame at every second.
 *
 * Scenarios:
 *
 * 1. An untouched box rests through any second, and its displayed frame is its
 *    placed frame at every sampled second.
 * 2. A grip, a kick's launch with no grip, an articulation writer and a shared
 *    carry end the certificate at their start; a tether or a motion callback
 *    gives none.
 * 3. A landing site of a certified prop is read once up to the proven second, and
 *    read as before after it or when rest is not proven.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the certificate's bound and the read it licenses; the scenarios list every layer that ends it.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the rest certificate and the performance's own prop frame read on typed in-memory state.
 * @evidence contracts/development/testing.md#independent-expectations Each layer's start is declared in the fixture, so the last certified second is known before the call.
 */
export function test_motions_perform_prop_rest(): void {
  const performer = { subject: "ann" };
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0.4, z: -2 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      0.3,
    ),
  };
  function state(
    prop: Partial<IAutoMovieMotionHumanProp>,
    layers: Partial<{
      grips: IAutoMovieMotionHumanPerformanceState.IGrip[];
      launch: number;
      writer: number;
      episode: number;
      tethered: boolean;
    }> = {},
  ): IAutoMovieMotionHumanPerformanceState {
    const box: IAutoMovieMotionHumanProp = {
      subject: "box",
      frame,
      points: {},
      ...prop,
    } as IAutoMovieMotionHumanProp;
    return {
      props: new Map([["box", box]]),
      people: new Map([
        [
          performer.subject,
          {
            performer,
            segments:
              layers.launch === undefined
                ? []
                : [
                    {
                      start: 1,
                      entryTime: 1,
                      end: 4,
                      plan: {
                        launches: [{ prop: "box", seconds: layers.launch - 1 }],
                      },
                    },
                  ],
            overlays: [],
          },
        ],
      ]),
      grips: new Map([["box", layers.grips ?? []]]),
      flights: new Map([["box", []]]),
      writers: new Map([
        [
          "box",
          layers.writer === undefined
            ? []
            : [
                {
                  articulation: "lid",
                  leader: "lid",
                  from: layers.writer,
                  to: layers.writer + 1,
                  travel: (): number => 0,
                },
              ],
        ],
      ]),
      tethered: new Map(layers.tethered === true ? [["box", [{}]]] : []),
      ...(layers.episode === undefined
        ? {}
        : {
            sharedCarry: new Map([
              ["box", [{ from: layers.episode, to: layers.episode + 1 }]],
            ]),
          }),
    } as unknown as IAutoMovieMotionHumanPerformanceState;
  }

  // 1. Untouched.
  const still: IAutoMovieMotionHumanPerformanceState = state({});
  TestValidator.predicate(
    "an untouched box rests",
    HumanPerformanceRest(still, "box", 1e6),
  );
  for (const at of [0, 0.25, 1, 7.5])
    TestValidator.predicate(
      `the placed frame at ${at} s`,
      HumanPerformanceRead.prop(still, "box", at) === frame,
    );

  // 2. Layers.
  function until(
    built: IAutoMovieMotionHumanPerformanceState,
  ): [boolean, boolean] {
    return [
      HumanPerformanceRest(built, "box", 1.999),
      HumanPerformanceRest(built, "box", 2),
    ];
  }
  TestValidator.equals(
    "a grip",
    until(
      state(
        {},
        {
          grips: [
            { subject: performer.subject, side: "right", from: 2, to: 3 },
          ],
        },
      ),
    ),
    [true, false],
  );
  TestValidator.equals("a kick", until(state({}, { launch: 2 })), [
    true,
    false,
  ]);
  TestValidator.equals("a writer", until(state({}, { writer: 2 })), [
    true,
    false,
  ]);
  TestValidator.equals(
    "a shared carry",
    [
      HumanPerformanceRest(state({}, { episode: 2 }), "box", 2),
      HumanPerformanceRest(state({}, { episode: 2 }), "box", 2.001),
    ],
    [true, false],
  );
  TestValidator.equals(
    "a tether",
    HumanPerformanceRest(state({}, { tethered: true }), "box", 0),
    false,
  );
  TestValidator.equals(
    "a motion callback",
    HumanPerformanceRest(
      state({ motion: (): IAutoMovieRigidTransform => frame }),
      "box",
      0,
    ),
    false,
  );

  // 3. A landing site read once.
  let reads: number = 0;
  const site: IHumanMaterialContactSite = {
    support: { kind: "prop", subject: "box", point: "top" },
    at: (time: number): IHumanMaterialContactFace => {
      ++reads;
      return { frame, outline: [{ x: time, y: 0, z: 0 }] };
    },
  };
  function reader(rests?: boolean): IAutoMovieMotionHumanPropReader {
    return {
      prop: { subject: "box" } as IAutoMovieMotionHumanProp,
      frame: (): IAutoMovieRigidTransform => frame,
      ...(rests === undefined ? {} : { restsThrough: (): boolean => rests }),
    };
  }
  const certified: IHumanMaterialContactSite = humanMaterialContactStill(
    reader(true),
    site,
    1,
    3,
  );
  reads = 0;
  const faces: number[] = [1, 2, 3, 4].map(
    (time: number): number => certified.at(time).outline[0]!.x,
  );
  TestValidator.equals(
    "a certified site reads once",
    [faces, reads],
    [[1, 1, 1, 4], 1],
  );
  for (const unproven of [reader(false), reader()])
    TestValidator.predicate(
      "an unproven site is read as before",
      humanMaterialContactStill(unproven, site, 1, 3) === site,
    );
}
