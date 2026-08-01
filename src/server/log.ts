/** Minimal structured log floor — never log secrets, roles, or secret words. */
export function logWarn(area: string, code: string, detail?: string) {
  const suffix = detail ? ` detail=${detail}` : "";
  console.warn(`[hh] level=warn area=${area} code=${code}${suffix}`);
}

export function logError(area: string, code: string, detail?: string) {
  const suffix = detail ? ` detail=${detail}` : "";
  console.error(`[hh] level=error area=${area} code=${code}${suffix}`);
}
