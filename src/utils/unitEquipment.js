export function normalizeEquipmentSelections(unit, selections = unit?.equipmentSelections) {
  return Object.fromEntries((unit?.equipmentOptions ?? []).map((group) => [group.id,
    selections?.[group.id] === null ? null : group.options.find((option) => option.id === selections?.[group.id])?.id ?? group.options[0]?.id,
  ]));
}

export function withDefaultEquipment(unit) {
  return unit?.equipmentOptions?.length ? { ...unit, equipmentSelections: normalizeEquipmentSelections(unit) } : unit;
}

export function getSelectedEquipment(unit) {
  if (!Object.hasOwn(unit ?? {}, "equipmentSelections")) return [];
  const selections = normalizeEquipmentSelections(unit);
  return (unit.equipmentOptions ?? []).flatMap((group) => group.options.filter((option) => option.id === selections[group.id]));
}

function equippedProfiles(unit, field, baseField) {
  const profiles = unit?.[field] ?? [];
  if (!unit?.equipmentOptions?.length || !Object.hasOwn(unit, "equipmentSelections")) return profiles;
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
