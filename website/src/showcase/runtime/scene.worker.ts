import { prepare, type IPreparedScene } from "./prepare";
import type { Reply, Request } from "./types";

function send(reply: Reply): void {
  self.postMessage(reply);
}

/** Each selected subject owns one worker and one session for its entire run. */
function listen(): void {
  let scene: IPreparedScene | undefined;
  self.onmessage = ({ data }: MessageEvent<Request>): void => {
    try {
      switch (data.type) {
        case "open":
          scene = prepare(data.id, data.recipe, (message) => send({ type: "progress", message }));
          send({ type: "opened", data: scene.data });
          return;
        case "loads":
          if (scene === undefined) throw new Error("Open the scene before reading loads.");
          send({ type: "loads", data: scene.readLoads(data.second) });
          return;
        case "close":
          scene?.close();
          self.close();
          return;
      }
    } catch (error) {
      send({ type: "error", message: error instanceof Error ? error.message : String(error) });
    }
  };
}

listen();
