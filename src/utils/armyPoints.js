import { getSelectedEquipment } from "./unitEquipment.js";

function getNumericPoints(item) {
  const points = Number(item?.points);

  return Number.isFinite(points) ? points : 0;
}

function getEnhancementPoints(unit) {
  if (!unit) {
    return 0;
  }

  const specialEnhancementPoints = Object.values(unit.specialEnhancements ?? {})
    .reduce((total, enhancement) => total + getNumericPoints(enhancement), 0);

  return (
    getNumericPoints(unit.heroicTrait) +
    getNumericPoints(unit.monstrousTrait) +
    getNumericPoints(unit.artefact) +
    getNumericPoints(unit.allConsumingObsession) +
    getNumericPoints(unit.moulderMutation) +
    getNumericPoints(unit.mortisanRefinement) +
    getNumericPoints(unit.originOfTerrifyingFolkTale) +
    getNumericPoints(unit.visionOfFate) +
    getNumericPoints(unit.specialKnickKnack) +
    getNumericPoints(unit.flawlessManoeuvre) +
    getNumericPoints(unit.plaguefathersPox) +
    getNumericPoints(unit.decorationForValour) +
    getNumericPoints(unit.ironweldInnovation) +
    getNumericPoints(unit.accursedDevice) +
    getNumericPoints(unit.brazenMutation) +
    getNumericPoints(unit.brandOfDarkGod) +
    getNumericPoints(unit.ensorcelledBanner) +
    getNumericPoints(unit.boonOfShadow) +
    getNumericPoints(unit.aqshyEnhancement) +
    specialEnhancementPoints
  );
}

export function getUnitPoints(unit) {
  if (!unit) {
    return 0;
  }

  const basePoints = getNumericPoints(unit);
  const multiplier = unit.reinforced ? 2 : 1;

  return (
    basePoints * multiplier +
    getSelectedEquipment(unit).reduce((total, option) => total + getNumericPoints(option) * (option.count ?? 1), 0) +
    getEnhancementPoints(unit)
  );
}

function getRegimentPoints(regiment) {
  if (!regiment) {
    return 0;
  }

  const heroPoints =
    getUnitPoints(regiment.hero);

  const unitsPoints = Array.isArray(regiment.units)
    ? regiment.units.reduce(
        (total, unit) => total + getUnitPoints(unit),
        0
      )
    : 0;

  return heroPoints + unitsPoints;
}

export function calculateArmyPoints(list) {
  if (!list) {
    return 0;
  }

  const regimentsPoints = Array.isArray(list.regiments)
    ? list.regiments.reduce(
        (total, regiment) =>
          total + getRegimentPoints(regiment),
        0
      )
    : 0;

  const armyOptionsPoints =
    getNumericPoints(list.battleFormation) +
    getNumericPoints(list.spellLore) +
    getNumericPoints(list.prayerLore) +
    getNumericPoints(list.manifestationLore) +
    getNumericPoints(list.terrain);

  const renownPoints = Array.isArray(list.regimentsOfRenown)
    ? list.regimentsOfRenown.reduce(
        (total, regiment) => total + getNumericPoints(regiment),
        0
      )
    : 0;

  const auxiliaries = Array.isArray(list.auxiliaries) ? list.auxiliaries : [];
  const auxiliaryPoints = auxiliaries.reduce(
    (total, unit, index) => total + getUnitPoints(unit) + index * 20,
    0
  );

  return regimentsPoints + armyOptionsPoints + renownPoints + auxiliaryPoints;
}

export function hasExceededPointsLimit(list) {
  if (!list) {
    return false;
  }

  const limit = Number(list.pointsLimit);

  if (!Number.isFinite(limit) || limit <= 0) {
    return false;
  }

  return calculateArmyPoints(list) > limit;
}
