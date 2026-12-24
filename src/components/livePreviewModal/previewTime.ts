export function nowIsoShort(): string {
  return new Date().toISOString().slice(11, 19);
}