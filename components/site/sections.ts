/**
 * Where the new site's pages are.
 *
 * It is being tested under /temp. When it takes over, `ROOT` becomes "" and
 * the folders move up one; nothing else names the address.
 */
const ROOT = "/temp";

export const WORK = ROOT || "/";
export const studyAt = (slug: string) => `${ROOT}/work/${slug}`;
export const isStudy = (path: string) => path.startsWith(`${ROOT}/work/`);
