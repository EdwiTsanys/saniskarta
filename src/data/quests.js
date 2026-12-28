/**
 * Database Misi Utama (Main Quest) & Misi Sampingan (Side Quest) Fase 6.
 * Seluruh objektif dilacak secara event-driven lewat QuestSystem.
 */
export const QUEST_DATABASE = {
  mq_01_gema_prasasti: {
    id: 'mq_01_gema_prasasti',
    kind: 'main',
    giverNpcId: 'tetua_wira',
    titleKey: 'quests.mq_01_gema_prasasti.title',
    descKey: 'quests.mq_01_gema_prasasti.desc',
    objectives: [
      {
        id: 'attune_desa',
        type: 'prasasti',
        targetId: 'prasasti_desa_awal',
        required: 1,
        targetRegionId: 'desa_awal',
        labelKey: 'quests.mq_01_gema_prasasti.obj_attune_desa',
      },
      {
        id: 'enter_hutan',
        type: 'region',
        targetId: 'hutan_purba',
        required: 1,
        targetRegionId: 'hutan_purba',
        labelKey: 'quests.mq_01_gema_prasasti.obj_enter_hutan',
      },
      {
        id: 'attune_hutan',
        type: 'prasasti',
        targetId: 'prasasti_hutan_purba',
        required: 1,
        targetRegionId: 'hutan_purba',
        labelKey: 'quests.mq_01_gema_prasasti.obj_attune_hutan',
      },
    ],
    turnInNpcId: 'tetua_wira',
    turnInRegionId: 'desa_awal',
    turnInLabelKey: 'quests.mq_01_gema_prasasti.obj_report_wira',
    rewards: {
      exp: 80,
      keping: 60,
      serpihanDaya: 2,
      items: [{ itemId: 'zirah_tenun', qty: 1 }],
    },
    nextQuestId: 'mq_02_bayangan_gua',
  },
  mq_02_bayangan_gua: {
    id: 'mq_02_bayangan_gua',
    kind: 'main',
    giverNpcId: 'tetua_wira',
    titleKey: 'quests.mq_02_bayangan_gua.title',
    descKey: 'quests.mq_02_bayangan_gua.desc',
    objectives: [
      {
        id: 'defeat_guardian',
        type: 'kill',
        targetIds: ['root_guardian'],
        required: 1,
        targetRegionId: 'hutan_purba',
        labelKey: 'quests.mq_02_bayangan_gua.obj_defeat_guardian',
      },
      {
        id: 'inspect_gate',
        type: 'dungeon_gate',
        targetId: 'dungeon_gate_hutan',
        required: 1,
        targetRegionId: 'hutan_purba',
        labelKey: 'quests.mq_02_bayangan_gua.obj_inspect_gate',
      },
      {
        id: 'clear_gua_boss',
        type: 'boss',
        targetId: 'boss_maheswara_watu',
        required: 1,
        targetRegionId: 'hutan_purba',
        labelKey: 'quests.mq_02_bayangan_gua.obj_clear_boss',
      },
    ],
    turnInNpcId: 'tetua_wira',
    turnInRegionId: 'desa_awal',
    turnInLabelKey: 'quests.mq_02_bayangan_gua.obj_report_wira2',
    rewards: {
      exp: 120,
      keping: 90,
      serpihanDaya: 3,
      items: [{ itemId: 'penawar_noda', qty: 2 }],
    },
    nextQuestId: null,
  },
  sq_01_tempa_bima: {
    id: 'sq_01_tempa_bima',
    kind: 'side',
    giverNpcId: 'empu_bima',
    titleKey: 'quests.sq_01_tempa_bima.title',
    descKey: 'quests.sq_01_tempa_bima.desc',
    objectives: [
      {
        id: 'collect_inti',
        type: 'have_item',
        itemId: 'inti_noda',
        required: 2,
        targetRegionId: 'desa_awal',
        labelKey: 'quests.sq_01_tempa_bima.obj_collect_inti',
      },
      {
        id: 'forge_once',
        type: 'forge',
        required: 1,
        targetRegionId: 'desa_awal',
        labelKey: 'quests.sq_01_tempa_bima.obj_forge_once',
      },
    ],
    turnInNpcId: 'empu_bima',
    turnInRegionId: 'desa_awal',
    turnInLabelKey: 'quests.sq_01_tempa_bima.obj_report_bima',
    rewards: {
      exp: 55,
      keping: 45,
      serpihanDaya: 1,
      items: [{ itemId: 'jamu_kunyit', qty: 3 }],
    },
  },
  sq_02_rimba_sari: {
    id: 'sq_02_rimba_sari',
    kind: 'side',
    giverNpcId: 'penjelajah_sari',
    titleKey: 'quests.sq_02_rimba_sari.title',
    descKey: 'quests.sq_02_rimba_sari.desc',
    objectives: [
      {
        id: 'defeat_beasts',
        type: 'kill',
        targetIds: ['wild_boar', 'tainted_slime', 'bramble_wisp'],
        required: 3,
        targetRegionId: 'desa_awal',
        labelKey: 'quests.sq_02_rimba_sari.obj_defeat_beasts',
      },
      {
        id: 'collect_bunga',
        type: 'have_item',
        itemId: 'bunga_daya',
        required: 2,
        targetRegionId: 'desa_awal',
        labelKey: 'quests.sq_02_rimba_sari.obj_collect_bunga',
      },
    ],
    turnInNpcId: 'penjelajah_sari',
    turnInRegionId: 'desa_awal',
    turnInLabelKey: 'quests.sq_02_rimba_sari.obj_report_sari',
    rewards: {
      exp: 65,
      keping: 50,
      serpihanDaya: 1,
      items: [{ itemId: 'sandal_anyam', qty: 1 }],
    },
  },
};

export function getQuestDef(questId) {
  return QUEST_DATABASE[questId] || null;
}
