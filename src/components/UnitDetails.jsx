import { getUnitWeapons, getEquipmentRequiredCount } from "../utils/unitEquipment";
import { formatRegimentOption } from "../utils/regimentRules";

function UnitDetails({ unit, models, points }) {
  const regimentOptions = (unit.details?.regimentOptions ?? [])
    .map(formatRegimentOption)
    .filter(Boolean);

  return (
    <div className="aos-official-unit-details">
      <p>• {models} {models === 1 ? "model" : "models"}</p>
      {!unit.equipmentOptions?.length && unit.weapons?.length > 0 && <p>Weapons: {unit.weapons.map(weapon => weapon.name).join(", ")}</p>}
      {(unit.equipmentOptions ?? []).map(group => <section key={group.id}>
        <p>This unit is armed with {getUnitWeapons({ ...unit, equipmentSelections: {}, equipmentCounts: Object.fromEntries((unit.equipmentOptions ?? []).map(g => [g.id, {}])) }).map(weapon => weapon.name).join(", ") || "its basic weapons"} and {getEquipmentRequiredCount(unit, group)} of the following options:</p>
        <ul>{group.options.map(option => <li key={option.id}>{option.name}</li>)}</ul>
      </section>)}
      <p><strong>{points} Points</strong></p>
      {unit.details?.baseSize && <p>Base size: {unit.details.baseSize}</p>}
      {regimentOptions.length > 0 && (
        <>
          <strong>Regiment Options:</strong>
          {regimentOptions.map((option, index) => <p key={`${index}-${option}`}>• {option}</p>)}
        </>
      )}
    </div>
  );
}

export default UnitDetails;
