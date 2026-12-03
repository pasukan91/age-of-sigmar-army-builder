import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import book from "../src/data/seraphon/battletome2026.json" with { type: "json" };
import { validateArmyList } from "../src/utils/armyValidation.js";
import { getUnitWeapons, withDefaultEquipment } from "../src/utils/unitEquipment.js";
import { canUnitJoinRegiment } from "../src/utils/regimentRules.js";
import { importOfficialArmyList } from "../src/utils/officialListImport.js";

test("new Seraphon battletome covers every photographed warscroll and current points", () => {
  const expected = {
    "Lord Kroak": 330, "Slann Starmaster": 230, "Saurus Oldblood on Carnosaur": 300,
    "Saurus Scar-Veteran on Carnosaur": 260, "Saurus Scar-Veteran": 110,
    "Saurus Scar-Veteran on Aggradon": 130, "Sunblood Pack": 150,
    "Saurus Astrolith Bearer": 120, "Skink Oracle on Troglodon": 200,
    "Blessed Tetaxi, Prophet of Tepok": 220, "Skink Starseer": 120, "Skink Starpriest": 100,
    "Skinks": 80, "Saurus Warriors": 140, "Saurus Guard": 120, "Hunters of Huanchi": 90,
    "Terrawings": 80, "Kroxigor": 200, "Kroxigor Warspawned": 220, "Aggradon Lancers": 190,
    "Raptadon Chargers": 120, "Raptadon Hunters": 130, "Terradon Chief": 110,
    "Terradon Riders": 110, "Ripperdactyl Chief": 120, "Ripperdactyl Riders": 110,
    "Stegadon Chief": 230, "Engine of the Gods": 200, "Stegadon": 150,
    "Spawn of Chotec": 130, "Bastiladon with Solar Engine": 200, "Bastiladon with Ark of Sotek": 220,
  };
  assert.equal(Object.keys(expected).length, 32);
  for (const [name, points] of Object.entries(expected)) {
    const unit = book.units.find((item) => item.name === name);
    assert.ok(unit, name);
    assert.equal(unit.points, points, name);
    assert.ok(unit.pdfPage >= 7 && unit.pdfPage <= 26, name);
    assert.ok(unit.weapons.length && unit.abilities.length, name);
    assert.ok(unit.image && unit.details.baseSize, name);
  }
  assert.equal(book.factionTerrain[0].points, 20);
  assert.equal(new Set(book.units.map((unit) => unit.id)).size, book.units.length);
  assert.equal(book.units.find((unit) => unit.name === "Sunblood Pack").rules.canBeReinforced, false);
  for (const name of ["Skink Oracle on Troglodon", "Skink Starseer", "Skink Starpriest"]) {
    const unit = book.units.find((item) => item.name === name);
    assert.equal(unit.rules.priest, 1);
    assert.equal(unit.rules.wizard, 0);
  }
  assert.equal(book.units.find((unit) => unit.name.startsWith("Blessed Tetaxi")).rules.priest, 2);
  assert.deepEqual(book.prayerLores[0].prayers.map((prayer) => prayer.chantingValue), [4, 3, 4]);
});

test("Seraphon equipment limits scale with reinforcement and selected profiles reach the viewer", () => {
  const faction = { id: "seraphon", units: book.units, greatPlanStages: book.greatPlanStages };
  const krox = withDefaultEquipment(book.units.find((unit) => unit.name === "Kroxigor"));
  const group = krox.equipmentOptions[0];
  const [maul, hammer] = group.options;
  const unit = { ...krox, equipmentCounts: { [group.id]: { [maul.id]: 1, [hammer.id]: 2 } } };
  const list = { faction, regiments: [], auxiliaries: [unit], greatPlanStages: book.greatPlanStages.slice(0, 3) };
  assert.ok(validateArmyList(list).errors.some((error) => error.id.startsWith("equipment-limit-")));
  const reinforced = { ...unit, reinforced: true, equipmentCounts: { [group.id]: { [maul.id]: 4, [hammer.id]: 2 } } };
  assert.ok(!validateArmyList({ ...list, auxiliaries: [reinforced] }).errors.some((error) => error.id.startsWith("equipment-")));
  assert.deepEqual(getUnitWeapons({ ...unit, equipmentCounts: { [group.id]: { [maul.id]: 3, [hammer.id]: 0 } } }).map((weapon) => weapon.name), ["Drakebite Maul"]);
  assert.equal(getUnitWeapons(reinforced).length, 2);
  const chief = book.units.find((item) => item.name === "Terradon Chief");
  const regiment = { id: "flying", hero: chief, units: [] };
  const context = { list: { faction, regiments: [regiment] }, regiment };
  assert.ok(canUnitJoinRegiment({ ...context, unit: book.units.find((item) => item.name === "Terrawings") }));
  assert.ok(!canUnitJoinRegiment({ ...context, unit: book.units.find((item) => item.name === "Saurus Warriors") }));
  const small = book.units.find((unit) => unit.name === "Terradon Riders (2 Models)");
  assert.ok(validateArmyList({ faction, regiments: [], auxiliaries: [small] }).errors.some((error) => error.id === "undersize-Terradon Chief"));
  assert.ok(!validateArmyList({ faction, regiments: [regiment], auxiliaries: [small] }).errors.some((error) => error.id === "undersize-Terradon Chief"));
});

test("audited book characteristics and conditional wards stay distinct from base wards", () => {
  // Read independently from the photographed warscroll wheels, book pp. 70-89.
  // Columns: Move, Health, Control, Save, Ward, models, number of weapon profiles.
  const rows = {
    "Lord Kroak": [6, 12, 5, "4+", "5+", 1, 2],
    "Slann Starmaster": [6, 9, 2, "5+", "5+", 1, 1],
    "Saurus Oldblood on Carnosaur": [10, 15, 5, "4+", null, 1, 2],
    "Saurus Scar-Veteran on Carnosaur": [10, 15, 5, "4+", null, 1, 2],
    "Saurus Scar-Veteran": [5, 6, 2, "4+", null, 1, 1],
    "Saurus Scar-Veteran on Aggradon": [10, 8, 2, "4+", null, 1, 2],
    "Sunblood Pack": [5, 3, 2, "4+", null, 3, 1],
    "Saurus Astrolith Bearer": [5, 6, 5, "4+", null, 1, 1],
    "Skink Oracle on Troglodon": [10, 14, 5, "4+", null, 1, 3],
    "Blessed Tetaxi, Prophet of Tepok": [14, 10, 2, "5+", "6+", 1, 2],
    "Skink Starseer": [5, 6, 2, "4+", null, 1, 1],
    "Skink Starpriest": [8, 5, 2, "6+", null, 1, 1],
    "Skinks": [8, 1, 1, "6+", null, 10, 2],
    "Saurus Warriors": [5, 2, 1, "4+", null, 10, 1],
    "Saurus Guard": [5, 2, 1, "3+", null, 5, 1],
    "Hunters of Huanchi": [8, 1, 1, "6+", "5+", 5, 2],
    "Terrawings": [12, 2, 1, "6+", null, 3, 1],
    "Kroxigor": [6, 6, 2, "4+", null, 3, 2],
    "Kroxigor Warspawned": [6, 6, 2, "4+", null, 3, 2],
    "Aggradon Lancers": [10, 5, 2, "4+", null, 3, 2],
    "Raptadon Chargers": [12, 2, 1, "5+", null, 5, 2],
    "Raptadon Hunters": [12, 2, 1, "5+", null, 5, 3],
    "Terradon Chief": [14, 5, 2, "5+", null, 1, 2],
    "Terradon Riders": [14, 3, 1, "5+", null, 3, 2],
    "Ripperdactyl Chief": [14, 5, 2, "5+", null, 1, 2],
    "Ripperdactyl Riders": [14, 3, 1, "5+", null, 3, 2],
    "Stegadon Chief": [8, 14, 5, "4+", null, 1, 4],
    "Engine of the Gods": [8, 14, 5, "4+", null, 1, 2],
    "Stegadon": [8, 14, 5, "4+", null, 1, 3],
    "Spawn of Chotec": [5, 8, 1, "5+", null, 1, 2],
    "Bastiladon with Solar Engine": [5, 12, 5, "2+", null, 1, 3],
    "Bastiladon with Ark of Sotek": [5, 12, 5, "2+", null, 1, 3],
  };
  for (const [name, expected] of Object.entries(rows)) {
    const unit = book.units.find((item) => item.name === name);
    const { move, health, control, save, ward } = unit.profile;
    assert.deepEqual([parseInt(move), health, control, save, ward, unit.details.models, unit.weapons.length], expected, name);
  }
  const guard = book.units.find((unit) => unit.name === "Saurus Guard");
  assert.match(guard.abilities[0].effect, /INFANTRY HEROES.*combat range/);
  assert.match(guard.abilities[0].effect, /WARD \(5\+\)/);
  const stegadon = book.units.find((unit) => unit.name === "Stegadon");
  assert.equal(stegadon.abilities.find((ability) => ability.name === "Crushing Charge").phase, "Once Per Turn (Army), Your Charge Phase");
  const eye = book.battleTraits.find((ability) => ability.name === "Eye of Tepok");
  assert.match(eye.declare, /friendly SERAPHON unit to be a target/);
  assert.match(eye.effect, /^The next time each target uses/);
  assert.ok(eye.description.includes(eye.effect));
});

test("new rules reach the builder, game mode, saved lists and official import", async () => {
  const server = await createServer({ appType: "custom", logLevel: "silent", server: { middlewareMode: true, hmr: false } });
  const previousWindow = globalThis.window;
  try {
    const { default: factions } = await server.ssrLoadModule("/src/data/factions.js");
    const storage = await server.ssrLoadModule("/src/storage/armyListStorage.js");
    const { default: Builder } = await server.ssrLoadModule("/src/pages/Armybuilder.jsx");
    const { default: Realmgate } = await server.ssrLoadModule("/src/components/armybuilder/Realmgate.jsx");
    const faction = factions.find((item) => item.id === "seraphon");
    assert.equal(faction.catalogueSource.authority, "seraphon-pdf-2026");
    assert.equal(faction.manifestationLores.length > 0, true);
    assert.deepEqual(faction.spellLores.map((lore) => lore.name), ["Lore of Celestial Manipulation"]);
    const list = { id: "seraphon-test", name: "Great Plan", faction, pointsLimit: 2000,
      greatPlanStages: faction.greatPlanStages.slice(0, 3), prayerLore: faction.prayerLores[0],
      regiments: [{ id: "r1", hero: faction.units.find((unit) => unit.name.startsWith("Blessed Tetaxi")), units: [] }] };
    assert.ok(!validateArmyList(list).errors.some((error) => error.id === "great-plan-stages"));
    assert.ok(validateArmyList({ ...list, greatPlanStages: [] }).errors.some((error) => error.id === "great-plan-stages"));
    assert.ok(validateArmyList({ ...list, greatPlanStages: [list.greatPlanStages[0], list.greatPlanStages[0], list.greatPlanStages[1]] }).errors.some((error) => error.id === "great-plan-stages"));
    const values = new Map();
    globalThis.window = { localStorage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) } };
    assert.ok(storage.saveArmyLists([list]));
    const restored = storage.loadArmyListsResult().lists[0];
    assert.deepEqual(restored.greatPlanStages.map((stage) => stage.id), list.greatPlanStages.map((stage) => stage.id));
    assert.equal(restored.prayerLore.name, "Prayers to the Old Ones");
    const obsoleteLore = JSON.parse(storage.exportArmyBackup(list));
    obsoleteLore.list.spellLore = { id: "lore-of-primal-jungles" };
    const migratedLore = storage.importArmyBackup(JSON.stringify(obsoleteLore));
    assert.equal(migratedLore.spellLore, null);
    assert.equal(migratedLore.regiments[0].hero.id, list.regiments[0].hero.id);
    const backup = JSON.parse(storage.exportArmyBackup(list));
    backup.list.regiments[0].hero = { id: "saurus-oldblood", instanceId: "saved-hero" };
    backup.list.regiments[0].units = [{ id: "hunters-of-huanchi-with-starstone-bolas", instanceId: "saved-hunters", reinforced: true }];
    const migrated = storage.importArmyBackup(JSON.stringify(backup));
    assert.equal(migrated.regiments[0].hero.name, "Saurus Scar-Veteran");
    assert.equal(migrated.regiments[0].units[0].name, "Hunters of Huanchi");
    assert.equal(migrated.regiments[0].units[0].instanceId, "saved-hunters");
    assert.equal(migrated.regiments[0].units[0].reinforced, true);
    const imported = importOfficialArmyList(`Seraphon test 220/2000 pts\nSeraphon\nPrayer Lore: Prayers to the Old Ones\nGreat Plan: ${list.greatPlanStages.map((stage) => stage.name).join("; ")}\nGeneral's Regiment\nBlessed Tetaxi, Prophet of Tepok (220)`, { factions });
    assert.equal(imported.list.prayerLore.id, faction.prayerLores[0].id);
    assert.equal(imported.list.greatPlanStages.length, 3);
    const builderHtml = renderToStaticMarkup(createElement(Builder, { list }));
    const gameHtml = renderToStaticMarkup(createElement(Realmgate, { list }));
    for (const html of [builderHtml, gameHtml]) {
      assert.ok(html.includes("The Great Plan"));
      assert.ok(html.includes("Destroy the Malefactor"));
    }
    assert.ok(gameHtml.includes("Bite of Chotec"));
  } finally {
    globalThis.window = previousWindow;
    await server.close();
  }
});
