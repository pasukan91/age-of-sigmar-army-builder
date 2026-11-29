export function isSupportedBattlepack(list) {
  const pack = list?.battlepack;
  if (!pack) return true;
  return /2026[-– ]27|2026-27/.test(`${pack.id ?? ""} ${pack.name ?? ""}`);
}
export const unsupportedBattlepackMessage = "Esta temporada todavía no está implementada. Las reglas y tácticas disponibles corresponden a General's Handbook 2026-27.";
