import { AutoMovieHumanSiteDefinition } from "@automovie/human";
import {
  AutoMovieHumanBodyAnatomy,
  AutoMovieHumanFootBreadth,
  AutoMovieHumanFootInterim,
  AutoMovieHumanFootPart,
  AutoMovieHumanSiteControls,
} from "@automovie/human";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootInterimAnkleSource,
  IAutoMovieHumanFootPart,
  IAutoMovieHumanLegWalk,
  IAutoMovieLoftContract,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { HumanPopulation } from "../../../../../packages/motions/src/executable/population/HumanPopulation";
import { throwsError } from "../../internal/throwsError";

/**
 * A foot reads its ankle from the leg source it is handed, without completing
 * more than it needs. Scenarios:
 *
 * 1. The breadth readers on prepared controls and on the defined part agree
 *    and include the authored 40 mm site breadth; an explicit control refusal
 *    outranks the complete representation.
 * 2. A completed leg definition, a retained ankle source and their overlap all
 *    refuse a public ankle 1 mm off the source, reading the retained axis and
 *    leaving the parent lazy.
 * 3. A completed definition without its part is refused by name.
 */
export function test_human_foot_source_ingress(): void {
  const foot: IAutoMovieHumanFootPart.IInput = {
    name: "foot.left",
    heel: [0, 0, 0],
    along: [1, 0, 0],
    height: 20,
    length: 200,
    poles: [0, 1],
    side: "left",
    order: 16,
    gap: 10,
    metatarsal: {
      span: [80, 120],
      breadth: 40,
      supports: { lateral: 25, medial: 15 },
      transverseScale: 1,
    },
    sites: [
      {
        site: "before",
        law: {
          share: 0.4,
          edges: [25, 25, -20, -15],
          fullness: { type: "shoulder", shoulder: 0.4 },
        },
      },
      {
        site: "after",
        law: {
          share: 0.6,
          edges: [25, 25, -20, -15],
          fullness: { type: "shoulder", shoulder: 0.4 },
        },
      },
    ],
  };
  const prepared = AutoMovieHumanSiteControls.prepare(
    AutoMovieHumanFootPart.source(foot),
  );
  const definition = AutoMovieHumanSiteDefinition.publish(prepared);
  if (prepared.controls === null || definition.part === null)
    throw new Error("Fixture requires a complete two-pole foot source");
  const measuredControls = AutoMovieHumanFootBreadth.measure(
    foot,
    [],
    prepared,
  );
  const measuredPart = AutoMovieHumanFootBreadth.measure(foot, [], definition);
  if (!measuredControls.success || !measuredPart.success)
    throw new Error(
      `Foot breadth refused: ${measuredControls.success ? "" : measuredControls.reason} / ${measuredPart.success ? "" : measuredPart.reason}`,
    );
  TestValidator.equals(
    "both original breadth readers agree",
    measuredControls.value,
    measuredPart.value,
  );
  TestValidator.predicate(
    "the regional support includes the authored 40 mm site breadth",
    measuredControls.value.breadth >= 40 - 1e-8,
  );

  const diagnostic: IAutoMovieLoftContract.IDiagnostic = {
    producer: "view.foot.left",
    level: 2,
    contract: "control admission",
    detail: "Retained controls were refused",
  };
  TestValidator.equals(
    "an explicit control refusal outranks the older complete representation",
    AutoMovieHumanFootBreadth.measure(foot, [], {
      ...definition,
      controls: null,
      diagnostics: [diagnostic],
    }),
    { success: false, reason: diagnostic.detail },
  );

  const part: IAutoMovieViewPart = definition.part;
  const ankleStation: number = 80;
  const completed: IAutoMovieHumanLegWalk.IDefinition = {
    ...definition,
    ankleStation,
  };
  let fallbackReads: number = 0;
  let completeRequests: number = 0;
  const retained: IAutoMovieHumanFootInterimAnkleSource = {
    ankleStation,
    source: {
      part: {
        name: part.name,
        get axis(): IAutoMovieViewPart["axis"] {
          ++fallbackReads;
          return part.axis;
        },
      },
      axis: part.axis,
      complete: () => {
        ++completeRequests;
        throw new Error("The ankle read does not need the complete parent");
      },
    },
  };
  const dimensions: IAutoMovieHumanFootFrame.IDimensions = {
    length: 200,
    breadth: 40,
    ankle: 60,
  };
  const population = HumanPopulation.ENDS.find(
    (entry) => entry.name === "m-average",
  )!;
  const measures = AutoMovieHumanBodyAnatomy.resolve(
    HumanPopulation.params(population),
  );
  const anchor = part.axis.at(ankleStation).origin;
  const displaced: AutoMovieVector3Tuple = [
    anchor[0] + 1,
    anchor[1],
    anchor[2],
  ];
  for (const leg of [completed, retained, { ...completed, ...retained }]) {
    TestValidator.predicate(
      "legacy, retained and overlapping ankle records read the same source",
      throwsError(
        () =>
          AutoMovieHumanFootInterim.prepare(
            "left",
            dimensions,
            displaced,
            leg,
            measures,
            1,
          ),
        "The left public ankle misses its actual leg source by 1 mm",
      ),
    );
  }
  TestValidator.equals(
    "the retained axis skips the fallback axis",
    fallbackReads,
    0,
  );
  TestValidator.equals(
    "the anchor check leaves the parent lazy",
    completeRequests,
    0,
  );
  TestValidator.predicate(
    "an absent completed original has its own refusal",
    throwsError(
      () =>
        AutoMovieHumanFootInterim.prepare(
          "left",
          dimensions,
          displaced,
          { ...completed, part: null },
          measures,
          1,
        ),
      "The left foot needs its actual prepared leg source",
    ),
  );
}
