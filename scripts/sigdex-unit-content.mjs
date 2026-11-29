const unique = (items) => [...new Map(items.map((item) => [item.id ?? item.name, item])).values()];
const slug = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function extractUnitContent(unit) {
  const weapons = [], abilities = [], groups = [];
  function visit(value, path = "unit") {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) { value.forEach((item, index) => visit(item, `${path}-${index}`)); return; }
    if (value.name && Object.hasOwn(value, "attack") && Object.hasOwn(value, "hit") && Object.hasOwn(value, "damage")) weapons.push(value);
    if (value.superType === "Ability") abilities.push(value);
    for (const [index, group] of (value.optionSets ?? []).entries()) {
      if (!group.options?.length) continue;
      groups.push({ id: `${value.id ?? path}-${index}`, name: group.name, modelName: value.name, modelCount: Number(value.min) || 1,
        options: group.options.map((option, optionIndex) => ({ ...option, id: `${slug(option.name)}-${optionIndex}` })),
      });
    }
    for (const [key, nested] of Object.entries(value)) visit(nested, `${path}-${key}`);
  }
  visit(unit);
  const optionalWeapons = new Set(groups.flatMap((group) => group.options.flatMap((option) => (option.weapons ?? []).map((item) => item.id))));
  const optionalAbilities = new Set(groups.flatMap((group) => group.options.flatMap((option) => (option.abilities ?? []).map((item) => item.id))));
  const baseWeapons = (unit.models ?? []).flatMap((model) => ["basic", "advanced", "selected"].flatMap((section) => Object.values(model.weapons?.[section] ?? {}).flatMap((choice) => choice.weapons ?? [])));
  return { weapons: unique(weapons), abilities: unique(abilities), groups,
    baseWeaponIds: [...new Set([...baseWeapons.map((item) => item.id), ...weapons.filter((item) => !optionalWeapons.has(item.id)).map((item) => item.id)])],
    baseAbilityIds: [...new Set([...(unit.abilities ?? []).map((item) => item.id), ...abilities.filter((item) => !optionalAbilities.has(item.id)).map((item) => item.id)])],
  };
}

export function convertWeapon(profile) {
  return { id: profile.id, name: profile.name, type: Number(profile.type) === 1 ? "Ranged" : "Melee",
    ...(profile.range ? { range: profile.range } : {}), attacks: profile.attack, hit: profile.hit,
    wound: profile.wound, rend: profile.rend, damage: profile.damage, abilities: profile.abilities ?? [] };
}

export function equipmentMetadata(content, convertAbility, cleanKeyword = (value) => value) {
  return content.groups.length ? { baseWeaponIds: content.baseWeaponIds, baseAbilityIds: content.baseAbilityIds,
    equipmentOptions: content.groups.map((group) => ({ ...group, options: group.options.map((option) => ({
      id: option.id, name: option.name, points: Number(option.points) || 0,
      weapons: (option.weapons ?? []).map(convertWeapon), abilities: (option.abilities ?? []).map(convertAbility),
      keywords: (option.keywords ?? []).map((keyword) => /^[a-f0-9]{4}(?:-[a-f0-9]{4}){3}$/i.test(keyword) ? cleanKeyword(option.name).toUpperCase() : cleanKeyword(keyword)),
    })) })),
  } : {};
}
