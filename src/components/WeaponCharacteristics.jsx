import FormattedRulesText from "./FormattedRulesText";

export default function WeaponCharacteristics({ weapon, showName = false }) {
  const values = [
    ...(weapon.type === "Ranged" ? [["Range", weapon.range]] : []),
    ["Attacks", weapon.attacks], ["Hit", weapon.hit], ["Wound", weapon.wound], ["Rend", weapon.rend], ["Damage", weapon.damage],
  ];
  return <div className="aos-equipment-weapon">
    {showName && <strong className="aos-equipment-weapon__name">{weapon.name} · {weapon.type}</strong>}
    <dl className="aos-equipment-weapon__stats">{values.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value ?? "—"}</dd></div>)}</dl>
    {weapon.abilities?.length > 0 && <p className="aos-equipment-weapon__abilities"><FormattedRulesText text={weapon.abilities.join(" · ")} /></p>}
  </div>;
}
