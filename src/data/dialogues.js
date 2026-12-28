/**
 * Pembangun pohon dialog bercabang untuk 4 NPC Desa Awal.
 * Dinamis berdasarkan status Quest (tersedia, aktif, siap serah, selesai) serta aksi khusus
 * (Penukaran Serpihan Daya, Reset Atribut, Buka Meja Tempa, & pembukaan entri Discovery Lore).
 */
export function buildDialogueForNpc(npcId, { questSystem }) {
  if (npcId === 'tetua_wira') {
    const mq1Ready = questSystem.isReadyToTurnIn('mq_01_gema_prasasti');
    const mq1Avail = questSystem.canAccept('mq_01_gema_prasasti');
    const mq2Ready = questSystem.isReadyToTurnIn('mq_02_bayangan_gua');

    const choices = [];
    if (mq1Ready) {
      choices.push({
        labelKey: 'dialogue.wira.choiceTurnInMq1',
        action: { type: 'complete_quest', questId: 'mq_01_gema_prasasti', autoAcceptNext: true },
        replyLines: ['dialogue.wira.mq1Complete1', 'dialogue.wira.mq1Complete2'],
      });
    } else if (mq1Avail) {
      choices.push({
        labelKey: 'dialogue.wira.choiceAcceptMq1',
        action: { type: 'accept_quest', questId: 'mq_01_gema_prasasti', unlockDiscovery: 'disc_lore_genta_bende' },
        replyLines: ['dialogue.wira.askPrasasti'],
      });
    }

    if (mq2Ready) {
      choices.push({
        labelKey: 'dialogue.wira.choiceTurnInMq2',
        action: { type: 'complete_quest', questId: 'mq_02_bayangan_gua', autoAcceptNext: true },
        replyLines: ['dialogue.wira.mq2Complete1'],
      });
    }

    choices.push({
      labelKey: 'dialogue.wira.choiceAskLore',
      action: { type: 'unlock_discoveries', ids: ['disc_lore_banyu_urip', 'disc_lore_genta_bende'] },
      replyLines: ['dialogue.wira.lore1', 'dialogue.wira.lore2'],
    });
    choices.push({ labelKey: 'dialogue.closeBtn', action: { type: 'close' } });

    return {
      npcId,
      lines: ['dialogue.wira.greet1', 'dialogue.wira.greet2'],
      choices,
    };
  }

  if (npcId === 'penjaga_darin') {
    return {
      npcId,
      lines: ['dialogue.darin.greet1', 'dialogue.darin.greet2'],
      choices: [
        {
          labelKey: 'dialogue.darin.choiceTradePenawar',
          action: { type: 'trade_serpihan', cost: 1, itemId: 'penawar_noda', qty: 2 },
        },
        {
          labelKey: 'dialogue.darin.choiceTradeRelic',
          action: { type: 'trade_serpihan', cost: 3, itemId: 'relik_embun', qty: 1 },
        },
        {
          labelKey: 'dialogue.darin.choiceResetStat',
          action: { type: 'reset_stats', cost: 2 },
        },
        {
          labelKey: 'dialogue.darin.choiceHint',
          action: { type: 'unlock_discoveries', ids: ['disc_lore_penjaga_lugu', 'disc_lore_watu_layar'] },
          replyLines: ['dialogue.darin.hint1', 'dialogue.darin.hint2'],
        },
        { labelKey: 'dialogue.closeBtn', action: { type: 'close' } },
      ],
    };
  }

  if (npcId === 'empu_bima') {
    const sq1Ready = questSystem.isReadyToTurnIn('sq_01_tempa_bima');
    const sq1Avail = questSystem.canAccept('sq_01_tempa_bima');

    const choices = [
      { labelKey: 'dialogue.bima.choiceOpenForge', action: { type: 'open_modal', modal: 'craft' } },
    ];
    if (sq1Ready) {
      choices.push({
        labelKey: 'dialogue.bima.choiceTurnInSq1',
        action: { type: 'complete_quest', questId: 'sq_01_tempa_bima' },
        replyLines: ['dialogue.bima.sq1Done'],
      });
    } else if (sq1Avail) {
      choices.push({
        labelKey: 'dialogue.bima.choiceAcceptSq1',
        action: { type: 'accept_quest', questId: 'sq_01_tempa_bima' },
        replyLines: ['dialogue.bima.sq1Give'],
      });
    }
    choices.push({ labelKey: 'dialogue.closeBtn', action: { type: 'close' } });

    return {
      npcId,
      lines: ['dialogue.bima.greet1', 'dialogue.bima.greet2'],
      choices,
    };
  }

  if (npcId === 'penjelajah_sari') {
    const sq2Ready = questSystem.isReadyToTurnIn('sq_02_rimba_sari');
    const sq2Avail = questSystem.canAccept('sq_02_rimba_sari');

    const choices = [];
    if (sq2Ready) {
      choices.push({
        labelKey: 'dialogue.sari.choiceTurnInSq2',
        action: { type: 'complete_quest', questId: 'sq_02_rimba_sari' },
        replyLines: ['dialogue.sari.sq2Done'],
      });
    } else if (sq2Avail) {
      choices.push({
        labelKey: 'dialogue.sari.choiceAcceptSq2',
        action: { type: 'accept_quest', questId: 'sq_02_rimba_sari' },
        replyLines: ['dialogue.sari.sq2Give'],
      });
    }
    choices.push({
      labelKey: 'dialogue.sari.choiceAskForest',
      replyLines: ['dialogue.sari.forestTip'],
    });
    choices.push({ labelKey: 'dialogue.closeBtn', action: { type: 'close' } });

    return {
      npcId,
      lines: ['dialogue.sari.greet1', 'dialogue.sari.greet2'],
      choices,
    };
  }

  if (npcId === 'juragan_bahari') {
    const mq3Ready = questSystem.isReadyToTurnIn('mq_03_gema_pesisir');
    const mq3Avail = questSystem.canAccept('mq_03_gema_pesisir');

    const choices = [];
    if (mq3Ready) {
      choices.push({
        labelKey: 'dialogue.bahari.choiceTurnInMq3',
        action: { type: 'complete_quest', questId: 'mq_03_gema_pesisir', unlockDiscovery: 'disc_lore_watu_layar' },
        replyLines: ['dialogue.bahari.mq3Done'],
      });
    } else if (mq3Avail) {
      choices.push({
        labelKey: 'dialogue.bahari.choiceAcceptMq3',
        action: { type: 'accept_quest', questId: 'mq_03_gema_pesisir', unlockDiscovery: 'disc_lore_watu_layar' },
        replyLines: ['dialogue.bahari.mq3Give'],
      });
    }

    choices.push({
      labelKey: 'dialogue.bahari.choiceAskWatuLayar',
      action: { type: 'unlock_discoveries', ids: ['disc_lore_watu_layar'] },
      replyLines: ['dialogue.bahari.lore1', 'dialogue.bahari.lore2'],
    });
    choices.push({
      labelKey: 'dialogue.bahari.choiceTradeGulai',
      action: { type: 'trade_serpihan', cost: 2, itemId: 'gulai_kakap', qty: 1 },
    });
    choices.push({ labelKey: 'dialogue.closeBtn', action: { type: 'close' } });

    return {
      npcId,
      lines: ['dialogue.bahari.greet1', 'dialogue.bahari.greet2'],
      choices,
    };
  }

  return {
    npcId,
    lines: [],
    choices: [{ labelKey: 'dialogue.closeBtn', action: { type: 'close' } }],
  };
}
