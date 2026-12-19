import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSocial } from "./AutoMovieMotionHumanSocial";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

/** bump casts two roles whose actions name the other partner and the window. */
test("social bump casts both fist bump roles with the authored window", (): void => {
  const record = AutoMovieMotionHumanSocial.bump();
  assert.deepEqual(record.roles, ["one", "other"]);
  const cast = { one: "ada", other: "ben" };
  const action = record.act("one", { window: { from: 0.4, to: 1.2 } } as never, cast);
  assert.equal(action.name, "fistBump");
  assert.deepEqual(action.params, { partner: "ben", window: { from: 0.4, to: 1.2 } });
  assert.equal((record.act("other", {}, cast).params as { partner: string }).partner, "ada");
});

/** carry casts bearer and borne roles whose actions name each other. */
test("social carry casts bearing and borne roles with the shared carry options", (): void => {
  const record = AutoMovieMotionHumanSocial.carry();
  assert.deepEqual(record.roles, ["bearer", "borne"]);
  const cast = { bearer: "ada", borne: "ben" };
  const bearer = record.act("bearer", { carry: "piggyback", hold: 3, lift: 0.4 } as never, cast);
  assert.equal(bearer.name, "bearing");
  assert.equal((bearer.params as { of: string }).of, "ben");
  const borne = record.act("borne", { hold: 3 } as never, cast);
  assert.equal(borne.name, "borne");
  assert.equal((borne.params as { partner: string }).partner, "ada");
});

/** helpUp casts helper and helped roles with the authored hand. */
test("social helpUp casts helper and helped support actions on the authored hand", (): void => {
  const record = AutoMovieMotionHumanSocial.helpUp();
  assert.deepEqual(record.roles, ["helper", "helped"]);
  const cast = { helper: "ada", helped: "ben" };
  const helper = record.act("helper", { hand: "left" } as never, cast);
  assert.equal(helper.name, "support");
  assert.deepEqual((helper.params as { assist: unknown }).assist, {
    role: "helper",
    partner: "ben",
    hand: "left",
  });
  assert.equal((record.act("helped", {}, cast).params as { assist: { role: string } }).assist.role, "helped");
});

/** rockPaperScissors casts two roles that each pump three times. */
test("social rockPaperScissors casts both roles of three fist pumps", (): void => {
  const record = AutoMovieMotionHumanSocial.rockPaperScissors();
  assert.deepEqual(record.roles, ["one", "other"]);
  const action = record.act("one", {}, { one: "a", other: "b" });
  assert.equal(action.name, "shakeFist");
  assert.deepEqual(action.params, { count: 3 });
});

/** thumbWrestle casts both roles of a five-pump handshake clasp. */
test("social thumbWrestle casts both roles of five handshake pumps", (): void => {
  const record = AutoMovieMotionHumanSocial.thumbWrestle();
  assert.deepEqual(record.roles, ["one", "other"]);
  const action = record.act("one", {}, { one: "ada", other: "ben" });
  assert.equal(action.name, "handshake");
  assert.deepEqual(action.params, { partner: "ben", pumps: 5 });
});

/** toastOfFour pairs host with guest and third with fourth at one shared point. */
test("social toastOfFour casts four roles in two clinking pairs", (): void => {
  const record = AutoMovieMotionHumanSocial.toastOfFour();
  assert.deepEqual(record.roles, ["host", "guest", "third", "fourth"]);
  const cast = { host: "a", guest: "b", third: "c", fourth: "d" };
  const params = { at: { x: 0, y: 1.2, z: 0.3 } } as never;
  assert.equal((record.act("host", params, cast).params as { partner: string }).partner, "b");
  assert.equal((record.act("guest", params, cast).params as { partner: string }).partner, "a");
  assert.equal((record.act("third", params, cast).params as { partner: string }).partner, "d");
  assert.equal((record.act("fourth", params, cast).params as { partner: string }).partner, "c");
  for (const role of record.roles)
    assert.deepEqual(
      (record.act(role, params, cast).params as { at: unknown }).at,
      { x: 0, y: 1.2, z: 0.3 },
    );
});

/** supportWalk casts the helped person and the two helpers on one clock. */
test("social supportWalk casts the helped and both helpers' walks", (): void => {
  const record = AutoMovieMotionHumanSocial.supportWalk();
  assert.deepEqual(record.roles, ["helped", "helper", "second"]);
  const cast = { helped: "a", helper: "b", second: "c" };
  const helped = record.act("helped", { duration: 2.5 } as never, cast);
  assert.equal(helped.name, "supportedWalk");
  assert.deepEqual(helped.params, { duration: 2.5, helper: "b", second: "c" });
  const helper = record.act("helper", {}, cast);
  assert.equal(helper.name, "supportingWalk");
  assert.deepEqual(helper.params, { of: "a", beside: "c", side: "left" });
  const second = record.act("second", {}, cast);
  assert.equal((second.params as { side: string }).side, "right");
});

/** supportedWalk lays both arms over the helpers' shoulders and walks between them. */
test("social supportedWalk prepares the drape and walk between two helpers", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const partners = fixture.partner.partners ?? [];
  const context = fixture.context(
    { helper: "b", second: "g", duration: 3 },
    {
      partners: [
        ...partners,
        { subject: "g", body: fixture.body, plan: partners[0]!.plan },
      ],
    },
  );
  const motion = requireMotionValue(AutoMovieMotionHumanSocial.supportedWalk(context));
  assert.ok(motion.end > 0);
});

/** supportingWalk holds the helped person's wrist and back while walking beside them. */
test("social supportingWalk prepares the holds beside the helped person", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const partners = fixture.partner.partners ?? [];
  const context = fixture.context(
    { of: "b", beside: "g", side: "left" as const, duration: 3 },
    {
      partners: [
        ...partners,
        { subject: "g", body: fixture.body, plan: partners[0]!.plan },
      ],
    },
  );
  const motion = requireMotionValue(AutoMovieMotionHumanSocial.supportingWalk(context));
  assert.ok(motion.end > 0);
});

/** grappling casts initiator and receiver onto one shared grapple scene and clock. */
test("social grappling casts both roles with the opposite partner and same scene", (): void => {
  const record = AutoMovieMotionHumanSocial.grappling();
  assert.equal(record.name, "grappling");
  assert.deepEqual(record.roles, ["initiator", "receiver"]);
  const scene = { lead: "right", result: "sweep", duration: 2 } as never;
  const initiator = record.act("initiator", scene, {
    initiator: "ada",
    receiver: "ben",
  });
  const receiver = record.act("receiver", scene, {
    initiator: "ada",
    receiver: "ben",
  });
  assert.equal(initiator.name, "grapple");
  assert.equal(receiver.name, "grapple");
  assert.equal((initiator.params as { partner: string }).partner, "ben");
  assert.equal((receiver.params as { partner: string }).partner, "ada");
  assert.equal((initiator.params as { role: string }).role, "initiator");
  assert.equal((receiver.params as { role: string }).role, "receiver");
  assert.notEqual(AutoMovieMotionHumanSocial.grappling(), record);
});
