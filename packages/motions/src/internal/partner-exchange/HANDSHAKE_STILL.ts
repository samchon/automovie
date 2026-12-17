import { compileHandshakeDecline } from "./compileHandshakeDecline";

/** The refusing partner stays on the entered support. */
export const HANDSHAKE_STILL: ReturnType<typeof compileHandshakeDecline> = compileHandshakeDecline(
  {},
  0,
);
