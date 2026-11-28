import createId from "../utils/createId";
import { withDefaultEquipment } from "../utils/unitEquipment";
import { canAddRegiment } from "../utils/armyComposition";

export function createArmyList({
  name,
  faction,
  alliance,
  pointsLimit,
  armyOfRenown = null,
  battlepack = null,
  battleFormation = null,
}) {
  const now = Date.now();
  const requiredRegiments = (armyOfRenown?.requiredUnits ?? [])
    .map((unitId) => faction?.units?.find((unit) => unit.id === unitId))
    .filter(Boolean)
    .map((hero) => ({
      id: createId("regiment"),
      hero: {
        ...withDefaultEquipment(hero),
        instanceId: createId("hero"),
      },
      units: [],
      requiredByArmyOfRenown: true,
    }));

  return {
    id: createId("list"),

    name,

    alliance,

    faction,

    pointsLimit,

    armyOfRenown,

    battlepack,

    battleFormation,

    battleplan: null,

    spellLore: null,

    prayerLore: null,

    manifestationLore: null,

    battleTactics: [],

    terrain: null,

    regiments: requiredRegiments,
    generalRegimentId: null,

    regimentsOfRenown: [],

    auxiliaries: [],

    createdAt: now,

    updatedAt: now,
  };
}

export function addRegiment(list, hero) {

    if (!canAddRegiment(list)) {
        return list;
    }

    return {

        ...list,

        regiments: [

            ...list.regiments,

            {
                id: createId("regiment"),

                hero,

                units: []
            }

        ],

        updatedAt: Date.now()

    };

}
