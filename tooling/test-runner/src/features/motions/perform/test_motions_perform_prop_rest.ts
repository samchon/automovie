import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanPerformanceProp,
} from "../../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceProp";
import { prepareHumanPerformanceRest } from "../../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceRest";
import type { IHumanMaterialContactFace } from "../../../../../../packages/motions/src/internal/material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../../../../../packages/motions/src/internal/material-contact/geometry/IHumanMaterialContactSite";
import { prepareHumanMaterialContactStill } from "../../../../../../packages/motions/src/internal/material-contact/site/prepareHumanMaterialContactStill";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";

/**
 * A prop is certified at rest only until the first second a layer can move it,
 * and a certified prop reads its placed frame at every second.
 *
 * Scenarios:
 *
 * 1. An untouched box rests through any second, and its displayed frame is its
 *    placed frame at every sampled second.
 * 2. A grip, an unheld prop's launch and an articulation writer end the
 *    certificate at their start. A shared carry ends it immediately after its
 *    start. A tether or a motion callback gives no certificate.
 * 3. A landing site of a certified prop is read once up to the proven second, and
 *    read as before after it or when rest is not proven.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the certificate's bound and the read it licenses; the scenarios list every layer that ends it.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the rest certificate and the performance's own prop frame read on typed in-memory state.
 * @evidence contracts/development/testing.md#independent-expectations Each layer's start is declared in the fixture, so the last certified second is known before the call.
 */
export async function test_motions_perform_prop_rest(): Promise<void> {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0.4, z: -2 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      0.3,
    ),
  };
  const box: IAutoMovieMotionHumanProp = {
    subject: "box",
    frame,
    points: {},
  };
  const { state: base } = await standingPerformanceState([box]);
  const boxState: IAutoMovieMotionHumanPerformanceState.IPropState =
    base.props[0]!;
  const person: IAutoMovieMotionHumanSegment.IPerson = base.people[0]!;
  const segment: IAutoMovieMotionHumanSegment = person.segments[1]!;
  function state(
    prop: Partial<IAutoMovieMotionHumanProp>,
    layers: Partial<{
      grips: IAutoMovieMotionHumanPerformanceState.IGrip[];
      launch: number;
      writer: number;
      episode: number;
      tethered: boolean;
    }> = {},
  ): IHumanPerformanceState {
    const { launch, writer, episode } = layers;
    return {
      ...base,
      people:
        launch === undefined
          ? base.people
          : [
              {
                ...person,
                segments: [
                  {
                    ...segment,
                    motion: {
                      ...segment.motion,
                      launches: [
                        {
                          prop: box.subject,
                          time: launch - segment.offset,
                          point: frame.position,
                          velocity: { x: 1, y: 0, z: 0 },
                        },
                      ],
                    },
                  },
                ],
              },
            ],
      props: [
        {
          ...boxState,
          prop: { ...box, ...prop },
          grips: layers.grips ?? [],
          writers: () =>
            writer === undefined
              ? []
              : [
                  {
                    articulation: "lid",
                    leader: "lid",
                    start: writer,
                    end: writer + 1,
                    travel: (): number => 0,
                  },
                ],
          tethered: layers.tethered === true
            ? [
                {
                  owner: { ...box, subject: "post" },
                  tether: {
                    id: "line",
                    from: "ring",
                    to: { prop: box.subject, point: "ring" },
                    length: { kind: "free", metres: 1 },
                  },
                },
              ]
            : [],
          sharedCarry: episode === undefined
            ? []
            : [
                {
                  prop: box.subject,
                  start: episode,
                  settled: episode + 0.5,
                  end: episode + 1,
                  frame: (): IAutoMovieRigidTransform => frame,
                  roles: [
                    role(person.performer.subject, "right", episode),
                    role("partner", "left", episode),
                  ],
                },
              ],
        },
      ],
    };
  }
  function role(
    subject: string,
    hand: IAutoMovieMotionHumanSharedCarry.IPreparedRole["hand"],
    start: number,
  ): IAutoMovieMotionHumanSharedCarry.IPreparedRole {
    return {
      subject,
      hand,
      handle: hand,
      anchor: subject,
      start,
      end: start + 1,
    };
  }

  // 1. Untouched.
  const still: IHumanPerformanceState = state({});
  TestValidator.predicate(
    "an untouched box rests",
    prepareHumanPerformanceRest(still, box.subject)(1e6),
  );
  const readFrame = prepareHumanPerformanceProp(still, box.subject);
  for (const at of [0, 0.25, 1, 7.5])
    TestValidator.predicate(
      `the placed frame at ${at} s`,
      readFrame(at) === frame,
    );

  // 2. Layers.
  function until(
    built: IHumanPerformanceState,
  ): [boolean, boolean] {
    const rests = prepareHumanPerformanceRest(built, box.subject);
    return [rests(1.999), rests(2)];
  }
  TestValidator.equals(
    "a grip",
    until(
      state(
        {},
        {
          grips: [
            {
              subject: person.performer.subject,
              side: "right",
              start: 2,
              end: 3,
            },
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
  const sharedRest = prepareHumanPerformanceRest(
    state({}, { episode: 2 }),
    box.subject,
  );
  TestValidator.equals(
    "a shared carry",
    [sharedRest(2), sharedRest(2.001)],
    [true, false],
  );
  TestValidator.equals(
    "a tether",
    prepareHumanPerformanceRest(state({}, { tethered: true }), box.subject)(0),
    false,
  );
  TestValidator.equals(
    "a motion callback",
    prepareHumanPerformanceRest(
      state({ motion: (): IAutoMovieRigidTransform => frame }),
      box.subject,
    )(0),
    false,
  );

  // 3. A landing site read once.
  let reads: number = 0;
  const site: IHumanMaterialContactSite = {
    support: { kind: "prop", subject: "box", point: "top" },
    prepareContact(): never {
      throw new Error("Rest certification unexpectedly prepared shape contact");
    },
    at: (time: number): IHumanMaterialContactFace => {
      ++reads;
      return { frame, outline: [{ x: time, y: 0, z: 0 }] };
    },
  };
  function reader(rests?: boolean): IAutoMovieMotionHumanPropReader {
    return {
      prop: box,
      frame: (): IAutoMovieRigidTransform => frame,
      ...(rests === undefined ? {} : { restsThrough: (): boolean => rests }),
    };
  }
  const certified: IHumanMaterialContactSite =
    prepareHumanMaterialContactStill(reader(true), site)(1, 3);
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
      prepareHumanMaterialContactStill(unproven, site)(1, 3) === site,
    );
}
