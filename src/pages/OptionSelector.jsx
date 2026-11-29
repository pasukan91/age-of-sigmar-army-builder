import { useDeferredValue, useMemo, useState } from "react";
import Accordion from "../components/Accordion";
import MainNav from "../components/MainNav";
import OfficialIcon from "../components/OfficialIcon";
import RuleCopyBlocks from "../components/RuleCopyBlocks";
import UnitArtwork from "../components/UnitArtwork";
import AbilityCard from "../components/AbilityCard";
import FormattedRulesText from "../components/FormattedRulesText";
import RenownOptions from "../components/RenownOptions";
import BattleFormationPage from "../components/BattleFormationChoices";
import { getManifestationLoreContents } from "../utils/optionSummaries";
import { calculateArmyPoints } from "../utils/armyPoints";
import { validateArmyList } from "../utils/armyValidation";

function OptionSelector({
  title,
  options = [],
  onView,
  onViewRule,
  onConfigure,
  goBack,
  selectedOptions = [],
  maxSelections = 1,
  variant,
  onToggle,
  onRules,
  onLists,
  onSettings,
  list,
  notice,
  onUndoNotice,
}) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [searchOpen, setSearchOpen] = useState(false);
  const [unitGroup, setUnitGroup] = useState("all");
  const isMultiSelect = maxSelections > 1;
  const selectedIds = new Set(selectedOptions.map((option) => option.id));
  const filteredOptions = useMemo(() => {
    const normalizedQuery = normalizeSearch(deferredQuery);
    return options.filter((option) => {
      if (unitGroup !== "all" && getUnitGroup(option) !== unitGroup) return false;
      if (!normalizedQuery) return true;
      return normalizeSearch([
        option.name,
        option.points,
        option.keywords,
        option.description,
      ].flat().filter(Boolean).join(" ")).includes(normalizedQuery);
    });
  }, [options, deferredQuery, unitGroup]);
  const optionGroups = variant === "units"
    ? groupUnitOptions(filteredOptions)
    : [{ id: "options", label: null, options: filteredOptions }];
  const points = useMemo(() => list ? calculateArmyPoints(list) : 0, [list]);
  const pointsLimit = Number(list?.pointsLimit ?? list?.points) || 0;
  const listHasErrors = useMemo(() => list ? validateArmyList(list).errors.length > 0 : false, [list]);
  const armyUnitCounts = useMemo(() => {
    const counts = new Map();
    const units = [
      ...(list?.regiments ?? []).flatMap((regiment) => [regiment.hero, ...(regiment.units ?? [])]),
      ...(list?.auxiliaries ?? []),
    ].filter(Boolean);
    for (const unit of units) {
      const key = unit.sourceId ?? unit.id ?? unit.name;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [list]);

  function hasWarscroll(option) {
    return Boolean(
      option.rules ||
      option.details ||
      option.weapons
    );
  }

  function getDescription(option) {
    return (
      option.description ??
      option.ability?.description ??
      null
    );
  }

  function getArmyUnitCount(option) {
    if (!list || variant !== "units") return 0;
    return armyUnitCounts.get(option.sourceId ?? option.id ?? option.name) ?? 0;
  }

  function canReceiveAqshyObsession(option) {
    const keywords = (option?.keywords ?? []).map(
      (keyword) => String(keyword).trim().toLowerCase()
    );

    const isHero =
      option?.rules?.hero === true ||
      keywords.includes("hero");

    return (
      !isHero &&
      keywords.includes("hedonites of slaanesh") &&
      (keywords.includes("infantry") ||
        keywords.includes("cavalry"))
    );
  }

  if (variant === "formations") return <BattleFormationPage list={list} formations={options} onChoose={onConfigure} onBack={goBack} />;

  return (
    <main className={`aos-shell aos-official-page aos-official-selector${variant === "lores" ? " aos-official-selector--lores" : ""}`}>
      <header className="aos-screen-header aos-official-header">
        <button type="button" onClick={goBack} aria-label="Back">
          <OfficialIcon name="back" size={25} strokeWidth={2.5} />
        </button>

        <h1 className="aos-screen-header__title">
          {title}
        </h1>

        <button
          type="button"
          className="aos-official-search-button"
          onClick={() => setSearchOpen((open) => !open)}
          aria-label="Search"
        >
          {variant !== "units" && <OfficialIcon name="search" size={25} strokeWidth={2.5} />}
        </button>
      </header>

      {searchOpen && (
        <div className="aos-official-search">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search…"
            autoFocus
          />
        </div>
      )}

      <div className="aos-screen-content">
        <div className="aos-form-intro">
          <p className="aos-kicker">
            Opciones disponibles
          </p>

          <h2 className="aos-heading">
            {isMultiSelect
              ? `Elige hasta ${maxSelections}`
              : "Elige una opción"}
          </h2>
        </div>

        {variant === "units" && options.length > 8 && (
          <section className="aos-selector-tools" aria-label="Buscar y filtrar unidades">
            <label className="aos-selector-search">
              <span className="aos-visually-hidden">Buscar unidad</span>
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre, palabra clave o puntos…"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Borrar búsqueda">×</button>
              )}
            </label>
            <div className="aos-selector-filters" role="group" aria-label="Tipo de unidad">
              {[{ id: "all", label: "Todas" }, ...UNIT_GROUPS.map(([id, label]) => ({ id, label }))]
                .filter((filter) => filter.id === "all" || options.some((option) => getUnitGroup(option) === filter.id))
                .map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    className={unitGroup === filter.id ? "is-active" : ""}
                    onClick={() => setUnitGroup(filter.id)}
                    aria-pressed={unitGroup === filter.id}
                  >
                    {filter.label}
                  </button>
                ))}
            </div>
            <p className="aos-selector-result-count" role="status">
              {filteredOptions.length} {filteredOptions.length === 1 ? "opción disponible" : "opciones disponibles"}
            </p>
          </section>
        )}

        {filteredOptions.length === 0 && (
          <div className="aos-empty-message">
            <strong>No hay coincidencias.</strong>
            <span>Prueba otro nombre o quita algún filtro.</span>
          </div>
        )}

        {variant === "renown" ? <RenownOptions options={filteredOptions} list={list} onView={onViewRule} onAdd={onConfigure} /> : variant === "battleTactics" ? (
          <BattleTacticsOptions
            cards={options}
            selectedIds={selectedIds}
            selectedCount={selectedOptions.length}
            maxSelections={maxSelections}
            onToggle={onToggle}
          />
        ) : (
        <section className={`aos-option-list${variant === "units" ? " aos-option-list--grouped" : ""}`}>
          {optionGroups.map((group) => (
            <section className="aos-option-group" key={group.id} aria-labelledby={`option-group-${group.id}`}>
              {group.label && (
                <header className="aos-option-group__header">
                  <h3 id={`option-group-${group.id}`}>{group.label}</h3>
                  <span>{group.options.length}</span>
                </header>
              )}
              <div className="aos-option-group__items">
          {group.options.map((option) => {
            const description =
              getDescription(option);
            const manifestationNames = getManifestationLoreContents(option);
            const isSelected = selectedIds.has(option.id);
            const selectionLimitReached =
              isMultiSelect &&
              selectedOptions.length >= maxSelections &&
              !isSelected;
            const armyUnitCount = getArmyUnitCount(option);

            return (
              <article
                key={option.id}
                className={`aos-option-card${isSelected ? " is-selected" : ""}`}
              >
                <div className="aos-option-card__head">
                  {option.image && !hasWarscroll(option) && (
                    <img
                      className="aos-option-card__map"
                      src={option.image}
                      alt={`Mapa del plan de batalla ${option.name}`}
                      loading="lazy"
                    />
                  )}

                  {hasWarscroll(option) && (
                    onView ? (
                      <button
                        type="button"
                        onClick={() => onView(option)}
                        className="aos-unit-artwork-link"
                        aria-label={`Ver warscroll de ${option.name}`}
                      >
                        <UnitArtwork unit={option} variant="thumbnail" />
                      </button>
                    ) : (
                      <UnitArtwork unit={option} variant="thumbnail" />
                    )
                  )}

                  <div>
                    <h3 className="aos-option-card__title">
                      {option.name}
                    </h3>

                    {armyUnitCount > 0 && (
                      <span className="aos-option-card__count">{armyUnitCount}x Unit In Army</span>
                    )}

                    {option.source === "Legends" && <span className="aos-unit-reinforced">LEGENDS</span>}
                    {typeof option.points === "number" && (
                      <span className="aos-option-card__points">{option.points}pts</span>
                    )}

                    {canReceiveAqshyObsession(option) && (
                      <span className="aos-aqshy-pill">
                        AQSHY · Obsesión disponible
                      </span>
                    )}

                    {option.profile && (
                      <p className="aos-option-card__profile">
                        Movimiento {option.profile.move ?? "–"}
                        {" · "}
                        Salud {option.profile.health ?? "–"}
                        {" · "}
                        Control {option.profile.control ?? "–"}
                        {" · "}
                        Salvación {option.profile.save ?? "–"}
                        {(option.details?.baseSize ??
                          option.profile?.baseSize ??
                          option.baseSize) && (
                          <>
                            {" · "}
                            Peana {option.details?.baseSize ??
                              option.profile?.baseSize ??
                              option.baseSize}
                          </>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="aos-option-card__actions">
                    {onConfigure && (
                      <button
                        type="button"
                        onClick={() => isMultiSelect
                          ? onToggle?.(option)
                          : onConfigure(option)
                        }
                        className="aos-option-card__button aos-option-card__button--select"
                        disabled={selectionLimitReached}
                        aria-pressed={isMultiSelect || variant === "lores" ? isSelected : undefined}
                        aria-label={`${isSelected ? "Quitar" : "Seleccionar"} ${option.name}`}
                      >
                        {isSelected ? "✓" : <OfficialIcon name="plus" size={31} strokeWidth={3} />}
                      </button>
                    )}
                  </div>
                </div>

                {variant !== "units" && (description || option.lore) && (
                  <div style={{ marginTop: 14 }}>
                    <Accordion title="Descripción">
                      <RuleCopyBlocks lore={option.lore} rule={description} />
                    </Accordion>
                  </div>
                )}

                {variant !== "units" && manifestationNames.length > 0 && (
                  <div className="aos-option-card__contents">
                    <strong>
                      Incluye {manifestationNames.length} {manifestationNames.length === 1 ? "manifestación" : "manifestaciones"}
                    </strong>
                    <ul>
                      {(option.manifestations ?? []).map((manifestation) => <li key={manifestation.id ?? manifestation.name}>
                        {onViewRule ? <button type="button" className="aos-official-current-selection" onClick={() => onViewRule({ kind: "manifestation", item: manifestation, sourceName: option.name })}>{manifestation.name}</button> : manifestation.name}
                      </li>)}
                    </ul>
                  </div>
                )}
                {variant === "lores" && (
                  <div className="aos-official-lore-group__content">
                    {(option.spells ?? option.prayers ?? option.abilities ?? []).map((ability) => <AbilityCard key={ability.id ?? ability.name} ability={ability} />)}
                  </div>
                )}
              </article>
            );
          })}
              </div>
            </section>
          ))}
        </section>
        )}

        {isMultiSelect && (
          <div className="aos-option-selector__footer">
            <span>{selectedOptions.length}/{maxSelections} seleccionadas</span>
            <button type="button" className="aos-primary-action" onClick={goBack}>
              Confirmar
            </button>
          </div>
        )}
      </div>

      {list && (
        <div className={`aos-official-points${listHasErrors ? " is-invalid" : ""}`}>
          <span>{listHasErrors ? <OfficialIcon name="warning" size={24} strokeWidth={2.4} /> : "✓"}</span>
          <strong>{points}/{pointsLimit}</strong>
          <small>POINTS</small>
        </div>
      )}

      {notice && (
        <div className="aos-selector-toast" role="status">
          <span>{notice.name} added to army</span>
          <button type="button" onClick={onUndoNotice}>Undo</button>
        </div>
      )}

      <MainNav
        active="storm-forge"
        onReference={onRules}
        onStormForge={onLists}
        onProfile={onSettings}
      />
    </main>
  );
}

const UNIT_GROUPS = [
  ["hero", "Hero"],
  ["infantry", "Infantry"],
  ["cavalry", "Cavalry"],
  ["monster", "Monster"],
  ["war machine", "War Machine"],
  ["beast", "Beast"],
  ["terrain", "Terrain"],
];

function groupUnitOptions(options) {
  const groups = new Map(UNIT_GROUPS.map(([id, label]) => [id, { id: id.replace(/\s+/g, "-"), label, options: [] }]));
  const other = { id: "other", label: "Otras unidades", options: [] };

  options.forEach((option) => {
    const groupId = getUnitGroup(option);
    (groupId ? groups.get(groupId) : other).options.push(option);
  });

  return [...groups.values(), other]
    .filter((group) => group.options.length > 0)
    .map((group) => ({
      ...group,
      label: group.id === "other" ? "Other Units" : group.label,
      options: [...group.options].sort((left, right) => left.name.localeCompare(right.name)),
    }));
}

function getUnitGroup(option) {
  const keywords = (option.keywords ?? []).map((keyword) => String(keyword).trim().toLowerCase());
  return UNIT_GROUPS.find(([keyword]) => keywords.includes(keyword))?.[0] ?? "other";
}

function normalizeSearch(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function BattleTacticsOptions({
  cards,
  selectedIds,
  selectedCount,
  maxSelections,
  onToggle,
}) {
  return (
    <section className="aos-battle-tactics-selector">
      {cards.map((card) => {
        const isSelected = selectedIds.has(card.id);
        const limitReached = selectedCount >= maxSelections && !isSelected;

        return (
          <Accordion
            key={card.id}
            title={`Carta de táctica ${card.number} · ${card.name}`}
            subtitle={`${card.tactics?.length ?? 0} misiones`}
          >
            <button
              type="button"
              className="aos-option-card__button aos-battle-tactics-selector__card-button"
              disabled={limitReached}
              aria-pressed={isSelected}
              onClick={() => onToggle?.(card)}
            >
              {isSelected ? "Carta seleccionada" : "Seleccionar esta carta"}
            </button>

          {card.introduction && (
            <p className="aos-battle-tactics-selector__introduction">
              <FormattedRulesText text={card.introduction} />
            </p>
          )}

          {card.setup && (
            <section className="aos-game-rule-panel">
              <div className="aos-game-rule-panel__label">
                <span>Preparación de batalla</span>
              </div>
              <p><FormattedRulesText text={card.setup} /></p>
            </section>
          )}

            {(card.tactics ?? []).map((tactic) => (
              <div className="aos-game-battle-card__tactic" key={tactic.id}>
              <div className="aos-game-battle-card__tactic-heading">
                <span>{tactic.type}</span>
                <b>{tactic.points} PV</b>
              </div>
              <strong>{tactic.name}</strong>
              <RuleCopyBlocks
                lore={tactic.flavour}
                rule={tactic.condition}
                ruleLabel="Condición para puntuar"
              />
            </div>
            ))}
          </Accordion>
        );
      })}
    </section>
  );
}

export default OptionSelector;
