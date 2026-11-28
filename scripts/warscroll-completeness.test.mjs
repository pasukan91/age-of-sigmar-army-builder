import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { readFileSync } from "node:fs";
import { auditWarscrollCompleteness } from "./audit-warscroll-completeness.mjs";
import { normalizeEquipmentSelections, withDefaultEquipment, getUnitWeapons, getUnitAbilities } from "../src/utils/unitEquipment.js";
import { importOfficialArmyList } from "../src/utils/officialListImport.js";
import { validateArmyList } from "../src/utils/armyValidation.js";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const catalogue = read("src/data/sigdexAllFactions.generated.json");
const allUnits = catalogue.factions.flatMap((faction) => [faction, ...faction.armiesOfRenown.map((army) => army.rules)].flatMap((rules) => [...rules.units, ...rules.manifestations, ...rules.terrain]));

test("every warscroll and renown unit preserves every weapon, characteristic, ability and equipment group", () => {
  const audit = auditWarscrollCompleteness(read("tmp/sigdex-api-main.json"), catalogue, read("src/data/regimentsOfRenown.generated.json"));
  assert.equal(audit.warscrolls, 1754);
  assert.ok(audit.renownUnits > 150);
  assert.deepEqual(audit.issues, []);
});

test("every equipment option exposes only its selected weapons and abilities without dropping basic profiles", () => {
  let checked = 0;
  for (const unit of allUnits) {
    for (const group of unit.equipmentOptions ?? []) {
      for (const option of group.options) {
        const selected = { ...unit, equipmentSelections: { ...normalizeEquipmentSelections(unit), [group.id]: option.id } };
        const weapons = getUnitWeapons(selected);
        const abilities = getUnitAbilities(selected);
        const chosen = unit.equipmentOptions.flatMap((set) => set.options.filter((choice) => choice.id === selected.equipmentSelections[set.id]));
        const weaponIds = new Set([...unit.baseWeaponIds, ...chosen.flatMap((choice) => choice.weapons.map((weapon) => weapon.id))]);
        const abilityIds = new Set([...unit.baseAbilityIds, ...chosen.flatMap((choice) => choice.abilities.map((ability) => ability.sourceId))]);
        assert.deepEqual(new Set(weapons.map((weapon) => weapon.id)), weaponIds, `${unit.name}: ${option.name}`);
        assert.deepEqual(new Set(abilities.map((ability) => ability.sourceId)), abilityIds, `${unit.name}: ${option.name}`);
        checked++;
      }
    }
  }
  assert.ok(checked > 50);
});

test("the live Allopex selector shows both shooting alternatives and their full characteristics", async () => {
  const server = await createServer({ appType: "custom", logLevel: "silent", server: { middlewareMode: true, hmr: false } });
  try {
    const { default: factions } = await server.ssrLoadModule("/src/data/factions.js");
    const { default: Config } = await server.ssrLoadModule("/src/pages/unitConfig.jsx");
    const { default: Warscroll } = await server.ssrLoadModule("/src/pages/unitWarscroll.jsx");
    const faction = factions.find((faction) => faction.id === "idoneth");
    const allopex = faction.units.find((unit) => unit.id === "akhelian-allopex");
    assert.equal(allopex.weapons.filter((weapon) => weapon.type === "Ranged").length, 2);
    const unit = withDefaultEquipment(allopex);
    const html = renderToStaticMarkup(createElement(Config, { unit, faction, mode: "editUnit", list: { faction, regiments: [], pointsLimit: 2000 } }));
    for (const label of ["Razorshell Harpoon", "Retarius Net Launcher", "Range", "Attacks", "Hit", "Wound", "Rend", "Damage", "Monster", "Cavalry"]) assert.ok(html.includes(label), label);
    assert.ok(html.includes('18&quot;'));
    assert.ok(html.includes('aos-equipment-counter'));
    assert.ok(html.includes('aria-label="Remove Razorshell Harpoon"'));
    assert.ok(html.includes('aria-label="Select Retarius Net Launcher"'));
    assert.ok(html.includes('<table aria-label="Razorshell Harpoon characteristics"'));
    assert.ok(!html.includes('type="radio"'));
    assert.ok(html.indexOf('This unit is armed with') > html.indexOf('Allopex’s Ferocious Bite'));
    const group = unit.equipmentOptions[0];
    const net = { ...unit, equipmentSelections: { [group.id]: group.options.find((option) => option.name === "Retarius Net Launcher").id } };
    const selected = renderToStaticMarkup(createElement(Warscroll, { unit: net }));
    assert.ok(selected.includes("Retarius Net Launcher"));
    assert.ok(!selected.includes("Razorshell Harpoon"));
    const reference = renderToStaticMarkup(createElement(Warscroll, { unit: allopex }));
    assert.ok(reference.includes("Razorshell Harpoon") && reference.includes("Retarius Net Launcher"));
    const storage = new Map();
    globalThis.window = { localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) } };
    const persistence = await server.ssrLoadModule("/src/storage/armyListStorage.js");
    const hero = faction.units.find((unit) => unit.rules.hero);
    const imported = importOfficialArmyList(`Allopex 1000/2000 pts\nIdoneth Deepkin\nGeneral's Regiment\n${hero.name} (${hero.points})\n• General\nAkhelian Allopex (${allopex.points})\n• Retarius Net Launcher`, { factions });
    const importedAllopex = imported.list.regiments[0].units[0];
    assert.deepEqual(importedAllopex.equipmentSelections, net.equipmentSelections);
    assert.equal(persistence.saveArmyLists([{ id: "allopex-test", faction, allianceId: "order", regiments: [{ id: "regiment", hero, units: [{ ...net, instanceId: "allopex-copy" }] }] }]), true);
    const restored = persistence.loadArmyLists()[0].regiments[0].units[0];
    assert.deepEqual(restored.equipmentSelections, net.equipmentSelections);
    assert.ok(getUnitWeapons(restored).some((weapon) => weapon.name === "Retarius Net Launcher"));
    assert.ok(!getUnitWeapons(restored).some((weapon) => weapon.name === "Razorshell Harpoon"));
    const empty = { ...net, equipmentSelections: { [group.id]: null } };
    assert.equal(normalizeEquipmentSelections(empty)[group.id], null);
    assert.equal(getUnitWeapons(empty).filter((weapon) => weapon.type === "Ranged").length, 0);
    assert.ok(validateArmyList({ faction, regiments: [{ id: "test", hero, units: [empty] }] }).errors.some((error) => error.id.startsWith("equipment-")));
    persistence.saveArmyLists([{ id: "empty-option-test", faction, allianceId: "order", regiments: [{ id: "regiment", hero, units: [empty] }] }]);
    assert.equal(persistence.loadArmyLists()[0].regiments[0].units[0].equipmentSelections[group.id], null);
  } finally { delete globalThis.window; await server.close(); }
});
