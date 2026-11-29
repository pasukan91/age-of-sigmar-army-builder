import { getGeneralRegimentId } from "./armyComposition.js";

export function removeRegimentLeader(list, regimentId, emptyRegiment = false) {
  const regiment = list.regiments.find(item => item.id === regimentId);
  if (!regiment) return list;
  const required = regiment.requiredByArmyOfRenown || (list.armyOfRenown?.requiredUnits ?? []).includes(regiment.hero?.id) || (list.armyOfRenown?.requiredUnitGroups ?? []).flat().includes(regiment.hero?.id);
  if (required) throw new Error("Este líder es obligatorio en el ejército de renombre y no se puede eliminar.");
  return { ...list, generalRegimentId: getGeneralRegimentId(list) === regimentId ? null : getGeneralRegimentId(list), regiments: list.regiments.map(item => item.id === regimentId ? { ...item, hero: null, units: emptyRegiment ? [] : item.units } : item) };
}
