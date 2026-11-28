import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { calculateArmyPoints } from "../src/utils/armyPoints.js";

test("formation editing shows the official choice page and exact catalogue costs for every army", async () => {
  const server = await createServer({ appType: "custom", logLevel: "silent", server: { middlewareMode: true, hmr: false } });
  try {
    const { default: factions } = await server.ssrLoadModule("/src/data/factions.js");
    const { default: Selector } = await server.ssrLoadModule("/src/pages/OptionSelector.jsx");
    const { BattleFormationChoices } = await server.ssrLoadModule("/src/components/BattleFormationChoices.jsx");
    let paid = 0;
    for (const faction of factions) {
      for (const rules of [faction, ...(faction.armiesOfRenown ?? []).map((army) => army.rules)]) {
        const formations = rules.battleFormations ?? [];
        const html = renderToStaticMarkup(createElement(Selector, { variant: "formations", options: formations, list: { faction, regiments: [] } }));
        assert.ok(html.includes("CHOOSE BATTLE FORMATION"));
        assert.ok(!html.includes('aria-label="Search"'));
        for (const formation of formations) {
          const card = renderToStaticMarkup(createElement(BattleFormationChoices, { formations: [formation], selected: formation }));
          assert.ok(card.includes(formation.name.replaceAll("&", "&amp;").replaceAll("'", "&#x27;")), formation.name);
          assert.ok(card.includes('aria-pressed="true"'));
          if (Number(formation.points) > 0) { assert.ok(card.includes(`>${formation.points}pts</span>`), formation.name); paid++; }
          else assert.ok(!card.includes("aos-formation-cost"), formation.name);
        }
      }
    }
    assert.ok(paid > 0);
    const faction = factions.find((item) => item.id === "idoneth");
    const formation = faction.battleFormations.find((item) => item.name === "Akhelian Beastmasters");
    assert.equal(formation.points, 20);
    const list = { id: "formation-test", name: "Formation test", faction, regiments: [], battleFormation: formation };
    assert.equal(calculateArmyPoints(list), 20);
    const storage = new Map();
    globalThis.window = { localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) } };
    const persistence = await server.ssrLoadModule("/src/storage/armyListStorage.js");
    assert.equal(persistence.saveArmyLists([list]), true);
    const restored = persistence.loadArmyLists()[0];
    assert.equal(restored.battleFormation.id, formation.id);
    assert.equal(calculateArmyPoints(restored), 20);
    const free = faction.battleFormations.find((item) => !item.points);
    assert.equal(calculateArmyPoints({ ...restored, battleFormation: free }), 0);
  } finally { delete globalThis.window; await server.close(); }
});
