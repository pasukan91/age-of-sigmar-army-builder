export function normalizeEquipmentSelections(unit, selections = unit?.equipmentSelections) {
  return Object.fromEntries((unit?.equipmentOptions ?? []).map((group) => [group.id,
    selections?.[group.id] === null ? null : group.options.find((option) => option.id === selections?.[group.id])?.id ?? group.options[0]?.id,
  ]));
}

export function getEquipmentRequiredCount(unit, group) {
  return Math.max(1, Number(group.modelCount) || 1) * (unit?.reinforced ? 2 : 1);
}

export function normalizeEquipmentCounts(unit, counts = unit?.equipmentCounts) {
  const selections = normalizeEquipmentSelections(unit);
  return Object.fromEntries((unit?.equipmentOptions ?? []).map((group) => [group.id,
    Object.fromEntries(group.options.map((option) => [option.id, counts?.[group.id] != null
      ? Number.isFinite(Number(counts[group.id][option.id])) ? Math.max(0, Math.floor(Number(counts[group.id][option.id]))) : 0
      : selections[group.id] === option.id ? getEquipmentRequiredCount(unit, group) : 0])),
  ]));
}

export function getEquipmentSelections(unit, counts = normalizeEquipmentCounts(unit)) {
  return Object.fromEntries((unit?.equipmentOptions ?? []).map((group) => [group.id, group.options.find((option) => counts[group.id]?.[option.id] > 0)?.id ?? null]));
}

export function withDefaultEquipment(unit) {
  return unit?.equipmentOptions?.length ? { ...unit, equipmentSelections: normalizeEquipmentSelections(unit) } : unit;
}

export function getSelectedEquipment(unit) {
  if (!Object.hasOwn(unit ?? {}, "equipmentSelections") && !unit?.equipmentCounts) return [];
  const counts = normalizeEquipmentCounts(unit);
  return (unit.equipmentOptions ?? []).flatMap((group) => group.options.filter((option) => counts[group.id][option.id] > 0).map((option) => ({ ...option, count: counts[group.id][option.id] })));
}

function equippedProfiles(unit, field, baseField) {
  const profiles = unit?.[field] ?? [];
  if (!unit?.equipmentOptions?.length || (!Object.hasOwn(unit, "equipmentSelections") && !unit.equipmentCounts)) return profiles;
  const key = (item) => item.sourceId ?? item.id ?? item.name;
  const base = new Set(unit[baseField] ?? []);
  const optional = new Set(unit.equipmentOptions.flatMap((group) => group.options.flatMap((option) => (option[field] ?? []).map(key))));
  const selected = new Set(getSelectedEquipment(unit).flatMap((option) => (option[field] ?? []).map(key)));
  return profiles.filter((item) => base.has(key(item)) || !optional.has(key(item)) || selected.has(key(item)));
}

export const getUnitWeapons = (unit) => equippedProfiles(unit, "weapons", "baseWeaponIds");
export const getUnitAbilities = (unit) => equippedProfiles(unit, "abilities", "baseAbilityIds");
export function getUnitKeywords(unit) {
  return [...new Set([...(unit?.keywords ?? []), ...getSelectedEquipment(unit).flatMap((option) => option.keywords ?? [])])];
}
