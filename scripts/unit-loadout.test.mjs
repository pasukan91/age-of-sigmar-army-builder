import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { getUnitEnhancements, getUnitModelCount } from "../src/utils/unitLoadout.js";
import { getRealmgateWarscrolls } from "../src/utils/realmgate.js";
import { getUnitPoints } from "../src/utils/armyPoints.js";

test("the army viewer keeps distinct equipment and reinforcement configurations", () => {
  const unit = { id: "same-unit", name: "Same Unit", details: { models: 5 }, points: 100, artefact: { id: "first", name: "First" } };
  const other = { ...unit, artefact: { id: "second", name: "Second" } };
  const reinforced = { ...other, reinforced: true, configuredModels: 10 };
  const list = { regiments: [{ units: [unit, { ...unit, instanceId: "same-copy" }, other, reinforced] }] };
  const entries = getRealmgateWarscrolls(list);
  assert.equal(entries.length, 3);
  assert.equal(new Set(entries.map((entry) => entry.id)).size, 3);
  assert.deepEqual(entries.map((entry) => getUnitEnhancements(entry.item)[0].name), ["First", "Second", "Second"]);
  assert.equal(getUnitModelCount(reinforced), 10);
  assert.equal(getUnitPoints(reinforced), 200);
});

test("the configured selection matches the roster, warscroll and saved army", async () => {
  const server = await createServer({ appType: "custom", logLevel: "silent", server: { middlewareMode: true, hmr: false } });
  const values = new Map();
  const storage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  globalThis.window = { localStorage: storage };
  try {
    const { default: Config } = await server.ssrLoadModule("/src/pages/unitConfig.jsx");
    const { default: Warscroll } = await server.ssrLoadModule("/src/pages/unitWarscroll.jsx");
    const { UnitCard } = await server.ssrLoadModule("/src/components/armybuilder/RegimentSection.jsx");
    const { default: Viewer } = await server.ssrLoadModule("/src/components/armybuilder/Realmgate.jsx");
    const pox = { id: "chosen-pox", name: "Chosen Pox", points: 15, phase: "Passive", description: "Equipped effect" };
    const unit = { id: "test-unit", instanceId: "test-copy", name: "Test Unit", points: 100, keywords: ["Maggotkin of Nurgle", "Infantry"], rules: { canBeReinforced: true }, details: { models: 5 }, reinforced: true, configuredModels: 10, plaguefathersPox: pox };
    const faction = { id: "nurgle", units: [unit], plaguefathersPoxes: [pox] };
    const list = { faction, pointsLimit: 2000, regiments: [{ id: "regiment", units: [unit] }] };
    for (const [Component, props] of [[Config, { unit, faction, list, mode: "editUnit" }], [UnitCard, { unit, points: getUnitPoints(unit) }], [Warscroll, { unit }], [Viewer, { list }]]) {
      const html = renderToStaticMarkup(createElement(Component, props));
      assert.ok(html.includes("Chosen Pox"), Component.name);
      assert.match(html, /215(?:pts| pts| Points)/, Component.name);
    }
    const { default: factions } = await server.ssrLoadModule("/src/data/factions.js");
    const persistence = await server.ssrLoadModule("/src/storage/armyListStorage.js");
    const lumineth = factions.find((item) => item.id === "lumineth");
    const manoeuvre = lumineth.aqshyEnhancements.find((item) => (item.enhancementCategory ?? item.groupName) === "Flawless Manoeuvres");
    assert.ok(manoeuvre, "exercise the previously omitted saved enhancement");
    const infantry = lumineth.units.find((item) => item.details?.enhancementCategories?.includes("Flawless Manoeuvres"));
    const savedUnit = { ...infantry, instanceId: "lumineth-copy", flawlessManoeuvre: manoeuvre, reinforced: true, configuredModels: 2 * Number(infantry.details.models) };
    assert.equal(persistence.saveArmyLists([{ id: "loadout-test", name: "Loadout test", faction: lumineth, allianceId: "order", regiments: [{ id: "saved-regiment", hero: { ...lumineth.units.find((item) => item.rules?.hero), instanceId: "leader" }, units: [savedUnit] }] }]), true);
    const restored = persistence.loadArmyLists()[0].regiments[0].units[0];
    assert.equal(restored.specialEnhancements["Flawless Manoeuvres"].id, manoeuvre.id);
    assert.equal(restored.flawlessManoeuvre, null);
    assert.equal(getUnitModelCount(restored), getUnitModelCount(savedUnit));
    assert.equal(getUnitPoints(restored), getUnitPoints(savedUnit));
    assert.deepEqual(getUnitEnhancements(restored).map((item) => item.id), getUnitEnhancements(savedUnit).map((item) => item.id));
  } finally {
    delete globalThis.window;
    await server.close();
  }
});
