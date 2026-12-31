export type GrupoDeMods = { id: string; titulo: string; mods: { nome: string; data?: string }[] };

export const gruposDeMods: GrupoDeMods[] = [
  {
    id: 'adicionados',
    titulo: 'Adicionados',
    mods: [{ nome: 'ACM A-10 Black Viper' }, { nome: 'ACM BMP-3' }, { nome: 'ACM NIGHTSTALKER PACK' }],
  },
  {
    id: 'atualizados',
    titulo: 'Atualizados',
    mods: [{ nome: 'GRS - Modular Vests & Rigs' }, { nome: 'RHS - Content Pack 1' }, { nome: 'RHS - Content Pack 2' }, { nome: 'RHS - Status Quo' }],
  },
  {
    id: 'removidos',
    titulo: 'Removidos',
    mods: [
      { nome: 'ACM HH-60W Jolly Green II', data: '2026-12-25' },
      { nome: 'ACM MH-6J', data: '2026-12-25' },
      { nome: 'ACM VT-22 NightRunner', data: '2026-12-25' },
      { nome: 'Driftusy F-35', data: '2026-12-25' },
      { nome: 'WCS BMP-3', data: '2026-12-25' },
    ],
  },
  { id: 'em-teste', titulo: 'Em teste', mods: [] },
];
