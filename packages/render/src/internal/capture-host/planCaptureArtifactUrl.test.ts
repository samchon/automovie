import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planCaptureArtifactUrl } from "./planCaptureArtifactUrl";

describe("planCaptureArtifactUrl", (): void => {
  test("sets every parameter over the page's own and drops autoplay", (): void => {
    assert.equal(
      planCaptureArtifactUrl("http://127.0.0.1:8080/review.html?shot=a&play=1&keep=yes", { shot: "b", capture: "1" }),
      "http://127.0.0.1:8080/review.html?shot=b&keep=yes&capture=1",
    );
  });

  test("accepts every loopback host name", (): void => {
    for (const host of ["localhost", "[::1]", "127.0.0.1"])
      assert.equal(planCaptureArtifactUrl(`http://${host}/`, {}), `http://${host}/`);
  });

  test("refuses a remote host or a non-HTTP scheme", (): void => {
    for (const url of ["http://example.com/", "https://localhost/", "file:///review.html", "http://127.0.0.2/"])
      assert.throws(() => planCaptureArtifactUrl(url, {}), /^Error: Capture requires a local HTTP review page$/);
  });
});
