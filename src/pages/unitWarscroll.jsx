import { getDisplayKeywords } from "../utils/displayKeywords";

import MainNav from "../components/MainNav";
import Accordion from "../components/Accordion";
import AbilityCard from "../components/AbilityCard";
import OfficialIcon from "../components/OfficialIcon";
import RuleCopyBlocks from "../components/RuleCopyBlocks";
import UnitArtwork from "../components/UnitArtwork";
import UnitDetails from "../components/UnitDetails";
import WardSave from "../components/WardSave";
import { groupAbilitiesByPhase } from "../utils/abilityFormatting";
import { getUnitEnhancements, getUnitModelCount } from "../utils/unitLoadout";
import { getUnitPoints } from "../utils/armyPoints";
import { getUnitWeapons, getUnitAbilities, getUnitKeywords, getSelectedEquipment } from "../utils/unitEquipment";
import { getEnhancementAbilities, getEnhancementTiming } from "../utils/enhancementTiming";

import "../styles/aos-app.css";

function UnitWarscroll({
  unit,
  onBack,
  onRules,
  onLists,
  onSettings,
  navActive = "reference",
}) {
  if (!unit) {
    return (
      <main className="aos-page aos-official-page aos-warscroll-page">
        <header className="aos-official-header">
          <button
            type="button"
            className="aos-icon-button"
            onClick={onBack}
            aria-label="Volver"
          >
            <OfficialIcon name="back" size={25} strokeWidth={2.5} />
          </button>

          <h1 className="aos-topbar__title">
            Warscroll
          </h1>

          <span aria-hidden="true" />
        </header>

        <div className="aos-warscroll-content">
          <p>
            No se ha seleccionado ninguna
            unidad.
          </p>
        </div>
        <MainNav active="reference" onReference={onRules ?? onBack} onStormForge={onLists ?? onBack} onProfile={onSettings ?? onBack} />
    </main>
    );
  }

  const displayedPoints = getUnitPoints(unit);
  const displayedModels = getUnitModelCount(unit);
  const enhancements = getUnitEnhancements(unit);
  const weapons = getUnitWeapons(unit);
  const abilities = getUnitAbilities(unit);
  const equipment = getSelectedEquipment(unit);
  const accordionPrefix = `storm-forge:warscroll:${unit.id ?? unit.name}`;

  return (
    <main className="aos-page aos-official-page aos-warscroll-page">
      <header className="aos-official-header">
        <button
          type="button"
          className="aos-icon-button"
          onClick={onBack}
          aria-label="Volver"
        >
          <OfficialIcon name="back" size={25} strokeWidth={2.5} />
        </button>

        <h1 className="aos-topbar__title">
          {unit.name}
        </h1>

        <span aria-hidden="true" />
      </header>

      <section className="aos-warscroll-hero">
        <UnitArtwork unit={unit} variant="warscroll" />
      </section>

      <section className="aos-profile-strip">
        <Stat
          label="Movimiento"
          value={unit.profile?.move}
        />

        <Stat
          label="Salud"
          value={unit.profile?.health}
        />

        <Stat
          label="Control"
          value={unit.profile?.control}
        />

        <Stat
          label="Salvación"
          value={unit.profile?.save}
          variant="save"
        />
      </section>

      <WardSave ward={unit.profile?.ward} />

      <div className="aos-warscroll-content">
        {!unit.equipmentCounts && !Object.hasOwn(unit, "equipmentSelections") && unit.equipmentOptions?.length > 0 && <Accordion title="Equipment Options" defaultOpen>
          {unit.equipmentOptions.map((group) => <section key={group.id}><strong>{group.modelName} · {group.name}</strong><p>Elige una opción de este grupo:</p><ul>{group.options.map((option) => <li key={option.id}>{option.name}{option.count > 1 ? ` ×${option.count}` : ""}</li>)}</ul></section>)}
        </Accordion>}
        <section className="aos-warscroll-meta">
          <div className="aos-warscroll-meta__identity">
            <h2 className="aos-warscroll-meta__name">
              {unit.name}
            </h2>

            <div className="aos-warscroll-meta__composition">
              <span>
                {displayedModels}{" "}
                {displayedModels === 1
                  ? "miniatura"
                  : "miniaturas"}
              </span>

              <span>
                Peana {unit.details?.baseSize ?? "—"}
              </span>

            </div>

            {unit.details?.notes && (
              <p className="aos-warscroll-meta__notes">
                {unit.details.notes}
              </p>
            )}

            {unit.source && (
              <p className="aos-warscroll-meta__notes">
                Fuente: {unit.source}
              </p>
            )}
          </div>

          <strong className="aos-warscroll-meta__points">
            {displayedPoints} pts
          </strong>
        </section>

        {hasWeaponProfile({ weapons }, "Ranged") && (
          <Accordion
            title="Ranged Weapons"
            storageKey={`${accordionPrefix}:ranged-weapons`}
            subtitle={
              getWeaponCount(
                { weapons },
                "Ranged"
              )
            }
          >
            <WeaponList
              weapons={weapons}
              type="Ranged"
            />
          </Accordion>
        )}

        <Accordion
          title="Melee Weapons"
          storageKey={`${accordionPrefix}:melee-weapons`}
          subtitle={getWeaponCount({ weapons }, "Melee")}
        >
          <WeaponList weapons={weapons} type="Melee" />
        </Accordion>

        <Accordion
          title="Abilities"
          storageKey={`${accordionPrefix}:abilities`}
          subtitle={
            `${abilities.length}`
          }
        >
          <AbilityList
            abilities={abilities}
            equipmentOptions={unit.equipmentOptions}
          />
        </Accordion>

        {equipment.length > 0 && <Accordion title="Selected Equipment" defaultOpen><ul>{equipment.map((option) => <li key={option.id}>{option.name}{option.count > 1 ? ` ×${option.count}` : ""}</li>)}</ul></Accordion>}
        {enhancements.length > 0 && <Accordion title="Equipped Enhancements" defaultOpen>
          <div className="aos-equipped-enhancements">
            {enhancements.map((enhancement) => {
              const abilities = getEnhancementAbilities(enhancement);
              return <section key={enhancement.sourceId ?? enhancement.id ?? enhancement.name}>
                <h3>{enhancement.name}</h3>
                {(abilities.length ? abilities : [{ ...enhancement, phase: getEnhancementTiming(enhancement) }]).map((ability, index) => <AbilityCard key={ability.id ?? index} ability={ability} variant="reference" />)}
              </section>;
            })}
          </div>
        </Accordion>}
        <Accordion title="Unit Details" storageKey={`${accordionPrefix}:details`}>
          <UnitDetails unit={unit} models={displayedModels} points={displayedPoints} />
        </Accordion>

        <Accordion title="Keywords" storageKey={`${accordionPrefix}:keywords`}>
          <div style={styles.keywordList}>
            {getDisplayKeywords(getUnitKeywords(unit)).map(
              (keyword) => (
                <span
                  key={keyword}
                  style={styles.keyword}
                >
                  {keyword}
                </span>
              )
            )}

            {(unit.keywords ?? [])
              .length === 0 && (
              <p>
                Sin palabras clave.
              </p>
            )}
          </div>
        </Accordion>

        {(unit.lore || unit.details?.lore) && (
          <Accordion title="Lore" storageKey={`${accordionPrefix}:lore`}>
            <RuleCopyBlocks lore={unit.lore ?? unit.details?.lore} />
          </Accordion>
        )}
      </div>
      <MainNav active={navActive} onReference={onRules ?? onBack} onStormForge={onLists ?? onBack} onProfile={onSettings ?? onBack} />
    </main>
  );
}

function Stat({
  label,
  value,
  variant,
}) {
  return (
    <div
      className={
        variant === "save"
          ? "aos-stat aos-stat--save"
          : "aos-stat"
      }
    >
      <div className="aos-stat__circle">
        {value ?? "-"}
      </div>

      <span className="aos-stat__label">
        {label}
      </span>
    </div>
  );
}

function WeaponList({
  weapons = [],
  type,
}) {
  const filteredWeapons =
    weapons.filter((weapon) => {
      const weaponType =
        weapon.type ?? "Melee";

      return weaponType === type;
    });

  if (filteredWeapons.length === 0) {
    return (
      <p>
        No hay perfiles registrados.
      </p>
    );
  }

  return filteredWeapons.map(
    (weapon, index) => (
      <article
        key={`${weapon.name}-${index}`}
        style={styles.weapon}
      >
        <div className="aos-weapon-profile__heading">
          <h3 style={styles.weaponName}>{weapon.name}</h3>
        </div>

        <div
          style={{
            ...styles.weaponGrid,
            gridTemplateColumns: `repeat(${
              type === "Ranged" ? 6 : 5
            }, minmax(0, 1fr))`,
          }}
        >
          {type === "Ranged" && (
            <WeaponStat
              label="Alcance"
              value={weapon.range}
            />
          )}

          <WeaponStat
            label="Ataques"
            value={weapon.attacks}
          />

          <WeaponStat
            label="Impactar"
            value={weapon.hit}
          />

          <WeaponStat
            label="Herir"
            value={weapon.wound}
          />

          <WeaponStat
            label="Rend"
            value={weapon.rend}
          />

          <WeaponStat
            label="Daño"
            value={weapon.damage}
          />
        </div>

        {weapon.abilities?.length >
          0 && (
          <div style={styles.weaponAbilities}>
            {weapon.abilities.join(
              " · "
            )}
          </div>
        )}
      </article>
    )
  );
}

function WeaponStat({
  label,
  value,
}) {
  return (
    <div style={styles.weaponStat}>
      <span style={styles.weaponStatLabel}>
        {label}
      </span>

      <strong style={styles.weaponStatValue}>
        {value ?? "-"}
      </strong>
    </div>
  );
}

function AbilityList({
  abilities = [],
  equipmentOptions = [],
}) {
  if (abilities.length === 0) {
    return (
      <p>
        Esta unidad no tiene habilidades
        registradas.
      </p>
    );
  }

  return (
    <div className="aos-ability-groups">
      {groupAbilitiesByPhase(abilities).map((group) => (
        <section className="aos-ability-group" key={group.id}>
          <div className="aos-ability-group__cards">
            {group.items.map((ability, index) => (
              <AbilityCard
                key={`${ability.name}-${index}`}
                ability={ability}
                context={equipmentOptions.some((optionGroup) => optionGroup.options.some((option) => option.abilities.some((item) => item.sourceId === ability.sourceId))) ? <p>Equipment: {equipmentOptions.flatMap((optionGroup) => optionGroup.options.filter((option) => option.abilities.some((item) => item.sourceId === ability.sourceId)).map((option) => option.name)).join(" / ")}</p> : null}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function getWeaponCount(
  unit,
  type
) {
  const count =
    (unit.weapons ?? []).filter(
      (weapon) =>
        (weapon.type ?? "Melee") ===
        type
    ).length;

  return `${count} ${
    count === 1
      ? "perfil"
      : "perfiles"
  }`;
}

function hasWeaponProfile(unit, type) {
  return (unit?.weapons ?? []).some(
    (weapon) =>
      (weapon.type ?? "Melee") === type
  );
}

const styles = {
  weapon: {
    padding: 13,
    marginBottom: 10,
    border: "1px solid #d2c9ae",
    backgroundColor: "#f5f0e2",
  },

  weaponName: {
    margin: "0 0 11px",
    fontFamily:
      '"Oswald", "Arial Narrow", sans-serif',
    fontSize: 18,
    textTransform: "uppercase",
  },

  weaponGrid: {
    display: "grid",
    gap: 4,
  },

  weaponStat: {
    minWidth: 0,
    padding: "7px 2px",
    border:
      "1px solid rgba(0,0,0,0.13)",
    backgroundColor: "#ffffff",
    textAlign: "center",
  },

  weaponStatLabel: {
    display: "block",
    marginBottom: 3,
    color: "#666666",
    fontSize: 8,
    fontWeight: 700,
    textTransform: "uppercase",
  },

  weaponAbilities: {
    paddingTop: 10,
    color: "#6e120c",
    fontSize: 13,
    fontWeight: 700,
  },

  keywordList: {
    display: "flex",
    flexWrap: "wrap",
    gap: 7,
  },

  keyword: {
    padding: "5px 8px",
    borderRadius: 2,
    backgroundColor: "#252b2c",
    color: "#ffffff",
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
  },

  weaponStatValue: {
    fontSize: 13,
    whiteSpace: "nowrap",
  },

  preservedText: {
    whiteSpace: "pre-line",
    lineHeight: 1.55,
  },
};

export default UnitWarscroll;
