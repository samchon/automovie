import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanWardrobe,
} from "../../index";
import { wardrobeAffordanceFrame } from "../apparel/hands/wardrobeAffordanceFrame";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import { prepareWardrobeJacketOn } from "./prepareWardrobeJacketOn";
import { METADATA } from "./wardrobe/METADATA";
import { wardrobeCollar } from "./wardrobeCollar";

type Instant = "approach" | "jacketWorn" | "relax" | "start" | "end";

/** A left hand holding a rigid jacket whose socket sits just above the collar. */
async function seatedJacket(declared: boolean): Promise<IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IJacketOn>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanWardrobe.IJacketOn = { prop: "jacket", hand: "left" };
  const collar: IAutoMovieRigidTransform = requireMotionValue(wardrobeCollar(motionActionContext(body, params)));
  const stock: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    params.prop,
    requireArchetypeFixture(AutoMovieArchetypeStageJacket.create({
      id: params.prop, width: 0.39, depth: 0.3, length: 0.48,
      sleeveWidth: 0.19, sleeveLength: 0.04, zipTravel: 0.15,
    })),
    { at: ORIGIN.position, yaw: 0 },
  );
  const socket: IAutoMovieAffordance = stock.affordances!.find(({ id }: IAutoMovieAffordance): boolean => id === "wear")!;
  const jacket: IAutoMovieMotionHumanProp = {
    ...stock,
    frame: AutoMovieCoreRigidTransform.prepareParent(wardrobeAffordanceFrame(socket))({
      ...collar,
      position: { ...collar.position, z: collar.position.z + 0.04 },
    }),
    ...(declared ? {} : { affordances: [] }),
  };
  return motionActionContext(body, params, { props: [jacket], holds: { left: jacket.subject } });
}

test("the compiled jacket seat publishes the public continuation's placement with shared cut tables", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IJacketOn> = await seatedJacket(true);
  const seat: AutoMovieMotionHumanWardrobe.IPreparedJacketSeat =
    requireMotionValue(AutoMovieMotionHumanWardrobe.prepareJacketSeat(context, context.params));
  const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult<"approach" | "jacketWorn", "relax">(context, {
      phases: [
        { name: "approach", length: { type: "transport", reach: seat.reach }, event: false },
        { name: "jacketWorn", length: { type: "transport", reach: seat.reach } },
      ],
      names: { end: "relax" },
    }),
  );
  const direct: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    ...METADATA,
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [seat.place(phases, "start", "jacketWorn", "end")],
    decisive: "jacketWorn",
    interrupts: WARDROBE_RECOVERY_CUTS,
  }));
  for (let run: number = 0; run < 2; ++run) {
    const compiled: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareWardrobeJacketOn(context));
    assert.equal(compiled.end, direct.end);
    assert.deepEqual(compiled.events, direct.events);
    assert.deepEqual(compiled.wears, direct.wears);
    assert.deepEqual(compiled.contacts, direct.contacts);
    assert.equal(compiled.decisive, "jacketWorn");
    assert.equal(compiled.family, METADATA.family);
    assert.equal(compiled.interrupts, WARDROBE_RECOVERY_CUTS);
    assert.equal(Object.getPrototypeOf(compiled.interrupts), null);
    assert.equal(compiled.accepts, METADATA.accepts);
  }
});

test("a refused seat returns the admission findings without timing or placement", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IJacketOn> = await seatedJacket(false);
  const seat: ReturnType<typeof AutoMovieMotionHumanWardrobe.prepareJacketSeat> =
    AutoMovieMotionHumanWardrobe.prepareJacketSeat(context, context.params);
  const result: ReturnType<typeof prepareWardrobeJacketOn> = prepareWardrobeJacketOn(context);
  assert.ok(!seat.success && !result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors, seat.errors);
});
