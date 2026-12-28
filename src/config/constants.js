export const GAME_TITLE = 'SANISKARA';
export const GAME_VERSION = '1.0.0';
export const SAVE_SCHEMA_VERSION = 1;

export const VIEWPORT = {
  WIDTH: 960,
  HEIGHT: 540,
  TILE_SIZE: 16,
  WORLD_ZOOM: 2.5,
};

export const SCENES = {
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  TITLE: 'TitleScene',
  CHARACTER_CREATE: 'CharacterCreateScene',
  PROLOGUE: 'PrologueScene',
  WORLD: 'WorldScene',
  DUNGEON: 'DungeonScene',
  HOME: 'HomeScene',
  UI: 'UIScene',
};

export const STORAGE_KEYS = {
  SAVE_DATA: 'saniskara_save_v1',
  SETTINGS: 'saniskara_settings_v1',
};

export const LANGUAGES = {
  ID: 'id',
  EN: 'en',
};

export const DEFAULT_LANGUAGE = LANGUAGES.ID;

export const DIRECTIONS = {
  DOWN: 'down',
  UP: 'up',
  LEFT: 'left',
  RIGHT: 'right',
};

export const STATUS_TYPES = {
  POISON: 'poison',
  BURN: 'burn',
  STAGGER: 'stagger',
  NODA: 'noda',
};

export const WEATHER_TYPES = {
  CLEAR: 'clear',
  CLOUDY: 'cloudy',
  LIGHT_RAIN: 'light_rain',
  HEAVY_RAIN: 'heavy_rain',
};

export const RARITIES = {
  COMMON: 'common',
  UNCOMMON: 'uncommon',
  RARE: 'rare',
  EPIC: 'epic',
  LEGENDARY: 'legendary',
};

export const RARITY_COLORS = {
  [RARITIES.COMMON]: '#d8d4c8',
  [RARITIES.UNCOMMON]: '#67d156',
  [RARITIES.RARE]: '#4de1c1',
  [RARITIES.EPIC]: '#b67cff',
  [RARITIES.LEGENDARY]: '#f4c96b',
};

export const ITEM_CATEGORIES = {
  EQUIPMENT: 'equipment',
  CONSUMABLE: 'consumable',
  MATERIAL: 'material',
  KEY_ITEM: 'key_item',
};

export const EQUIP_SLOTS = [
  'weaponPrimary',
  'weaponSecondary',
  'head',
  'body',
  'feet',
  'accessory',
  'relic',
];

export const EVENTS = {
  LANGUAGE_CHANGED: 'core:language_changed',
  SETTINGS_CHANGED: 'core:settings_changed',
  SAVE_UPDATED: 'core:save_updated',
  SAVE_RESET: 'core:save_reset',
  SCENE_CHANGED: 'core:scene_changed',
  MODAL_CHANGED: 'ui:modal_changed',
  UI_OPEN_SETTINGS: 'ui:open_settings',
  UI_CLOSE_SETTINGS: 'ui:close_settings',
  UI_OPEN_MODAL: 'ui:open_modal',
  UI_CLOSE_MODAL: 'ui:close_modal',
  UI_TOAST: 'ui:toast',
  RETURN_TO_TITLE: 'nav:return_to_title',
  // Combat events
  PLAYER_STATS_UPDATED: 'combat:player_stats_updated',
  PLAYER_WEAPON_SWAPPED: 'combat:player_weapon_swapped',
  PLAYER_SKILL_USED: 'combat:player_skill_used',
  PLAYER_PERFECT_DODGE: 'combat:player_perfect_dodge',
  PLAYER_DEFEATED: 'combat:player_defeated',
  PLAYER_LEVELED_UP: 'progression:player_leveled_up',
  PLAYER_USE_QUICK_SLOT: 'inventory:use_quick_slot',
  ENEMY_DAMAGED: 'combat:enemy_damaged',
  ENEMY_DEFEATED: 'combat:enemy_defeated',
  // Progression, Inventory, Equipment, Economy, Crafting
  INVENTORY_UPDATED: 'inventory:updated',
  EQUIPMENT_UPDATED: 'equipment:updated',
  ECONOMY_UPDATED: 'economy:updated',
  ITEM_ACQUIRED: 'inventory:item_acquired',
  ITEM_CRAFTED: 'craft:item_crafted',
  ITEM_FORGED: 'craft:item_forged',
  // World, Regions, Fast Travel, Environment (Fase 5)
  REGION_ENTERED: 'world:region_entered',
  REGION_UNLOCKED: 'world:region_unlocked',
  PRASASTI_ACTIVATED: 'world:prasasti_activated',
  FAST_TRAVEL_REQUEST: 'world:fast_travel_request',
  TIME_WEATHER_UPDATED: 'world:time_weather_updated',
  // NPC, Dialogue, Quest & Discovery Journal (Fase 6)
  NPC_TALKED: 'social:npc_talked',
  DIALOGUE_OPEN: 'ui:dialogue_open',
  DIALOGUE_CLOSED: 'ui:dialogue_closed',
  QUEST_ACCEPTED: 'quest:accepted',
  QUEST_UPDATED: 'quest:updated',
  QUEST_COMPLETED: 'quest:completed',
  DISCOVERY_UNLOCKED: 'discovery:unlocked',
  DUNGEON_GATE_INSPECTED: 'world:dungeon_gate_inspected',
  // Dungeon & Boss Multi-Fase (Fase 7)
  DUNGEON_ENTER_REQUEST: 'dungeon:enter_request',
  DUNGEON_EXIT_REQUEST: 'dungeon:exit_request',
  BOSS_HUD_UPDATE: 'boss:hud_update',
  BOSS_HUD_HIDE: 'boss:hud_hide',
  BOSS_CLEARED: 'boss:cleared',
  // Home, Life Activities & Audio (Fase 8)
  HOME_ENTER_REQUEST: 'home:enter_request',
  HOME_EXIT_REQUEST: 'home:exit_request',
  HOME_UPDATED: 'home:updated',
  HOME_ACTIVITY_OPEN: 'ui:home_activity_open',
  FISHING_START: 'life:fishing_start',
  FISH_CAUGHT: 'life:fish_caught',
  COOKING_COMPLETED: 'life:cooking_completed',
  SFX_PLAY: 'audio:sfx_play',
  // Achievements & Titles (v1.1)
  ACHIEVEMENT_UNLOCKED: 'achievement:unlocked',
  ACHIEVEMENT_UPDATED: 'achievement:updated',
  // Village Shop & Home Upgrade (v1.2)
  SHOP_OPEN: 'ui:shop_open',
  SHOP_TRANSACTION: 'shop:transaction',
  HOME_UPGRADED: 'home:upgraded',
};

export const PALETTE = {
  BG_NIGHT: 0x101d1c,
  BG_FOREST_DEEP: 0x182f2b,
  TROPICAL_LEAF: 0x3b7a57,
  TROPICAL_SUN: 0xf4c96b,
  WOOD_DARK: 0x261a14,
  WOOD_MID: 0x452d20,
  WOOD_BORDER: 0xc9a152,
  PARCHMENT: 0xf3ead3,
  PARCHMENT_MUTED: 0xc9be9f,
  DAYA_CYAN: 0x4de1c1,
  NODA_VIOLET: 0x8b4bc9,
  HP_RED: 0xd94e4e,
  STAMINA_GREEN: 0x8fd14f,
  POISON_GREEN: 0x67d156,
  BURN_ORANGE: 0xf27d3b,
  STAGGER_GOLD: 0xf7d154,
  DANGER_RED: 0xb83b3b,
};
