import { useState } from "react";
import AbilityCard from "./AbilityCard";
import OfficialIcon from "./OfficialIcon";
import { getFactionArtwork, getFactionArtworkPosition } from "../utils/factionArtwork";

export function BattleFormationChoices({ formations = [], selected, onChoose }) {
  return <div className="aos-formation-choices">
    {[...formations].sort((left, right) => left.name.localeCompare(right.name)).map((formation) => <FormationChoice key={formation.id} formation={formation} selected={selected?.id === formation.id} onChoose={onChoose} />)}
    {!formations.length && <p className="aos-formation-empty">This army has no Battle Formation options.</p>}
  </div>;
}

function FormationChoice({ formation, selected, onChoose }) {
  const [open, setOpen] = useState(false);
  const abilities = formation.abilities?.length ? formation.abilities : formation.ability ? [formation.ability] : [formation];
  return <article>
    <header>
      <button type="button" aria-label={`Reglas de ${formation.name}`} aria-expanded={open} onClick={() => setOpen((value) => !value)}><OfficialIcon name={open ? "chevronUp" : "chevronDown"} size={20} /></button>
      <button type="button" onClick={() => onChoose(formation)} aria-pressed={selected}>
        <strong>{formation.name}</strong>
        {Number(formation.points) > 0 && <span className="aos-formation-cost">{formation.points}pts</span>}
      </button>
    </header>
    {open && <div>{abilities.map((ability, index) => <AbilityCard key={ability.id ?? index} ability={ability} variant="reference" defaultOpen />)}</div>}
  </article>;
}

export default function BattleFormationPage({ list, formations, onChoose, onBack }) {
  const artwork = getFactionArtwork(list?.faction);
  return <main className="aos-official-page aos-creation-flow aos-create-step--formation" style={artwork ? {
    "--official-faction-art": `url("${artwork}")`,
    "--official-faction-position": getFactionArtworkPosition(list.faction, "builder") ?? "center",
  } : undefined}>
    <header className="aos-official-header">
      <button type="button" onClick={onBack} aria-label="Back"><OfficialIcon name="back" size={25} strokeWidth={2.5} /></button>
      <h1>CHOOSE BATTLE FORMATION</h1>
      <span aria-hidden="true" />
    </header>
    <section className="aos-create-choice-page"><BattleFormationChoices formations={formations} selected={list?.battleFormation} onChoose={onChoose} /></section>
  </main>;
}
