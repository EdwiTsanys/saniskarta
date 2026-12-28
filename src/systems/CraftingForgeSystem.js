import { BALANCE_CONFIG } from '../config/balanceConfig.js';
import { EVENTS } from '../config/constants.js';
import { eventBus } from '../core/EventBus.js';
import { getAnyItemDef } from '../data/itemRegistry.js';
import { CRAFT_RECIPES, getForgeRequirements } from '../data/recipes.js';

/**
 * CraftingForgeSystem (Keputusan #09):
 * - Craft Tier (senjata, zirah, aksesori, jamu Nusantara) dengan validasi bahan & slot aman
 * - Tempa Ringan (+1 s/d +5) dengan tingkat keberhasilan 100% tanpa risiko gagal/rusak
 */
export class CraftingForgeSystem {
  getRecipes() {
    return CRAFT_RECIPES;
  }

  canCraft(recipeId, inventory, economy) {
    const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, reason: 'missing_recipe' };

    if (!economy.hasKeping(recipe.kepingCost)) {
      return { ok: false, reason: 'no_keping', recipe };
    }
    for (const req of recipe.materials) {
      if (inventory.countItem(req.itemId) < req.qty) {
        return { ok: false, reason: 'no_materials', recipe };
      }
    }
    if (!inventory.canFit(recipe.outputId, recipe.outputQty)) {
      return { ok: false, reason: 'bag_full', recipe };
    }

    return { ok: true, recipe };
  }

  craft(recipeId, inventory, economy) {
    const check = this.canCraft(recipeId, inventory, economy);
    if (!check.ok) return check;

    const { recipe } = check;
    // Validasi tuntas sebelum pemotongan atomik
    economy.spendKeping(recipe.kepingCost);
    for (const req of recipe.materials) {
      inventory.removeItem(req.itemId, req.qty);
    }

    const addRes = inventory.addItem(recipe.outputId, recipe.outputQty, { allowPending: false });
    const outputDef = getAnyItemDef(recipe.outputId);

    eventBus.emit(EVENTS.ITEM_CRAFTED, {
      recipeId: recipe.id,
      itemId: recipe.outputId,
      qty: recipe.outputQty,
    });

    return { ok: addRes.ok, recipe, outputDef };
  }

  canForge(target, inventory, economy) {
    if (!target || !target.ref) return { ok: false, reason: 'invalid_target' };
    if (target.forgeLevel >= BALANCE_CONFIG.EQUIPMENT.MAX_FORGE_LEVEL) {
      return { ok: false, reason: 'max_forge' };
    }

    const req = getForgeRequirements(target.forgeLevel);
    if (!economy.hasKeping(req.kepingCost)) {
      return { ok: false, reason: 'no_keping', req };
    }
    for (const mat of req.materials) {
      if (inventory.countItem(mat.itemId) < mat.qty) {
        return { ok: false, reason: 'no_materials', req };
      }
    }

    return { ok: true, req };
  }

  forge(target, inventory, economy, equipmentSystem) {
    const check = this.canForge(target, inventory, economy);
    if (!check.ok) return check;

    const { req } = check;
    economy.spendKeping(req.kepingCost);
    for (const mat of req.materials) {
      inventory.removeItem(mat.itemId, mat.qty);
    }

    // Tempa selalu 100% berhasil (Keputusan #09)
    target.ref.forgeLevel = req.nextLevel;
    target.forgeLevel = req.nextLevel;

    if (target.source === 'equipped') {
      equipmentSystem._emit();
    } else {
      inventory._emit();
    }

    eventBus.emit(EVENTS.ITEM_FORGED, {
      uid: target.uid,
      itemId: target.itemId,
      forgeLevel: req.nextLevel,
    });

    return { ok: true, forgeLevel: req.nextLevel, itemId: target.itemId };
  }
}

export const craftingForgeSystem = new CraftingForgeSystem();
