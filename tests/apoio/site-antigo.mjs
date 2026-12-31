// Trechos copiados sem mudança do site antigo (tag site-estatico), para comparar com o novo.
    function emv(id, value) {
      const v = String(value);
      return id + String(v.length).padStart(2, '0') + v;
    }

    function crc16Ccitt(payload) {
      let crc = 0xffff;
      for (let i = 0; i < payload.length; i++) {
        crc ^= payload.charCodeAt(i) << 8;
        for (let bit = 0; bit < 8; bit++) {
          if ((crc & 0x8000) !== 0) crc = ((crc << 1) ^ 0x1021) & 0xffff;
          else crc = (crc << 1) & 0xffff;
        }
      }
      return crc.toString(16).toUpperCase().padStart(4, '0');
    }

    function buildPixBrCode({ pixKey, merchantName, merchantCity, amount, txid = '***' }) {
      const cleanKey = String(pixKey || '').trim();
      const cleanName = String(merchantName || 'GUARA CONFLICT')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toUpperCase().slice(0, 25);
      const cleanCity = String(merchantCity || 'BRASILIA')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toUpperCase().slice(0, 15);
      const cleanTxid = String(txid || '***')
        .replace(/[^A-Za-z0-9*]/g, '').slice(0, 25) || '***';

      const merchantAccountInfo = emv('26', emv('00', 'br.gov.bcb.pix') + emv('01', cleanKey));
      const additionalData = emv('62', emv('05', cleanTxid));

      const payloadSemCrc =
        emv('00', '01') +
        emv('01', '11') +
        merchantAccountInfo +
        emv('52', '0000') +
        emv('53', '986') +
        (Number(amount) > 0 ? emv('54', Number(amount).toFixed(2)) : '') +
        emv('58', 'BR') +
        emv('59', cleanName) +
        emv('60', cleanCity) +
        additionalData +
        '6304';

      return payloadSemCrc + crc16Ccitt(payloadSemCrc);
    }

    const SEASONS = [
      {
        id: 0, code: 'OP-01 • EGITO', label: 'TEMPORADA 1', name: 'Season One',
        date: '07/12/26', startDate: '2026-12-07', endDate: '2027-01-07',
        coords: 'TEATRO: EGITO (30.0444° N, 31.2357° E)',
        text: 'Uma nova guerra começa no Egito. Não sabemos muito sobre quem iniciou esse conflito, mas seja quem for contratou um grupo militar pesado para combater na região. Nosso objetivo é libertar a região e obter respostas.'
      },
      {
        id: 1, code: 'OP-02 • LITORAL', label: 'TEMPORADA 2', name: 'Beach war',
        date: '07/01/27', startDate: '2027-01-07', endDate: '2027-02-07',
        coords: 'TEATRO: LITORAL (EM BREVE)', text: 'EM BREVE'
      },
      {
        id: 2, code: 'OP-03 • FRONTEIRA', label: 'TEMPORADA 3', name: 'Leste Europeu',
        date: '07/02/27', startDate: '2027-02-07', endDate: '2027-03-07',
        coords: 'TEATRO: LESTE EUROPEU (EM BREVE)', text: 'EM BREVE'
      }
    ];

    const NEWS = [
      {
        dispatch: 'DESPACHO // GC-003', tag: 'MOD PRÓPRIO', date: '23/12/2026',
        title: 'Mod de Telemetria & Estatísticas no Discord em desenvolvimento',
        subtitle: 'Monitoramento automático de todos os jogadores com envio de relatórios de combate ao servidor Discord.',
        summary: 'O GUARÁ CONFLICT está desenvolvendo um mod próprio para rastrear acertos e erros de tiro, precisão e abates de inimigos, publicando tudo no Discord.',
        impact: 'Relatórios automáticos por jogador, esquadrão e operação no Discord',
        highlights: [
          { label: 'BALÍSTICA', value: 'Acertos, erros de tiro e % de precisão' },
          { label: 'COMBATE', value: 'Contagem de abates por inimigo e arma' },
          { label: 'DISCORD', value: 'Webhook com ranking e resumo pós-missão' }
        ],
        tags: ['MOD', 'DISCORD', 'ESTATÍSTICAS', 'TELEMETRIA'],
        body: 'Estamos desenvolvendo um mod proprietário para o GUARÁ CONFLICT que vai analisar o desempenho de todos os jogadores em tempo real e enviar as estatísticas completas direto para o Discord.'
      },
      {
        dispatch: 'DESPACHO // GC-001', tag: 'NOVO', date: '22/12/2026',
        title: 'Nova Loja Oficial GUARÁ CONFLICT no ar',
        subtitle: 'Portal de apoio operacional, benefícios VIP e emissão instantânea de guia PIX.',
        summary: 'VIPs, patches RHS/GRS, camiseta oficial e guia PIX já estão integrados ao carrinho da comunidade com confirmação rápida.',
        impact: 'Acesso imediato aos 5 níveis VIP, patches táticos e checkout PIX',
        highlights: [
          { label: 'VIP', value: '5 níveis configurados para a comunidade' },
          { label: 'MERCH', value: 'Patches RHS/GRS e camiseta oficial' },
          { label: 'PAGAMENTO', value: 'Guia PIX em PNG no carrinho' }
        ],
        tags: ['LOJA', 'PIX', 'VIP', 'PATCHES'],
        body: 'A loja oficial do GUARÁ CONFLICT está ativa para o servidor PVE - Brasileiro com geração de BR Code PIX (EMV + CRC16) e Guia em PNG no carrinho.'
      },
      {
        dispatch: 'DESPACHO // GC-002', tag: 'ATUALIZAÇÃO', date: '20/12/2026',
        title: 'Rotação de MODs e ajustes de estabilidade',
        subtitle: 'Revisão de pacotes, inventário e telemetria para operações de longa duração.',
        summary: 'Confira a LISTA MOD para acompanhar os pacotes adicionados, atualizados, removidos e em fase de testes no teatro operacional.',
        impact: 'Menor latência em comboios e sincronia refinada de inventário',
        highlights: [
          { label: 'ADICIONADOS', value: 'ACM A-10 Black Viper e ACM BMP-3' },
          { label: 'ATUALIZADOS', value: 'RHS e GRS Modular Vests' },
          { label: 'TESTES', value: 'Pacote HUD Operacional em avaliação' }
        ],
        tags: ['MODS', 'SERVIDOR', 'PVE', 'TELEMETRIA'],
        body: 'Atualizamos os pacotes do servidor para melhorar a estabilidade em áreas de combate intenso e preparar os próximos recursos de telemetria.'
      }
    ];

    const VIPS = [
      { level: 1, badge: 'MERCENÁRIO', name: 'VIP Nível 1', price: 25, perks: ['1 PATCH VIP', 'PATENTE SARGENTO', 'NICK HOLOGRAFICO (DISCORD)'] },
      { level: 2, badge: 'ESPECIALISTA', name: 'VIP Nível 2', price: 50, perks: ['2 PATCH VIP', 'BUNKER COMAND (DISCORD)', 'NICK HOLOGRAFICO (DISCORD)', 'PATENTE CAPITÃO'] },
      { level: 3, badge: 'GUARDIÃO', name: 'VIP Nível 3', price: 75, perks: ['3 PATCH VIP', 'BUNKER COMAND (DISCORD)', 'BUNKER COMAND (SERVER)', 'NICK HOLOGRAFICO (DISCORD)', '1 CAMISETA PERSONALIZADA OU UMA BANDEIRA', 'PATENTE MAJOR'] },
      { level: 4, badge: 'LEGIONÁRIO', name: 'VIP Nível 4', price: 100, perks: ['3 PATCH VIP', 'BUNKER COMAND (DISCORD)', 'BUNKER COMAND (SERVER)', 'NICK HOLOGRAFICO (DISCORD)', 'CAMISETA PERSONALIZADA', 'VOTAÇÃO VIP', 'TATUAGEM PERSONALIZADA', 'SORTEIOS VIP', 'PATENTE CORONEL'] },
      { level: 5, badge: 'GUARÁ WOLF', name: 'VIP Nível 5', price: 130, perks: ['4 PATCH VIP', 'BUNKER COMAND (DISCORD)', 'BUNKER COMAND (SERVER)', 'NICK HOLOGRAFICO (DISCORD)', 'VOTAÇÃO VIP', 'SORTEIOS VIP', 'TATUAGEM PERSONALIZADA', 'BANDEIRA MOVEL PERSONALIZADA', 'CAMISETA PERSONALIZADA', 'PATENTE GENERAL'] }
    ];

    const PATCHES = [
      { kind: 'rhs', name: 'Patch RHS', price: 15, desc: 'Patch oficial RHS da comunidade GUARÁ CONFLICT.' },
      { kind: 'grs', name: 'Patch GRS', price: 15, desc: 'Patch oficial GRS da comunidade GUARÁ CONFLICT.' }
    ];

    const MODS = {
      ADICIONADOS: { color: '#4ade80', items: ['ACM A-10 Black Viper', 'ACM BMP-3', 'ACM NIGHTSTALKER PACK'] },
      ATUALIZADOS: { color: '#facc15', items: ['GRS - Modular Vests & Rigs', 'RHS - Content Pack 1', 'RHS - Content Pack 2', 'RHS - Status Quo'] },
      REMOVIDOS: {
        color: '#f87171',
        items: [
          { name: 'ACM HH-60W Jolly Green II', date: '25/12/2026' },
          { name: 'ACM MH-6J', date: '25/12/2026' },
          { name: 'ACM VT-22 NightRunner', date: '25/12/2026' },
          { name: 'Driftusy F-35', date: '25/12/2026' },
          { name: 'WCS BMP-3', date: '25/12/2026' }
        ]
      },
      'EM TESTE': { color: '#c084fc', items: [] }
    };


export { buildPixBrCode, SEASONS, NEWS, VIPS, PATCHES, MODS };
