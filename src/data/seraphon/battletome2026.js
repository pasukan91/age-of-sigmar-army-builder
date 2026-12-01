import battletome from "./battletome2026.json";

// The supplied battletome supersedes the older SigDex faction pack. Seasonal
// rules and universal manifestation lores remain sourced from the catalogue.
export function applySeraphonBattletome2026(faction) {
  if (faction.id !== "seraphon") return faction;
  const seasonal = (items) => (items ?? []).filter((item) =>
    /aqshy/i.test([item.name, item.groupName, item.sourcePublication, item.source].join(" "))
  );
  return {
    ...faction,
    image: "/images/factions/seraphon-2026.webp",
    catalogueSource: battletome.metadata,
    greatPlanStages: battletome.greatPlanStages,
    battleTraits: battletome.battleTraits,
    battleTraitRules: battletome.battleTraitRules,
    battleFormations: battletome.battleFormations,
    heroicTraits: [...battletome.heroicTraits, ...seasonal(faction.heroicTraits)],
    artefacts: [...battletome.artefacts, ...seasonal(faction.artefacts)],
    spellLores: [...battletome.spellLores, ...(faction.spellLores ?? []).filter((lore) => !battletome.spellLores.some((current) => current.id === lore.id))],
    prayerLores: [...battletome.prayerLores, ...seasonal(faction.prayerLores)],
    terrain: battletome.factionTerrain,
    units: battletome.units,
  };
}
