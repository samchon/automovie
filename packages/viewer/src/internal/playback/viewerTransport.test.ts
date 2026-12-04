import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";

/** Control wall time separately from the displayed source frames. */
function driveTransport() {
  let wall: number = 0;
  const reads: number[] = [];
  const transport = new AutoMovieViewerTransport({
    place: (seconds) => {
      reads.push(seconds);
    },
    available: { start: 0, end: 4 },
    fps: 10,
    now: () => wall,
  });
  return {
    transport,
    reads,
    elapse: (milliseconds: number): void => {
      wall += milliseconds;
    },
  };
}

void test("rounds a slowed wall-time advance down and pauses at the actual endpoint", async () => {
  const { transport, elapse, reads } = driveTransport();
  assert.deepEqual(transport.interval, { start: 0, end: 4 });
  assert.equal(transport.seconds, 0);
  assert.equal(transport.playing, false);
  await transport.play();
  elapse(1500);
  assert.equal(transport.tick(), true);
  assert.equal(transport.seconds, 1.5);

  transport.seek(0);
  transport.speed = 0.5;
  await transport.play();
  elapse(1500);
  transport.tick();
  assert.equal(transport.seconds, 0.7);
  elapse(20_000);
  transport.tick();
  assert.equal(transport.seconds, 4);
  assert.equal(transport.playing, false);
  assert.equal(reads.at(-1), 4);
});

void test("restarts at a review interval's beginning and resumes after a held frame", async () => {
  const { transport, elapse, reads } = driveTransport();
  transport.setInterval(1, 2);
  assert.equal(transport.seconds, 1);
  transport.seek(2);
  assert.equal(transport.playing, false);
  assert.equal(reads.at(-1), 2);
  await transport.play();
  assert.equal(transport.seconds, 1);
  const release = transport.freeze();
  elapse(9000);
  assert.equal(transport.playing, false);
  assert.equal(transport.tick(), false);
  release(true);
  await Promise.resolve();
  assert.equal(transport.playing, true);
  assert.equal(transport.seconds, 1);
});

void test("never starts transport that was paused when the frame was held", () => {
  const { transport } = driveTransport();
  transport.seek(1.5);
  const release = transport.freeze();
  release(true);
  assert.equal(transport.playing, false);
  assert.equal(transport.seconds, 1.5);
});

void test("leaves a held frame paused when the first release cancels resume", async () => {
  const { transport } = driveTransport();
  transport.seek(1.5);
  await transport.play();
  assert.equal(transport.playing, true);
  const release = transport.freeze();
  release(false);
  release(true);
  assert.equal(transport.playing, false);
  assert.equal(transport.seconds, 1.5);
});

void test("refuses an empty source interval, out-of-range seek and unknown speed", () => {
  assert.throws(() => new AutoMovieViewerTransport({
    place: () => {},
    available: { start: 2, end: 2 },
    fps: 10,
  }));
  const { transport, reads } = driveTransport();
  const before = [...reads];
  assert.throws(() => transport.seek(5));
  assert.throws(() => {
    transport.speed = 3;
  });
  assert.deepEqual(reads, before);
  assert.equal(transport.seconds, 0);
  assert.equal(transport.speed, 1);
});
