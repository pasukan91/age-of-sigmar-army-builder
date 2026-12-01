import { isSupportedBattlepack, unsupportedBattlepackMessage } from "./battlepack.js";
import { calculateArmyPoints } from "./armyPoints.js";
import { normalizeEquipmentCounts, getEquipmentRequiredCount } from "./unitEquipment.js";
import {
  canUnitLeadRegiment,
  countsTowardRegimentLimit,
  getRegimentCompositionErrors,
} from "./regimentRules.js";
import {
  getRegimentUnitLimit,
  getGeneralRegimentId,
  MAX_REGIMENTS_OF_RENOWN,
  MAX_REGIMENTS_PER_ARMY,
} from "./armyComposition.js";
import {
  ARTEFACTS_OF_POWER,
  HEROIC_TRAITS,
  canUnitTakeEnhancementCategory,
  hasAuthoritativeEnhancementEligibility,
} from "./enhancementRules.js";

const ENHANCEMENT_FIELDS = [
  "artefact",
  "heroicTrait",
  "monstrousTrait",
  "allConsumingObsession",
  "moulderMutation",
  "mortisanRefinement",
  "originOfTerrifyingFolkTale",
  "visionOfFate",
  "specialKnickKnack",
  "flawlessManoeuvre",
  "plaguefathersPox",
  "decorationForValour",
  "ironweldInnovation",
  "accursedDevice",
  "brazenMutation",
  "brandOfDarkGod",
  "ensorcelledBanner",
  "boonOfShadow",
  "aqshyEnhancement",
];

function issue(id, severity, title, message, section, targetId = null) {
  return { id, severity, title, message, section, targetId };
}

function isUnique(unit) {
  return unit?.rules?.unique === true || (unit?.keywords ?? []).some(
    (keyword) => String(keyword).trim().toLowerCase() === "unique"
  );
}

function getArmyUnits(list) {
  const regimentUnits = (list?.regiments ?? []).flatMap((regiment) => [
    { unit: regiment.hero, regiment },
    ...(regiment.units ?? []).map((unit) => ({ unit, regiment })),
  ]).filter(({ unit }) => Boolean(unit));

  const auxiliaryRegiment = { id: "auxiliaries" };
  const auxiliaryUnits = (list?.auxiliaries ?? []).map((unit) => ({
    unit,
    regiment: auxiliaryRegiment,
  }));

  return [...regimentUnits, ...auxiliaryUnits];
}

export function validateArmyList(list) {
  if (!list) {
    return { issues: [], errors: [], warnings: [], isValid: false };
  }

  const issues = [];
  if (!isSupportedBattlepack(list)) issues.push(issue("unsupported-battlepack", "error", "Temporada no disponible", unsupportedBattlepackMessage, "list"));
  const regiments = list.regiments ?? [];
  const effectiveFaction = {
    ...(list.faction ?? {}),
    ...(list.armyOfRenown?.rules ?? {}),
  };
  const currentPoints = calculateArmyPoints(list);
  const pointsLimit = Number(list.pointsLimit ?? list.points) || 0;

  if (pointsLimit > 0 && currentPoints > pointsLimit) {
    issues.push(issue(
      "points-limit",
      "error",
      "Límite de puntos superado",
      `La lista tiene ${currentPoints} puntos y el límite es ${pointsLimit}.`,
      "list",
      "army-summary"
    ));
  }

  if (
    regiments.length === 0 &&
    (list.regimentsOfRenown ?? []).length === 0 &&
    (list.auxiliaries ?? []).length === 0
  ) {
    issues.push(issue(
      "empty-army",
      "error",
      "El ejército está vacío",
      "Añade al menos un regimiento o un Regimiento de Renombre.",
      "regiments",
      "regiments-section"
    ));
  }

  if (regiments.length > MAX_REGIMENTS_PER_ARMY) {
    issues.push(issue(
      "regiment-limit",
      "error",
      "Demasiados regimientos",
      `El ejército incluye ${regiments.length} regimientos y el máximo es ${MAX_REGIMENTS_PER_ARMY}.`,
      "regiments",
      "regiments-section"
    ));
  }

  if ((list.regimentsOfRenown ?? []).length > MAX_REGIMENTS_OF_RENOWN) {
    issues.push(issue(
      "regiment-of-renown-limit",
      "error",
      "Demasiados Regimientos de Renombre",
      "Solo puedes incluir 1 Regimiento de Renombre en el ejército.",
      "list"
    ));
  }

  if (list.armyOfRenown?.excludesRegimentsOfRenown && (list.regimentsOfRenown ?? []).length > 0) {
    issues.push(issue(
      "regiment-of-renown-forbidden",
      "error",
      "Regimiento de Renombre no permitido",
      `${list.armyOfRenown.name} no puede incluir Regimientos de Renombre.`,
      "regiments",
      "regiments-section"
    ));
  }

  (list.regimentsOfRenown ?? []).forEach((regiment) => {
    if (
      !Array.isArray(regiment.eligibleFactionIds) ||
      regiment.eligibleFactionIds.includes(list.faction?.id)
    ) {
      return;
    }

    issues.push(issue(
      `ineligible-regiment-of-renown-${regiment.id}`,
      "error",
      "Regimiento de Renombre no disponible",
      `${regiment.name} ya no puede incluirse en ${list.faction?.name ?? "esta facción"}.`,
      "regiments",
      "regiments-section"
    ));
  });

  if ((effectiveFaction.battleFormations ?? []).length > 0 && !list.battleFormation) {
    issues.push(issue(
      "missing-formation",
      "error",
      "Falta la formación de batalla",
      "Selecciona una formación para completar la composición del ejército.",
      "list",
      "battle-formation-option"
    ));
  }

  [
    ["spellLore", "spellLores", "Saber de hechizos"],
    ["prayerLore", "prayerLores", "Saber de plegarias"],
    ["manifestationLore", "manifestationLores", "Saber de manifestaciones"],
  ].forEach(([property, collection, label]) => {
    if (list[property] && !(effectiveFaction[collection] ?? []).some((lore) => lore.id === list[property].id)) {
      issues.push(issue(`ineligible-${property}`, "error", `${label} no disponible`, `El saber seleccionado no pertenece a este ejército. Elige una opción de su lista actual.`, "list", `${property}-option`));
    }
    if ((effectiveFaction[collection] ?? []).length > 0 && !list[property]) {
      issues.push(issue(
        `missing-${property}`,
        "warning",
        `${label} sin seleccionar`,
        `Puedes escoger un ${label.toLowerCase()} antes de jugar.`,
        "list",
        `${property}-option`
      ));
    }
  });

  const generalId = getGeneralRegimentId(list);
  if (!regiments.some((regiment) => regiment.id === generalId && regiment.hero)) {
    issues.push(issue("missing-general", "error", "Falta el general", "Selecciona como GENERAL a un héroe que lidere un regimiento.", "regiments", "regiments-section"));
  }
  const tactics = Array.isArray(list.battleTactics) ? list.battleTactics : list.battleTactics ? [list.battleTactics] : [];
  if (tactics.length === 0) issues.push(issue("missing-battle-tactics", "error", "Faltan las tácticas de batalla", "Selecciona tus cartas de tácticas de batalla.", "list", "battle-tactics-option"));
  if (tactics.length > 2) issues.push(issue("battle-tactics-limit", "error", "Demasiadas tácticas", "Solo puedes seleccionar dos cartas de tácticas de batalla.", "list", "battle-tactics-option"));

  regiments.forEach((regiment, regimentIndex) => {
    const targetId = `regiment-${regiment.id}`;
    const regimentLabel = regiment.hero?.name ?? `Regimiento ${regimentIndex + 1}`;
    const limit = getRegimentUnitLimit(regimentIndex, list);
    const slotCount = (regiment.units ?? []).filter(countsTowardRegimentLimit).length;

    if (!regiment.hero) {
      issues.push(issue(
        `missing-leader-${regiment.id}`,
        "error",
        "Regimiento sin líder",
        `El regimiento ${regimentIndex + 1} necesita un héroe que lo lidere.`,
        "regiments",
        targetId
      ));
    } else if (!canUnitLeadRegiment(list, regiment.hero, regiment.hero.instanceId)) {
      issues.push(issue(
        `invalid-leader-${regiment.id}`,
        "error",
        "Líder de regimiento no válido",
        `${regiment.hero.name} ya no puede liderar este regimiento.`,
        "regiments",
        targetId
      ));
    }

    if (slotCount > limit) {
      issues.push(issue(
        `slots-${regiment.id}`,
        "error",
        "Demasiadas unidades en el regimiento",
        `${regimentLabel} ocupa ${slotCount} plazas y su máximo es ${limit}.`,
        "regiments",
        targetId
      ));
    }

    [regiment.hero, ...(regiment.units ?? [])].filter(Boolean).forEach((unit) => {
      if (unit.reinforced && unit.rules?.canBeReinforced === false) {
        issues.push(issue(
          `reinforced-${unit.instanceId ?? unit.id}`,
          "error",
          "Refuerzo no permitido",
          `${unit.name} no se puede reforzar.`,
          "regiments",
          targetId
        ));
      }
    });
  });

  (list.auxiliaries ?? []).forEach((unit) => {
    if (unit.reinforced && unit.rules?.canBeReinforced === false) {
      issues.push(issue(
        `reinforced-${unit.instanceId ?? unit.id}`,
        "error",
        "Refuerzo no permitido",
        `${unit.name} no se puede reforzar.`,
        "regiments",
        "auxiliaries-section"
      ));
    }
  });

  getRegimentCompositionErrors(list).forEach((error) => {
    issues.push(issue(
      `composition-${error.regimentId}-${error.role}`,
      "error",
      "Composición de regimiento ilegal",
      error.message,
      "regiments",
      `regiment-${error.regimentId}`
    ));
  });

  const uniqueUnits = new Map();
  const armyUnits = getArmyUnits(list);
  const dependentNames = new Set(armyUnits.map(({ unit }) => unit.details?.requiredArmyHero).filter(Boolean));
  for (const requiredHero of dependentNames) {
    const dependents = armyUnits.filter(({ unit }) => unit.details?.requiredArmyHero === requiredHero);
    const heroes = armyUnits.filter(({ unit }) => unit.name === requiredHero);
    if (dependents.length > heroes.length) issues.push(issue(
      `undersize-${requiredHero}`, "error", "Falta el héroe requerido",
      `Solo puedes incluir 1 ${dependents[0].unit.name} por cada ${requiredHero} en tu ejército.`, "regiments"
    ));
  }
  const stages = list.faction?.greatPlanStages;
  if (stages?.length && !list.armyOfRenown) {
    const selected = list.greatPlanStages ?? [];
    const ids = new Set(selected.map((stage) => stage.id));
    if (selected.length !== 3 || ids.size !== 3 || selected.some((stage) => !stages.some((option) => option.id === stage.id))) {
      issues.push(issue("great-plan-stages", "error", "Gran Plan incompleto", "Elige 3 etapas diferentes del Gran Plan.", "list"));
    }
  }
  getArmyUnits(list).forEach(({ unit, regiment }) => {
    if (unit.source === "Legends") issues.push(issue(`legends-${unit.instanceId ?? unit.id}`, "error", "Unidad Legends", `${unit.name} es Legends y no está permitido en este battlepack de juego equilibrado.`, "regiments", `regiment-${regiment.id}`));
    const counts = normalizeEquipmentCounts(unit);
    for (const group of unit.equipmentOptions ?? []) {
      const count = Object.values(counts[group.id]).reduce((total, value) => total + value, 0);
      const required = getEquipmentRequiredCount(unit, group);
      if (count !== required) issues.push(issue(
        `equipment-${unit.instanceId ?? unit.id}-${group.id}`, "error", count === 0 ? "Equipo sin seleccionar" : "Cantidad de equipo no válida",
        `${unit.name}: ${group.name} requiere ${required} ${required === 1 ? "selección" : "selecciones"}; hay ${count}.`, "regiments",
        regiment.id === "auxiliaries" ? "auxiliaries-section" : `regiment-${regiment.id}`
      ));
      for (const option of group.options) {
        if (!option.maxPerModels) continue;
        const maximum = Math.floor(required / option.maxPerModels);
        if (counts[group.id][option.id] > maximum) issues.push(issue(
          `equipment-limit-${unit.instanceId ?? unit.id}-${option.id}`, "error", "Límite de arma excedido",
          `${unit.name}: ${option.name} permite 1 por cada ${option.maxPerModels} miniaturas (máximo ${maximum}).`, "regiments",
          regiment.id === "auxiliaries" ? "auxiliaries-section" : `regiment-${regiment.id}`
        ));
      }
    }
    if (!isUnique(unit)) return;
    const entries = uniqueUnits.get(unit.id) ?? [];
    entries.push(regiment.id);
    uniqueUnits.set(unit.id, entries);
  });
  uniqueUnits.forEach((regimentIds, unitId) => {
    if (regimentIds.length < 2) return;
    const unitName = list.faction?.units?.find((unit) => unit.id === unitId)?.name ?? unitId;
    issues.push(issue(
      `duplicate-unique-${unitId}`,
      "error",
      "Unidad única repetida",
      `${unitName} aparece ${regimentIds.length} veces en el ejército.`,
      "regiments",
      `regiment-${regimentIds[0]}`
    ));
  });

  const enhancements = new Map();
  getArmyUnits(list).forEach(({ unit, regiment }) => {
    ENHANCEMENT_FIELDS.forEach((field) => {
      const enhancement = unit[field];
      if (!enhancement?.id) return;
      const key = `${field}:${enhancement.id}`;
      const entries = enhancements.get(key) ?? [];
      entries.push({ unit, regiment, enhancement });
      enhancements.set(key, entries);
    });
    Object.entries(unit.specialEnhancements ?? {}).forEach(([category, enhancement]) => {
      if (!enhancement?.id) return;
      const key = `special:${category}:${enhancement.id}`;
      const entries = enhancements.get(key) ?? [];
      entries.push({ unit, regiment, enhancement });
      enhancements.set(key, entries);
    });
  });
  enhancements.forEach((entries, key) => {
    if (entries.length < 2) return;
    issues.push(issue(
      `duplicate-enhancement-${key}`,
      "error",
      "Mejora repetida",
      `${entries[0].enhancement.name} está asignada a más de una unidad.`,
      "regiments",
      `regiment-${entries[0].regiment.id}`
    ));
  });

  getArmyUnits(list).forEach(({ unit, regiment }) => {
    if (!hasAuthoritativeEnhancementEligibility(unit)) return;
    const selections = [
      [HEROIC_TRAITS, unit.heroicTrait],
      [ARTEFACTS_OF_POWER, unit.artefact],
      ...Object.entries(unit.specialEnhancements ?? {}),
    ];
    selections.forEach(([category, enhancement]) => {
      if (!enhancement || canUnitTakeEnhancementCategory(unit, category)) return;
      issues.push(issue(
        `ineligible-enhancement-${unit.instanceId ?? unit.id}-${category}`,
        "error",
        "Mejora no permitida",
        `${unit.name} no puede recibir una mejora de ${category} según SigDex.`,
        "regiments",
        `regiment-${regiment.id}`
      ));
    });
  });

  (list.armyOfRenown?.requiredUnits ?? []).forEach((unitId) => {
    const present = getArmyUnits(list).some(({ unit }) => unit.id === unitId);
    if (present) return;
    const unitName = list.faction?.units?.find((unit) => unit.id === unitId)?.name ?? unitId;
    issues.push(issue(
      `missing-required-${unitId}`,
      "error",
      "Falta una unidad obligatoria",
      `${unitName} es obligatoria en ${list.armyOfRenown.name}.`,
      "regiments",
      "regiments-section"
    ));
  });

  (list.armyOfRenown?.requiredUnitGroups ?? []).forEach((unitIds, index) => {
    const present = getArmyUnits(list).some(({ unit }) => unitIds.includes(unit.id));
    if (present) return;
    const names = unitIds.map((unitId) =>
      effectiveFaction.units?.find((unit) => unit.id === unitId)?.name ?? unitId
    );
    issues.push(issue(
      `missing-required-group-${index}`,
      "error",
      "Falta una unidad obligatoria",
      `Debes incluir una de estas unidades en ${list.armyOfRenown.name}: ${names.join(" o ")}.`,
      "regiments",
      "regiments-section"
    ));
  });

  (list.armyOfRenown?.requiredGeneralUnitGroups ?? []).forEach((unitIds, index) => {
    if (unitIds.includes(regiments.find((regiment) => regiment.id === generalId)?.hero?.id)) return;
    const names = unitIds.map((unitId) =>
      effectiveFaction.units?.find((unit) => unit.id === unitId)?.name ?? unitId
    );
    issues.push(issue(
      `missing-required-general-group-${index}`,
      "error",
      "General obligatorio",
      `El general de ${list.armyOfRenown.name} debe ser una de estas unidades: ${names.join(" o ")}.`,
      "regiments",
      "regiments-section"
    ));
  });

  const errors = issues.filter((item) => item.severity === "error");
  const warnings = issues.filter((item) => item.severity === "warning");

  return {
    issues,
    errors,
    warnings,
    isValid: errors.length === 0,
  };
}
