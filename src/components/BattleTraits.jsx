import AbilityCard from "./AbilityCard";
import FormattedRulesText from "./FormattedRulesText";
import OfficialIcon from "./OfficialIcon";

export default function BattleTraits({ faction }) {
  const abilities = faction?.battleTraits ?? [];
  const groups = faction?.id === "idoneth" ? [
    { name: "Idoneth Deepkin Battle Traits", items: abilities.filter(a => a.name === "Twin Tides") },
    { name: "Tides of the Sea", items: abilities.filter(a => ["Concealing Tide", "Swift Tide", "Sea's Embrace"].includes(a.name)) },
    { name: "Tides of the Storm", items: abilities.filter(a => ["Unpredictable Tide", "Inexorable Tide", "Storm's Wrath"].includes(a.name)) },
    { name: "Other Battle Traits", items: abilities.filter(a => !["Twin Tides", "Concealing Tide", "Swift Tide", "Sea's Embrace", "Unpredictable Tide", "Inexorable Tide", "Storm's Wrath"].includes(a.name)) },
  ] : [{ name: "Battle Traits", items: abilities }];
  return <div className="aos-battle-traits aos-equipped-enhancements">
    {(faction?.battleTraitRules ?? []).map((rule, index) => <p className="aos-rule-note" key={index}><FormattedRulesText text={rule.description} /></p>)}
    {faction?.greatPlanStages?.length > 0 && <details className="aos-realmgate-lore"><summary><strong>Stages of the Great Plan</strong><OfficialIcon name="chevronDown" size={18} /></summary>{faction.greatPlanStages.map((stage) => <p className="aos-rule-note" key={stage.id}><strong>{stage.name}</strong><br />{stage.description}</p>)}</details>}
    {groups.filter(group => group.items.length).map(group => <details className="aos-realmgate-lore" key={group.name}><summary><strong>{group.name}</strong><OfficialIcon name="chevronDown" size={18} /></summary><div className="aos-realmgate-abilities">{group.items.map((ability, index) => <AbilityCard key={ability.sourceId ?? index} ability={ability} variant="reference" />)}</div></details>)}
  </div>;
}
