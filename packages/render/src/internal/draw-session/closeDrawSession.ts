import type { IDrawSession } from "./IDrawSession";

/** Close the session's page. */
export async function closeDrawSession(session: IDrawSession): Promise<void> {
  await session.page.close();
}
