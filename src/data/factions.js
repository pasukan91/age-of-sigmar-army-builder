import orrukWarclans from "./orrukWarclans";
import hedonites from "./hedonites";
import skaven from "./skaven";
import ogors from "./ogors";
import sylvaneth from "./sylvaneth";
import gloomspite from "./gloomspite";
import cities from "./cities";
import tzeentch from "./tzeentch";
import ossiarch from "./ossiarch";
import soulblight from "./soulblight";
import hashut from "./hashut";
import khorne from "./khorne";
import slaves from "./slaves";
import nurgle from "./nurgle";
import lumineth from "./lumineth";
import daughters from "./daughters";
import armiesOfRenownByFaction from "./rulesOfRenownArmies";
import { normalizeFaction } from "./normalizeFaction";
import { applyAosCommunityFactionData } from "./applyAosCommunityFactionData";
import { applyOctober2026Balance } from "./applyOctober2026Balance";
import sigdexCatalogue from "./sigdexAllFactions.generated.json";
import { applySeraphonBattletome2026 } from "./seraphon/battletome2026";
import {
  flesheater,
  idoneth,
  kharadron,
  nighthaunt,
  stormcast,
  universalManifestationLores,
  universalManifestations,
} from "./additionalBattletomeFactions";

const [kruleboyz, ironjawz] = orrukWarclans.armyTypes;

const localFactions = [
  kruleboyz,
  ironjawz,
  hedonites,
  skaven,
  ogors,
  sylvaneth,
  gloomspite,
  cities,
  tzeentch,
  ossiarch,
  soulblight,
  hashut,
  khorne,
  slaves,
  nurgle,
  lumineth,
  daughters,

  // ORDEN
  stormcast,
  idoneth,
  {
    id: "seraphon",
    alliance: "order",
    name: "Seraphon",
  },
  {
    id: "fyreslayers",
    alliance: "order",
    name: "Fyreslayers",
  },
  kharadron,

  // MUERTE
  nighthaunt,
  flesheater,

  // CAOS
  // DESTRUCCIÓN
  {
    id: "behemat",
    alliance: "destruction",
    name: "Sons of Behemat",
  },
];
for (const source of sigdexCatalogue.factions) {
  if (!localFactions.some((faction) => faction.id === source.id)) localFactions.push(source);
}
const currentUniversalLores = sigdexCatalogue.universalManifestationLores ?? universalManifestationLores;
const currentUniversalManifestations = sigdexCatalogue.universalManifestationLores
  ? currentUniversalLores.flatMap((lore) => lore.manifestations)
  : universalManifestations;
const factions = localFactions.map((localFaction) => {
  const current = applyAosCommunityFactionData(localFaction);
  const faction = applyOctober2026Balance(current);
  const mergeUnique = (items) => [
    ...new Map(items.map((item) => [item?.sourceId ?? item?.id ?? item?.name, item])).values(),
  ];
  const withUniversalManifestations = (rules = {}) => ({
    ...rules,
    manifestations: mergeUnique([
      ...(rules.manifestations ?? []),
      ...currentUniversalManifestations,
    ]),
    manifestationLores: mergeUnique([
      ...(rules.manifestationLores ?? []),
      ...currentUniversalLores,
    ]),
  });
  const addedArmies = (
    faction.catalogueDataVersion
      ? []
      : armiesOfRenownByFaction[faction.id] ?? []
  ).map(
    ({ unitFilter, ...renownArmy }) => ({
      ...renownArmy,
      rules: {
        ...renownArmy.rules,
        units: unitFilter
          ? (faction.units ?? []).filter(unitFilter)
          : (faction.units ?? []),
      },
    })
  );

  const armiesByName = new Map();
  [...addedArmies, ...(faction.armiesOfRenown ?? [])].forEach((army) => {
    armiesByName.set(String(army.name ?? army.id).toLowerCase(), {
      ...army,
      rules: faction.catalogueDataVersion
        ? army.rules
        : withUniversalManifestations(army.rules),
    });
  });

  return applySeraphonBattletome2026(normalizeFaction({
    ...withUniversalManifestations(faction),
    armiesOfRenown: [...armiesByName.values()],
  }));
});

/* The Hobgrot Slittaboss has the shared "Any Monster" Orruk option. Keep the
   Ironjawz pool available to Kruleboyz regiment rules only; the inverse made
   ordinary Ironjawz leaders incorrectly offer every Kruleboyz Infantry unit. */
const kruleboyzFaction = factions.find((faction) => faction.id === "kruleboyz");
const ironjawzFaction = factions.find((faction) => faction.id === "ironjawz");
if (kruleboyzFaction && ironjawzFaction) {
  kruleboyzFaction.regimentAllies = ironjawzFaction.units;
}

export const catalogueGeneratedAt = sigdexCatalogue.metadata.generatedAt;
export default factions;
