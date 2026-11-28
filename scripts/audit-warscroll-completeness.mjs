import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function auditWarscrollCompleteness(source, catalogue, renown) {
  const report = { source: "https://api.sigdex.io/blob?name=main", auditedAt: new Date().toISOString(), factions: catalogue.factions.length, warscrolls: 0, renownUnits: 0, weapons: 0, abilities: 0, optionGroups: 0, issues: [] };
  function rawContents(raw) {
    const weapons = new Map(), abilities = new Map(), groups = [];
    function visit(value) {
      if (!value || typeof value !== "object") return;
      if (value.name && Object.hasOwn(value, "attack") && Object.hasOwn(value, "hit") && Object.hasOwn(value, "damage")) weapons.set(value.id, value);
      if (value.superType === "Ability") abilities.set(value.id, value);
      groups.push(...(value.optionSets ?? []).filter((group) => group.options?.length));
      for (const nested of Object.values(value)) visit(nested);
    }
    visit(raw);
    return { weapons, abilities, groups };
  }
  function check(raw, unit, label) {
    const expected = rawContents(raw);
    const issue = (field, message) => report.issues.push({ unit: label, field, message });
    for (const field of ["move", "save", "control", "ward", "banishment"]) {
      if ((unit.profile?.[field] ?? null) !== (raw[field] ?? null)) issue(`profile.${field}`, "Characteristic differs from source");
    }
    const health = raw.health != null && raw.health !== "" && Number.isFinite(Number(raw.health)) ? Number(raw.health) : raw.health;
    if ((unit.profile?.health ?? null) !== (health ?? null)) issue("profile.health", "Characteristic differs from source");
    const clean = (value) => String(value).replace(/\*\*\^\^|\^\^\*\*/g, "").trim();
    if (JSON.stringify(unit.keywords ?? []) !== JSON.stringify((raw.keywords ?? []).map(clean))) issue("keywords", "Keywords differ from source");
    for (const [field, key, entries] of [["weapons", "id", expected.weapons], ["abilities", "sourceId", expected.abilities]]) {
      const actual = new Map((unit[field] ?? []).map((item) => [item[key], item]));
      for (const [id, item] of entries) if (!actual.has(id)) issue(field, `Missing ${item.name} (${id})`);
      if (actual.size !== entries.size) issue(field, `Expected ${entries.size}, found ${actual.size}`);
    }
    for (const weapon of unit.weapons ?? []) {
      const rawWeapon = expected.weapons.get(weapon.id);
      if (!rawWeapon) continue;
      for (const [field, value] of Object.entries({ name: rawWeapon.name, type: rawWeapon.type === 1 ? "Ranged" : "Melee", range: rawWeapon.range ?? null, attacks: rawWeapon.attack, hit: rawWeapon.hit, wound: rawWeapon.wound, rend: rawWeapon.rend, damage: rawWeapon.damage, abilities: rawWeapon.abilities ?? [] })) {
        if (JSON.stringify(weapon[field] ?? null) !== JSON.stringify(value)) issue(`weapon.${field}`, weapon.name);
      }
    }
    for (const ability of unit.abilities ?? []) {
      const rawAbility = expected.abilities.get(ability.sourceId);
      if (!rawAbility) continue;
      const keywords = (rawAbility.keywords ?? []).map(clean).filter(Boolean);
      const spell = Number(rawAbility.type) === 2 || keywords.some((word) => word.toLowerCase() === "spell");
      const prayer = Number(rawAbility.type) === 4 || keywords.some((word) => word.toLowerCase() === "prayer");
      const cost = rawAbility.cost != null && rawAbility.cost !== "" && Number.isFinite(Number(rawAbility.cost)) ? Number(rawAbility.cost) : null;
      for (const [field, value] of Object.entries({ name: rawAbility.name, phase: rawAbility.timing || "Passive", phaseColor: rawAbility.color ?? null, declare: rawAbility.declare ?? null, effect: rawAbility.effect ?? null, usedBy: rawAbility.usedBy ?? null,
        lore: rawAbility.lore ?? null, unlockCondition: rawAbility.unlockCondition ?? null, keywords,
        castingValue: spell ? cost : null, chantingValue: prayer ? cost : null, commandPoints: Number(rawAbility.type) === 3 ? cost : null,
        resourceCost: [5, 6].includes(Number(rawAbility.type)) && rawAbility.cost != null ? { value: rawAbility.cost, label: Number(rawAbility.type) === 5 ? "Blood Tithe" : "Fate Points" } : null,
      })) {
        if (JSON.stringify(ability[field] ?? null) !== JSON.stringify(value)) issue(`ability.${field}`, ability.name);
      }
    }
    if ((unit.equipmentOptions?.length ?? 0) !== expected.groups.length) issue("equipmentOptions", `Expected ${expected.groups.length} groups`);
    expected.groups.forEach((group, index) => {
      const actual = unit.equipmentOptions?.[index];
      if (!actual || actual.name !== group.name || actual.options.length !== group.options.length) {
        issue("equipmentOptions", `Different choices in ${group.name}`);
        return;
      }
      group.options.forEach((option, choiceIndex) => {
        const choice = actual.options[choiceIndex];
        const expectedKeywords = (option.keywords ?? []).map((keyword) => /^[a-f0-9]{4}(?:-[a-f0-9]{4}){3}$/i.test(keyword) ? clean(option.name).toUpperCase() : clean(keyword));
        for (const [field, value] of Object.entries({ name: option.name, points: Number(option.points) || 0, keywords: expectedKeywords })) {
          if (JSON.stringify(choice[field]) !== JSON.stringify(value)) issue(`equipment.${field}`, option.name);
        }
        for (const [field, key] of [["weapons", "id"], ["abilities", "sourceId"]]) {
          if (JSON.stringify(choice[field].map((item) => item[key])) !== JSON.stringify((option[field] ?? []).map((item) => item.id))) issue(`equipment.${field}`, option.name);
        }
      });
    });
    report.weapons += expected.weapons.size;
    report.abilities += expected.abilities.size;
    report.optionGroups += expected.groups.length;
  }
  for (const faction of catalogue.factions) {
    for (const [name, rules] of [[faction.name, faction], ...(faction.armiesOfRenown ?? []).map((army) => [`${faction.name} - ${army.name}`, army.rules])]) {
      const rawUnits = new Map(source.armies[name].units.map((unit) => [unit.id, unit]));
      for (const unit of [...rules.units, ...rules.manifestations, ...rules.terrain]) {
        check(rawUnits.get(unit.sourceId), unit, `${name}: ${unit.name}`);
        report.warscrolls++;
      }
    }
  }
  for (const regiment of renown.regiments) {
    const rawRegiment = source.regimentsOfRenown.find((item) => item.id === regiment.sourceId);
    for (const unit of regiment.resolvedUnits) {
      const entry = rawRegiment.units.find((item) => item.unit.id === unit.sourceId);
      if (!entry) report.issues.push({ unit: `${regiment.name}: ${unit.name}`, field: "sourceId", message: "Source unit not found" });
      else check(entry.unit, unit, `${regiment.name}: ${unit.name}`);
      report.renownUnits++;
    }
  }
  return report;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (path) => JSON.parse(readFileSync(path, "utf8"));
  const report = auditWarscrollCompleteness(read("tmp/sigdex-api-main.json"), read("src/data/sigdexAllFactions.generated.json"), read("src/data/regimentsOfRenown.generated.json"));
  writeFileSync("reports/warscroll-completeness-2026-11-28.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  if (report.issues.length) process.exitCode = 1;
}
