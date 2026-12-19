import { AutoMovieArchetypeDoubleScull } from "@automovie/archetypes";
import { AutoMovieCoreEntity, AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAquaticCrew,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanAquaticCrew,
  AutoMovieMotionHumanChain,
  AutoMovieMotionRowing,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playMovementRig } from "../../../../internal/test/motions/entity/playMovement";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { vehicleEntities } from "../../../../internal/test/motions/vehicleEntities";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";

/** The rowed interval's instants. */
type Instant = "catch" | "extract" | "nextCatch";

describe("AutoMovieMotionHumanAquaticCrew.prepareScull", () => {
  test("seats each rower on their own sliding seat, braces both feet, holds both handles and leans forward to the catch and back to the extraction, for any body on either station", (): void => {
    const shell = hull();
    const cases: IMotionFeatureCase[] = [
      rowed("aquatic-crew-scull", shell, { anna: "m-average", ben: "f-small" }, { bow: "anna", stroke: "ben" }),
      rowed("aquatic-crew-scull-swapped", shell, { anna: "m-average", ben: "f-small" }, { bow: "ben", stroke: "anna" }),
    ];
    assert.deepEqual(
      Object.fromEntries(cases.map((feature) => [feature.name, playHumanOperand.feature(feature)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });
});

/** The double scull, its stock rig and its rowed plan over a 30 m straight. */
interface IHull {
  model: IAutoMovieEntity;
  plan: IAutoMovieMotionEntityPlan;
}

/** A double scull rowed at a steady 3 m/s along 30 m of straight water. */
function hull(): IHull {
  const shell = requireArchetypeFixture(AutoMovieArchetypeDoubleScull.create());
  const model: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(shell);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRowing.scull({
      entity: model,
      vehicle: AutoMovieArchetypeDoubleScull.vehicle(shell),
      trajectory: vehicleEntities.plan({
        start: { x: 0, z: 0, heading: 0 },
        time: 0,
        cruise: 3,
        startSpeed: 3,
        endSpeed: 3,
        legs: [{ kind: "straight", length: 30 }],
      }),
      stroke: { stroke: 3, clearance: 0.12, slide: { driveEnd: 0.5, recoveryStart: 0.5 } },
    }),
  );
  return { model, plan };
}

/** The film second of an instant the hull's plan publishes, such as `catch2`. */
function published(plan: IAutoMovieMotionEntityPlan, name: string): number {
  const instant = plan.instants.find((published) => published.name === name);
  assert.ok(instant !== undefined, `${name} among ${plan.instants.map((published) => published.name).join(", ")}`);
  return instant.time;
}

/** Both stations of the stock shell, with their performers. */
function crew(
  seats: IAutoMovieMotionHumanAquaticCrew.IStations<string>,
): IAutoMovieMotionHumanAquaticCrew.IProps<Instant> {
  const station = (performer: string, prefix: AutoMovieArchetypeDoubleScull.Station): IAutoMovieMotionHumanAquaticCrew.IStation => ({
    performer,
    seat: `${prefix}Seat`,
    leftFoot: `${prefix}LeftFoot`,
    rightFoot: `${prefix}RightFoot`,
    leftGrip: `${prefix}LeftHandle`,
    rightGrip: `${prefix}RightHandle`,
  });
  return {
    hull: "shell",
    start: "catch",
    extraction: "extract",
    end: "nextCatch",
    crew: { bow: station(seats.bow, "bow"), stroke: station(seats.stroke, "stroke") },
  };
}

/**
 * Both rowers play their declared stroke on the planned hull from its second
 * catch, through that stroke's extraction, to its third catch, each as the
 * hull's drive publishes it.
 */
function rowed(
  name: string,
  { model, plan }: IHull,
  bodies: Readonly<Record<string, string>>,
  seats: IAutoMovieMotionHumanAquaticCrew.IStations<string>,
): IMotionFeatureCase {
  const props = crew(seats);
  const rowers = AutoMovieMotionHumanAquaticCrew.prepareScull(props);
  const start: number = published(plan, "catch2");
  const extraction: number = published(plan, "extract2");
  const end: number = published(plan, "catch3");
  const play = (rower: IAutoMovieMotionHumanAquaticCrew.IRower<Instant>) => AutoMovieMotionHumanChain.subject(rower.performer).play({
    name: "row",
    template: (context: IAutoMovieMotionHumanActionContext<object>) => RIDE(context, {
      timing: {
        phases: [
          { name: "ready", length: start, fixed: true, event: false },
          { name: "catch", length: extraction - start, fixed: true, event: true },
          { name: "extract", length: end - extraction, fixed: true, event: true },
          { name: "nextCatch", length: published(plan, "catch4") - end, fixed: true, event: true },
        ],
        names: {},
      },
      operands: [rower.base],
      groups: [[...rower.grips, ...rower.trunk]],
    } as never),
    params: {},
  });
  return {
    name,
    performers: Object.entries(bodies).map(([subject, body]) => ({ subject, body, yaw: 180 })),
    entities: [{ id: "shell", model, plan: () => plan }],
    composition: play(rowers.bow).with(play(rowers.stroke)).node,
    promises: [rowers.bow, rowers.stroke].flatMap((rower) => promised(rower.performer, props.crew[rower === rowers.bow ? "bow" : "stroke"])),
  };
}

/** What a rower on a station keeps from the catch to the next. */
function promised(subject: string, station: IAutoMovieMotionHumanAquaticCrew.IStation): IMotionFeaturePromise[] {
  const at = (event: Instant): IMotionFeatureCase.IEvent => ({ type: "event", subject, event, action: "row" });
  const stroke: IMotionFeatureCase.Span = { type: "between", from: at("catch"), to: at("nextCatch") };
  const keyed: IMotionFeatureCase.Span = { type: "at", instants: [at("catch"), at("extract"), at("nextCatch")] };
  return [
    { type: "order", instants: [at("catch"), at("extract"), at("nextCatch")] },
    ...(["seat", "leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
      type: "contact", subject, part, with: "shell", open: true, during: stroke,
    })),
    ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
      type: "contact", subject, part, kind: "grip", with: "shell", open: true, during: stroke,
    })),
    { type: "meet", a: { type: "socket", subject, socket: "seat" }, b: { type: "site", prop: "shell", site: station.seat }, during: keyed },
    { type: "meet", a: { type: "socket", subject, socket: "gripLeft" }, b: { type: "site", prop: "shell", site: station.leftGrip }, during: keyed },
    { type: "meet", a: { type: "socket", subject, socket: "gripRight" }, b: { type: "site", prop: "shell", site: station.rightGrip }, during: keyed },
    // The layback: the trunk opens from the catch to the extraction and closes again by the next catch.
    { type: "bend", subject, bone: "spine", axis: "flexion", since: at("catch"), during: { type: "at", instants: [at("extract")] }, maximum: -AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE },
    { type: "bend", subject, bone: "spine", axis: "flexion", since: at("extract"), during: { type: "at", instants: [at("nextCatch")] }, minimum: AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE },
  ];
}

/** Ride the moving seat, with the rower's grips and leans over that ride. */
const RIDE = AutoMovieMotionCompiler.human<string, string>({
  type: "human",
  timing: { type: "input" },
  base: { type: "input", operation: "ride", index: 0 },
  parts: [{ type: "inputs", index: 0, over: [0] }],
  policy: {},
});
