/**
 * Where the new site's pages are.
 *
 * It is being tested under /temp. When it takes over, `ROOT` becomes "" and
 * the folders move up one; nothing else names the address.
 */
const ROOT = "/temp";

export const WORK = ROOT || "/";
export const CRAFT = `${ROOT}/craft`;
export const ABOUT = `${ROOT}/about`;
export const studyAt = (slug: string) => `${ROOT}/work/${slug}`;
export const isStudy = (path: string) => path.startsWith(`${ROOT}/work/`);

/** The game, where it is played. Its own project, put up from its own `main`. */
export const HOOPS = "https://game-hoops.vercel.app";

export const SUTURO = "https://suturo.vercel.app";
