import { normalizeEquipmentSelections } from "./unitEquipment.js";

export const UNIT_ENHANCEMENT_FIELDS = [
  "artefact", "heroicTrait", "monstrousTrait", "allConsumingObsession",
  "moulderMutation", "mortisanRefinement", "originOfTerrifyingFolkTale",
  "visionOfFate", "specialKnickKnack", "flawlessManoeuvre", "plaguefathersPox",
  "decorationForValour", "ironweldInnovation", "accursedDevice", "brazenMutation",
  "brandOfDarkGod", "ensorcelledBanner", "boonOfShadow", "aqshyEnhancement",
];

export function getUnitEnhancements(unit) {
  const seen = new Set();
  return [
    ...UNIT_ENHANCEMENT_FIELDS.map((field) => unit?.[field]),
    ...Object.values(unit?.specialEnhancements ?? {}),
  ].filter((enhancement) => {
    if (!enhancement) return false;
    const key = enhancement.sourceId ?? enhancement.id ?? enhancement.name;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getUnitModelCount(unit) {
  return Number(unit?.configuredModels) || (Number(unit?.details?.models) || 1) * (unit?.reinforced ? 2 : 1);
}

export function getUnitLoadoutKey(unit) {
  return JSON.stringify([
    unit?.sourceId ?? unit?.id ?? unit?.name,
    Boolean(unit?.reinforced), getUnitModelCount(unit),
    UNIT_ENHANCEMENT_FIELDS.map((field) => unit?.[field]?.sourceId ?? unit?.[field]?.id ?? unit?.[field]?.name ?? null),
    Object.entries(unit?.specialEnhancements ?? {}).filter(([, item]) => item).map(([category, item]) => [category, item.sourceId ?? item.id ?? item.name]).sort(([a], [b]) => a.localeCompare(b)),
    Object.entries(normalizeEquipmentSelections(unit)).sort(([a], [b]) => a.localeCompare(b)),
  ]);
}
