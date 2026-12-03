import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { AutoMovieRenderCapture, AutoMovieRenderFilm } from "@automovie/render";
import { AutoMovieTemplateScaffold } from "@automovie/template";
import assert from "node:assert/strict";

import {
  counterMark,
  exchangeChecks,
  exchangeFilm,
  fps,
  prepareExchange,
  prepareIndependentSetup,
  subject,
  transferWitness,
} from "../../../../packages/template/scaffold/instructions/.agents/skills/motion/compose/ordinary-prop-exchange";
import people from "../internal/MOTION_HUMAN_PEOPLE.json";
import { nclose } from "../internal/nclose";
import { qclose } from "../internal/qclose";
import { vclose } from "../internal/vclose";

const SECOND_ERROR = 1e-9;
const POSITION_ERROR = 1e-6;

/**
 * Pin the opt-in passage from the scaffold map through the public plan data.
 *
 * Scenarios:
 *
 * 1. Standalone and workspace roots expose the same opt-in sample. The
 *    production and workspace member keep the neutral starter registration.
 * 2. The same film source supplies a quiet lead-in, an observed exchange and a
 *    result. Each standing hold keeps both foot plants. The performers hold
 *    opposite carton handles with their left hands, across the exact cuts.
 * 3. Capture planning scopes native frames to one subject and its film view.
 * 4. Withdrawing and an unavailable receiver supply no transfer measurement.
 *    An independent refusal leaves the already prepared exchange readable.
 * 5. Exact-cut playback remains a separate required delivery criterion.
 */
export function test_template_playable_passage(): void {
  const standalone = AutoMovieTemplateScaffold.create({ kind: "production", name: "passage" });
  const workspace = AutoMovieTemplateScaffold.create({ kind: "workspace", name: "passages" });
  const member = AutoMovieTemplateScaffold.create({ kind: "workspace-production", name: "passage" });
  const guide = `.agents/skills/motion/compose/${subject}`;
  assert.match(standalone[`${guide}.md`]!, /ordinary-prop-exchange\.ts/);
  assert.match(standalone[`${guide}.ts`]!, /export function prepareExchange/u);
  for (const extension of ["md", "ts"]) {
    assert.equal(workspace[`${guide}.${extension}`], standalone[`${guide}.${extension}`]);
    assert.equal(member[`${guide}.${extension}`], undefined);
  }
  for (const files of [standalone, member]) {
    assert.match(files["src/composition/films/index.ts"]!, /\{ starter \}/u);
    assert.equal(files["src/executable/check.ts"], undefined);
  }

  const person = people["m-average"];
  const canonical = AutoMovieHumanCanonicalBody.prepare(person.params as IAutoMovieHumanParameters, {
    id: "prop-exchange-body",
    mass: person.mass,
  });
  const body = AutoMovieMotionHumanBody.create(canonical.skeleton, canonical.profile, canonical.anthropometry);
  const carton = AutoMovieMotionHumanObject.prop("carton", AutoMovieArchetypeBox.create({
    width: 0.43,
    height: 0.33,
    depth: 0.36,
    sideHandles: true,
  }), { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 });
  const input = { body, carton };
  const bounded = prepareExchange({ ...input, widen: false });
  const wide = prepareExchange(input);
  const observed = transferWitness(bounded);
  const widened = transferWitness(wide);
  assert.deepEqual(wide.performers.map(({ subject }) => subject), ["giver", "receiver"]);
  for (const time of ["placed", "released", "closed", "lifted", "join"] as const)
    assert.ok(nclose(observed[time], widened[time], SECOND_ERROR), time);
  const lead = wide.segments("giver").find(({ id }) => id === "lead-in")!;
  const setDown = wide.segments("giver").find(({ id }) => id === "set-down")!;
  const pickup = wide.segments("receiver").find(({ id }) => id === "take")!;
  const result = wide.segments("receiver").find(({ id }) => id === "result")!;
  assert.ok(nclose(lead.entryTime, 0, SECOND_ERROR));
  assert.ok(nclose(lead.end, 0.8, SECOND_ERROR));
  assert.ok(nclose(setDown.entryTime, lead.end, SECOND_ERROR));
  assert.ok(nclose(pickup.entryTime, setDown.end, SECOND_ERROR));
  assert.ok(nclose(observed.released - observed.placed, 0.2, SECOND_ERROR));
  assert.ok(nclose(result.entryTime, observed.join, SECOND_ERROR));
  assert.ok(nclose(result.end - result.entryTime, 0.6, SECOND_ERROR));

  const hand = body.poseResolution.prepareBones(["leftHand"]);
  const grip = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    body.surfaces.sockets.gripLeft,
  );
  for (const [actor, stand, ownHandle, otherHandle] of [
    ["giver", lead, "left", "right"],
    ["receiver", result, "right", "left"],
  ] as const) {
    assert.deepEqual(stand.context.entry.holds, { left: "carton" });
    assert.deepEqual(
      stand.motion.contacts
        .filter(({ kind, start, end, support }) =>
          kind === "plant" && start === 0 && end === 1 && support.kind === "ground",
        )
        .map(({ part }) => part)
        .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
      ["leftFoot", "rightFoot"],
    );
    const middle = (stand.entryTime + stand.end) / 2;
    const socket = grip(
      hand.map(wide.pose(actor)(middle))[AutoMovieEngineBoneIndex.leftHand]!,
    );
    assert.ok(
      AutoMovieEngineVector3.distance(socket, wide.site("carton", ownHandle)(middle).position) <
      AutoMovieEngineVector3.distance(socket, wide.site("carton", otherHandle)(middle).position),
      actor + " grips the " + ownHandle + " handle",
    );
  }
  const boundedFrame = bounded.prop("carton")(observed.join);
  const wideFrame = wide.prop("carton")(result.entryTime);
  assert.ok(vclose(wideFrame.position, boundedFrame.position, POSITION_ERROR));
  assert.ok(qclose(wideFrame.rotation, boundedFrame.rotation, POSITION_ERROR));
  const holds = wide.play("carton").events.filter((event) => event.kind === "hold");
  assert.deepEqual(holds.map(({ subject, hands }) => [subject, hands]), [
    ["giver", ["left"]],
    ["receiver", ["left"]],
  ]);
  const [giverHold, receiverHold] = holds;
  assert.ok(giverHold!.start <= lead.entryTime);
  assert.ok(nclose(giverHold!.end, observed.placed, SECOND_ERROR));
  assert.ok(nclose(receiverHold!.start, observed.closed, SECOND_ERROR));
  assert.ok(receiverHold!.end >= result.end);
  assert.ok(vclose(bounded.prop("carton")((observed.released + observed.closed) / 2).position, counterMark, 0.01));
  assert.ok(nclose(observed.liftMetres, 0.1, 0.01));

  const film = exchangeFilm(() => wide, async () => {
    throw new Error("The unit uses only film and capture plan data.");
  });
  assert.ok(Object.hasOwn(AutoMovieRenderFilm.subjects({ [subject]: film })(undefined), subject));
  const lastFrame = Math.ceil(observed.join * fps);
  const plan = AutoMovieRenderCapture.plan({
    request: AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams({
      subject, from: "0", to: ((lastFrame + 1) / fps).toString(), rate: fps.toString(),
    })),
    subject: { name: subject, durationSeconds: film.durationSeconds, fps: film.fps, width: 1280, height: 720, views: [], drawables: [], marks: [] },
    cuts: [],
  });
  assert.equal(plan.subject.name, subject);
  assert.deepEqual(plan.times.map(({ frame }) => frame), Array.from({ length: lastFrame + 1 }, (_, index) => index));
  assert.ok(plan.cells.every(({ view }) => view === "film"));

  for (const passage of ["withdraw", "receiver-unavailable"] as const) {
    const target = exchangeChecks(() => prepareExchange({ ...input, passage }), []);
    const check = target.checks.find(({ id }) => id === "receiver-lift");
    assert.ok(check?.kind === "measure");
    assert.throws(() => check.measure("."), /Missing ordinary-prop-exchange witness/u);
  }
  assert.throws(() => prepareIndependentSetup(body), (error: unknown) =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === "hold",
  );
  const target = exchangeChecks(() => wide, ["pnpm-lock.yaml"]);
  const [measure, review] = target.checks;
  assert.ok(measure?.kind === "measure" && review?.kind === "review");
  assert.ok(nclose(measure.measure(".") as number, 0.1, 0.01));
  assert.equal(measure.source, "src/composition/films/ordinary-prop-exchange-case.ts");
  assert.deepEqual(measure.inputs, ["pnpm-lock.yaml"]);
  assert.deepEqual(target.required, { passage: [measure.id], delivery: [measure.id, review.id] });
  assert.equal(review.subject, subject);
  assert.equal(review.viewed, "playback");
  assert.deepEqual(review.frames, { fromFrame: 0, endFrame: 240 });
}
