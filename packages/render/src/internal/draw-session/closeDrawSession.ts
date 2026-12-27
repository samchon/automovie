import type { IDrawSession } from "./IDrawSession";

/** Close the session's page. */
export async function closeDrawSession(session: IDrawSession): Promise<void> {
  // A frame can already have failed while a later pass still holds a transfer.
  await session.answered;
  await session.page.close();
}
