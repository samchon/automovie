import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieRecoveryPhoto } from "../../index";
import { AutoMovieRecoveryPhotoSession, PhotoDetector } from "../index";

it("loads both SDK entries and closes an unused session outside the browser", () => {
  assert.equal(AutoMovieRecoveryPhoto.PhotoDetector, PhotoDetector);
  assert.equal(AutoMovieRecoveryPhoto.AutoMovieRecoveryPhotoSession, AutoMovieRecoveryPhotoSession);
  const session = new AutoMovieRecoveryPhoto.AutoMovieRecoveryPhotoSession();
  session.close();
});
