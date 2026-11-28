import FormattedRulesText from "./FormattedRulesText";

export default function WeaponCharacteristics({ weapon }) {
  const values = [
    ...(weapon.type === "Ranged" ? [["Range", "RANGE", weapon.range]] : []),
    ["Attacks", "A", weapon.attacks], ["Hit", "HIT", weapon.hit], ["Wound", "W", weapon.wound],
    ["Rend", "R", /^-\d+$/.test(String(weapon.rend)) ? String(weapon.rend).slice(1) : weapon.rend], ["Damage", "D", weapon.damage],
  ];
  return <div className="aos-equipment-weapon">
    <table aria-label={`${weapon.name} characteristics`}>
      <thead><tr>{values.map(([name, label]) => <th key={name} scope="col" aria-label={name}>{label}</th>)}</tr></thead>
      <tbody>
        <tr><th className="aos-equipment-weapon__name" colSpan={values.length}>{weapon.name}</th></tr>
        <tr>{values.map(([name, , value]) => <td key={name}>{value ?? "—"}</td>)}</tr>
      </tbody>
    </table>
    {weapon.abilities?.length > 0 && <div className="aos-equipment-weapon__abilities">{weapon.abilities.map((text) => <span key={text}><FormattedRulesText text={text} /></span>)}</div>}
  </div>;
}
