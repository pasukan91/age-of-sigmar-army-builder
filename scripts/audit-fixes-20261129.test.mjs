import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { formatArmyListText } from "../src/utils/armyExport.js";
import { importOfficialArmyList } from "../src/utils/officialListImport.js";
import { normalizeEquipmentCounts, getEquipmentSelections, getSelectedEquipment, getUnitWeapons, getEquipmentRequiredCount } from "../src/utils/unitEquipment.js";
import { removeRegimentLeader } from "../src/utils/regimentEditing.js";
import { validateArmyList } from "../src/utils/armyValidation.js";

const catalogue = JSON.parse(readFileSync("src/data/sigdexAllFactions.generated.json", "utf8"));
const idoneth = catalogue.factions.find(f => f.id === "idoneth");
const king = idoneth.units.find(u => u.name === "Akhelian King");
const allopex = idoneth.units.find(u => u.name === "Akhelian Allopex");
const group = allopex.equipmentOptions[0];
const counts = { [group.id]: Object.fromEntries(group.options.map(option => [option.id, 1])) };
const equipped = { ...allopex, equipmentCounts: counts, equipmentSelections: getEquipmentSelections(allopex, counts) };
const list = { id: "audit", name: "AUDIT", faction: idoneth, pointsLimit: 2000, generalRegimentId: "r", regiments: [{ id: "r", hero: { ...king, isGeneral: true }, units: [] }], auxiliaries: [equipped] };

test("text export and import preserve auxiliaries and independent equipment counts, including zero", () => {
  const text = formatArmyListText(list);
  assert.ok(text.includes("AUXILIARY UNITS"));
  assert.ok(text.includes("Akhelian Allopex (160)"));
  const imported = importOfficialArmyList(text, { factions: catalogue.factions }).list;
  assert.equal(imported.auxiliaries.length, 1);
  assert.deepEqual(imported.auxiliaries[0].equipmentCounts, counts);
  const empty = { ...equipped, equipmentCounts: { [group.id]: {} } };
  const restored = importOfficialArmyList(formatArmyListText({ ...list, auxiliaries: [empty] }), { factions: catalogue.factions }).list;
  assert.ok(Object.values(restored.auxiliaries[0].equipmentCounts[group.id]).every(n => n === 0));
});

test("independent counts keep both weapons and report invalid totals without dropping choices", () => {
  assert.equal(getSelectedEquipment(equipped).length, 2);
  assert.equal(getUnitWeapons(equipped).filter(w => w.type === "Ranged").length, 2);
  assert.ok(validateArmyList(list).errors.some(error => error.id.startsWith("equipment-")));
  assert.ok(validateArmyList(list).errors.find(error => error.id.startsWith("equipment-")).message.includes("hay 2"));
  const riders = catalogue.factions.find(f => f.id === "std").units.find(u => u.name === "Darkoath Fellriders");
  assert.equal(getEquipmentRequiredCount(riders, riders.equipmentOptions[0]), 5);
  assert.equal(getEquipmentRequiredCount({ ...riders, reinforced: true }, riders.equipmentOptions[0]), 10);
  assert.equal(Object.values(normalizeEquipmentCounts(riders)[riders.equipmentOptions[0].id]).reduce((a, b) => a + b, 0), 5);
});

test("leader deletion preserves or empties the regiment according to preference and protects required heroes", () => {
  const army = { ...list, regiments: [{ ...list.regiments[0], units: [equipped] }] };
  const removed = removeRegimentLeader(army, "r");
  assert.equal(removed.regiments[0].hero, null);
  assert.equal(removed.regiments[0].units.length, 1);
  assert.equal(removed.generalRegimentId, null);
  assert.equal(removeRegimentLeader(army, "r", true).regiments[0].units.length, 0);
  assert.throws(() => removeRegimentLeader({ ...army, armyOfRenown: { requiredUnits: [king.id] } }, "r"));
  const imported = importOfficialArmyList(formatArmyListText(removed), { factions: catalogue.factions }).list;
  assert.equal(imported.regiments[0].hero, null);
  assert.equal(imported.regiments[0].units[0].id, equipped.id);
});

test("runtime notes, unit details, configuration groups, backup restoration and Legends preferences survive the full catalogue pipeline", async () => {
  const server = await createServer({ appType: "custom", logLevel: "silent", server: { middlewareMode: true, hmr: false } });
  const store = new Map();
  const localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  try {
    const { default: factions } = await server.ssrLoadModule("/src/data/factions.js");
    const { default: Traits } = await server.ssrLoadModule("/src/components/BattleTraits.jsx");
    const faction = factions.find(f => f.id === "idoneth");
    const traits = renderToStaticMarkup(createElement(Traits, { faction }));
    assert.ok(traits.includes("Tides of the Sea") && traits.includes("Tides of the Storm"));
    assert.ok(traits.includes("resets your progress"));
    assert.ok(factions.find(f => f.id === "khorne").battleTraitRules.length > 0);
    const { default: Details } = await server.ssrLoadModule("/src/components/UnitDetails.jsx");
    const details = renderToStaticMarkup(createElement(Details, { unit: allopex, models: 1, points: 160 }));
    assert.ok(details.includes("following options") && details.includes("90 x 52mm"));
    assert.ok(faction.units.find(u => u.id === allopex.id).lore);
    const { default: Config } = await server.ssrLoadModule("/src/pages/unitConfig.jsx");
    const config = renderToStaticMarkup(createElement(Config, { unit: equipped, faction, mode: "editUnit", list }));
    assert.ok(config.indexOf("UNIT SIZE") < config.indexOf("WEAPON OPTIONS"));
    assert.ok(config.includes("OTHER ENHANCEMENTS"));
    globalThis.window = { localStorage };
    globalThis.localStorage = localStorage;
    const storage = await server.ssrLoadModule("/src/storage/armyListStorage.js");
    const restored = storage.importArmyBackup(storage.exportArmyBackup(list));
    assert.deepEqual(restored.auxiliaries[0].equipmentCounts, counts);
    const noLeader = removeRegimentLeader({ ...list, regiments: [{ ...list.regiments[0], units: [equipped] }] }, "r");
    const recovered = storage.importArmyBackup(storage.exportArmyBackup(noLeader));
    assert.equal(recovered.regiments[0].hero, null);
    assert.equal(recovered.regiments[0].units.length, 1);
    const renownFaction = factions.find(f => f.armiesOfRenown?.some(army => army.rules.units.length));
    const armyOfRenown = renownFaction.armiesOfRenown.find(army => army.rules.units.length);
    const renownList = { ...list, faction: renownFaction, armyOfRenown, auxiliaries: [], regiments: [{ id: "renown", hero: armyOfRenown.rules.units[0], units: [] }] };
    const backup = storage.exportArmyBackup(renownList);
    assert.ok(backup.length < 30000, "backup should store catalogue references rather than a whole army catalogue");
    assert.equal(storage.importArmyBackup(backup).armyOfRenown.id, armyOfRenown.id);
    const { default: Regiments } = await server.ssrLoadModule("/src/components/armybuilder/RegimentSection.jsx");
    assert.ok(renderToStaticMarkup(createElement(Regiments, { list: recovered })).includes("Add Hero"));
    const { getAvailableRegimentLeaders } = await server.ssrLoadModule("/src/utils/regimentRules.js");
    const legendFaction = factions.find(f => f.legendsUnits?.some(u => u.rules.hero && u.rules.canLeadRegiment));
    assert.ok(legendFaction);
    const legendIds = new Set(legendFaction.legendsUnits.map(u => u.id));
    assert.ok(!getAvailableRegimentLeaders({ faction: legendFaction, regiments: [] }).some(u => legendIds.has(u.id)));
    localStorage.setItem("aos-user-preferences", JSON.stringify({ disableLegends: false }));
    assert.ok(getAvailableRegimentLeaders({ faction: legendFaction, regiments: [] }).some(u => legendIds.has(u.id)));
    const { default: Creation } = await server.ssrLoadModule("/src/pages/NewListConfig.jsx");
    const creation = renderToStaticMarkup(createElement(Creation, { army: { faction, name: "" } }));
    assert.equal((creation.match(/disabled=""/g) ?? []).length, 2);
    const { default: Realmgate } = await server.ssrLoadModule("/src/components/armybuilder/Realmgate.jsx");
    const oldSeason = { ...list, battlepack: { id: "ghb-2025-26", name: "General's Handbook 2025-26" } };
    assert.ok(validateArmyList(oldSeason).errors.some(error => error.id === "unsupported-battlepack"));
    const unavailable = renderToStaticMarkup(createElement(Realmgate, { list: oldSeason }));
    assert.ok(unavailable.includes("todavía no está implementada"));
    assert.ok(!unavailable.includes("Universal Abilities"));
    assert.throws(() => storage.importArmyBackup(JSON.stringify({ format: "almogavers-army", version: 99, list: {} })));
  } finally { delete globalThis.window; delete globalThis.localStorage; await server.close(); }
});
