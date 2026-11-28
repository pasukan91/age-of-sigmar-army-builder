import OfficialIcon from "./OfficialIcon";
import AbilityCard from "./AbilityCard";
import WeaponCharacteristics from "./WeaponCharacteristics";
import { getUnitWeapons } from "../utils/unitEquipment";

export default function EquipmentSelector({ unit, selections, onChange }) {
  const groups = unit.equipmentOptions ?? [];
  const basicWeapons = getUnitWeapons({ ...unit, equipmentSelections: Object.fromEntries(groups.map((group) => [group.id, null])) });
  return <div className="aos-equipment-selector">
    {basicWeapons.map((weapon) => <details className="aos-equipment-row" key={weapon.id ?? weapon.name}>
      <summary><OfficialIcon name="chevronDown" size={24} strokeWidth={3} /><strong>{weapon.name}</strong></summary>
      <WeaponCharacteristics weapon={weapon} />
    </details>)}
    {groups.map((group) => <section className="aos-equipment-group" key={group.id} aria-label={group.name}>
      <details className="aos-equipment-instruction" open>
        <summary><strong>{group.options.every((option) => option.weapons.length > 0)
          ? `This unit is armed with ${basicWeapons.length ? `${basicWeapons.map((weapon) => weapon.name).join(", ")} and ` : ""}1 of the following options:`
          : `${group.modelName ?? unit.name} · ${group.name}: choose 1 of the following options:`}</strong><OfficialIcon name="chevronDown" size={22} strokeWidth={3} /></summary>
        {group.options.map((option) => {
          const selected = selections[group.id] === option.id;
          return <div className="aos-equipment-choice" key={option.id}>
            <details className="aos-equipment-row aos-equipment-row--choice">
              <summary><OfficialIcon name="chevronDown" size={24} strokeWidth={3} /><strong>{option.name}{option.points > 0 ? ` · ${option.points}pts` : ""}</strong></summary>
              {option.weapons.map((weapon) => <WeaponCharacteristics key={weapon.id} weapon={weapon} />)}
              {option.abilities.length > 0 && <div className="aos-official-config-option__rules">{option.abilities.map((ability) => <AbilityCard key={ability.sourceId ?? ability.id} ability={ability} variant="reference" />)}</div>}
              {option.keywords.length > 0 && <p className="aos-equipment-keywords">{option.keywords.join(" · ")}</p>}
            </details>
            <div className="aos-equipment-counter" role="group" aria-label={`Quantity: ${option.name}`}>
              <button type="button" disabled={!selected} aria-label={`Remove ${option.name}`} onClick={() => onChange({ ...selections, [group.id]: null })}>−</button>
              <output aria-label={`${option.name} selected`}>{selected ? 1 : 0}</output>
              <button type="button" aria-label={`Select ${option.name}`} onClick={() => onChange({ ...selections, [group.id]: option.id })}>+</button>
            </div>
          </div>;
        })}
      </details>
    </section>)}
  </div>;
}
