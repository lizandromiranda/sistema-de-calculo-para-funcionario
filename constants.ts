// Valores e tabelas baseados na legislação projetada para 2025.
// Estes valores devem ser atualizados anualmente.

// Tabela de contribuição INSS (Projeção 2025)
export const TABELA_INSS = [
  { ate: 1518.00, aliquota: 0.075, deducao: 0 },
  { ate: 2793.88, aliquota: 0.09, deducao: 22.77 },
  { ate: 4190.83, aliquota: 0.12, deducao: 106.59 },
  { ate: 8157.41, aliquota: 0.14, deducao: 190.41 },
];
export const TETO_INSS = 8157.41;

// Tabela de Imposto de Renda Retido na Fonte (IRRF) (Projeção 2025)
export const TABELA_IRRF = [
  { ate: 2380.00, aliquota: 0, parcelaADeduzir: 0 },
  { ate: 2967.98, aliquota: 0.075, parcelaADeduzir: 178.50 },
  { ate: 3938.60, aliquota: 0.15, parcelaADeduzir: 401.10 },
  { ate: 4897.91, aliquota: 0.225, parcelaADeduzir: 696.49 },
  { ate: Infinity, aliquota: 0.275, parcelaADeduzir: 941.39 },
];

export const DEDUCAO_DEPENDENTE_IRRF = 199.07;
// O desconto simplificado é uma alternativa às deduções padrão (INSS, dependentes).
// Valor de 25% sobre o teto da faixa de isenção (2380.00 * 0.25)
export const DEDUCAO_SIMPLIFICADA_IRRF = 595.00; 

export const FGTS_ALIQUOTA = 0.08;
export const ADICIONAL_NOTURNO_ALIQUOTA = 0.20;