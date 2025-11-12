import { Employee, TimesheetData, PayslipData, ATSSettings, PayslipItem } from '../types';
import {
  TABELA_INSS,
  TETO_INSS,
  TABELA_IRRF,
  DEDUCAO_DEPENDENTE_IRRF,
  DEDUCAO_SIMPLIFICADA_IRRF,
  FGTS_ALIQUOTA,
  ADICIONAL_NOTURNO_ALIQUOTA,
} from '../constants';

const calcularAnosDeServico = (dataAdmissao: string): number => {
  const admissao = new Date(dataAdmissao);
  const hoje = new Date();
  let anos = hoje.getFullYear() - admissao.getFullYear();
  const m = hoje.getMonth() - admissao.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < admissao.getDate())) {
    anos--;
  }
  return anos;
};

const calcularQuinquenio = (
  salarioBase: number,
  dataAdmissao: string,
  atsSettings: ATSSettings
): PayslipItem | null => {
  if (!atsSettings.ativo) {
    return null;
  }

  const anosDeServico = calcularAnosDeServico(dataAdmissao);
  if (anosDeServico < atsSettings.cicloAnos) {
    return null;
  }

  const numCiclos = Math.floor(anosDeServico / atsSettings.cicloAnos);
  let percentualTotal = numCiclos * atsSettings.percentualPorCiclo;

  if (!atsSettings.acumulativo && numCiclos > 1) {
    percentualTotal = atsSettings.percentualPorCiclo;
  }

  if (atsSettings.limiteMaximo && percentualTotal > atsSettings.limiteMaximo) {
    percentualTotal = atsSettings.limiteMaximo;
  }

  const valor = salarioBase * (percentualTotal / 100);

  return { descricao: `Adicional por Tempo de Serviço (${percentualTotal.toFixed(2)}%)`, valor };
};

const calcularINSS = (baseCalculo: number): { valor: number; faixa: string } => {
  const base = Math.min(baseCalculo, TETO_INSS);
  let inss = 0;
  let baseAnterior = 0;

  for (const faixa of TABELA_INSS) {
    if (base <= baseAnterior) {
      break;
    }
    const valorNaFaixa = Math.min(base, faixa.ate) - baseAnterior;
    inss += valorNaFaixa * faixa.aliquota;
    baseAnterior = faixa.ate;
  }
  
  const aliquotaEfetiva = base > 0 ? (inss / base) * 100 : 0;
  const faixaDesc = `Alíquota Efetiva ${aliquotaEfetiva.toFixed(2)}%`;

  return { valor: parseFloat(inss.toFixed(2)), faixa: faixaDesc };
};

const calcularIRRF = (baseCalculo: number, inss: number, dependentes: number): { valor: number; faixa: string, baseCalculoFinal: number } => {
  // --- Method 1: Standard Deduction ---
  const deducaoPadrao = inss + (dependentes * DEDUCAO_DEPENDENTE_IRRF);
  const baseIRRF_Padrao = baseCalculo - deducaoPadrao;
  
  const faixaPadrao = TABELA_IRRF.find(f => baseIRRF_Padrao <= f.ate) || TABELA_IRRF[TABELA_IRRF.length - 1];
  const irrfPadrao = (baseIRRF_Padrao * faixaPadrao.aliquota) - faixaPadrao.parcelaADeduzir;

  // --- Method 2: Simplified Deduction ---
  const baseIRRF_Simplificado = baseCalculo - DEDUCAO_SIMPLIFICADA_IRRF;
  
  const faixaSimplificado = TABELA_IRRF.find(f => baseIRRF_Simplificado <= f.ate) || TABELA_IRRF[TABELA_IRRF.length - 1];
  const irrfSimplificado = (baseIRRF_Simplificado * faixaSimplificado.aliquota) - faixaSimplificado.parcelaADeduzir;

  // Choose the most beneficial option (lower tax) for the employee
  if (irrfSimplificado < irrfPadrao) {
    const valorFinal = parseFloat(Math.max(0, irrfSimplificado).toFixed(2));
    const faixaDesc = valorFinal > 0 ? `${(faixaSimplificado.aliquota * 100).toFixed(2)}% (Simplificado)` : 'Isento';
    return { 
      valor: valorFinal, 
      faixa: faixaDesc,
      baseCalculoFinal: baseIRRF_Simplificado
    };
  } else {
    const valorFinal = parseFloat(Math.max(0, irrfPadrao).toFixed(2));
    const faixaDesc = valorFinal > 0 ? `${(faixaPadrao.aliquota * 100).toFixed(2)}%` : 'Isento';
    return { 
      valor: valorFinal, 
      faixa: faixaDesc,
      baseCalculoFinal: baseIRRF_Padrao
    };
  }
};

export const generatePayslip = (employee: Employee, timesheet: TimesheetData): PayslipData => {
  const proventos: PayslipItem[] = [];
  const descontos: PayslipItem[] = [];

  proventos.push({ descricao: 'Salário Base', valor: employee.salarioBase });

  const valorHora = employee.salarioBase / 220;
  const valorHE50 = timesheet.horasExtras50 * valorHora * 1.5;
  if (valorHE50 > 0) proventos.push({ descricao: `Horas Extras 50% (${timesheet.horasExtras50}h)`, valor: valorHE50 });

  const valorHE100 = timesheet.horasExtras100 * valorHora * 2.0;
  if (valorHE100 > 0) proventos.push({ descricao: `Horas Extras 100% (${timesheet.horasExtras100}h)`, valor: valorHE100 });
  
  const valorAdicionalNoturno = timesheet.adicionalNoturnoHoras * valorHora * ADICIONAL_NOTURNO_ALIQUOTA;
  if (valorAdicionalNoturno > 0) proventos.push({ descricao: `Adicional Noturno (${timesheet.adicionalNoturnoHoras}h)`, valor: valorAdicionalNoturno });

  const quinquenio = calcularQuinquenio(employee.salarioBase, employee.dataAdmissao, employee.ats);
  if (quinquenio) proventos.push(quinquenio);
  
  if (employee.adicionalLixo && employee.adicionalLixo > 0) {
    proventos.push({ descricao: 'Adicional de Lixo', valor: employee.adicionalLixo });
  }

  const valorFaltas = timesheet.faltasHoras * valorHora;
  if (valorFaltas > 0) descontos.push({ descricao: `Faltas e Atrasos (${timesheet.faltasHoras}h)`, valor: valorFaltas });

  const totalProventosBruto = proventos.reduce((acc, item) => acc + item.valor, 0);
  
  let baseCalculoINSS = employee.salarioBase + valorHE50 + valorHE100 + valorAdicionalNoturno + (employee.adicionalLixo || 0);
  if (quinquenio && employee.ats.incideINSS) {
    baseCalculoINSS += quinquenio.valor;
  }

  const { valor: inssValor, faixa: inssFaixa } = calcularINSS(baseCalculoINSS);
  if (inssValor > 0) descontos.push({ descricao: `INSS (${inssFaixa})`, valor: inssValor });
  
  const { valor: irrfValor, faixa: irrfFaixa, baseCalculoFinal: baseCalculoIRRFFinal } = calcularIRRF(baseCalculoINSS, inssValor, employee.dependentes);
  if (irrfValor > 0) descontos.push({ descricao: `IRRF (${irrfFaixa})`, valor: irrfValor });
  
  let baseCalculoFGTS = employee.salarioBase + valorHE50 + valorHE100 + valorAdicionalNoturno + (employee.adicionalLixo || 0);
  if (quinquenio && employee.ats.incideFGTS) {
    baseCalculoFGTS += quinquenio.valor;
  }
  const valorFGTS = baseCalculoFGTS * FGTS_ALIQUOTA;

  const totalDescontos = descontos.reduce((acc, item) => acc + item.valor, 0);
  const liquidoReceber = totalProventosBruto - totalDescontos;

  return {
    employee,
    mesReferencia: timesheet.mesAno,
    titulo: 'Demonstrativo de Pagamento Mensal',
    salarioBase: employee.salarioBase,
    proventos,
    descontos,
    totalProventos: totalProventosBruto,
    totalDescontos,
    liquidoReceber,
    baseCalculoINSS,
    baseCalculoFGTS,
    valorFGTS,
    baseCalculoIRRF: baseCalculoIRRFFinal,
    faixaIRRF: irrfFaixa,
  };
};


const getThirteenthBase = (employee: Employee): number => {
    let base = employee.salarioBase + (employee.adicionalLixo || 0);
    if(employee.ats.ativo && employee.ats.incide13) {
        const quinquenio = calcularQuinquenio(employee.salarioBase, employee.dataAdmissao, employee.ats);
        if(quinquenio) {
            base += quinquenio.valor;
        }
    }
    return base;
}

const getMonthsWorked = (dataAdmissao: string, year: number): number => {
    const admissao = new Date(dataAdmissao + 'T00:00:00');
    if (admissao.getFullYear() > year) return 0;
    if (admissao.getFullYear() < year) return 12;

    // Se admitido no ano corrente, calcula os meses
    // A regra é: 15 dias ou mais no mês de admissão conta como 1 mês.
    const startMonth = admissao.getDate() > 15 ? admissao.getMonth() + 1 : admissao.getMonth();
    return 12 - startMonth;
}


export const generateThirteenthFirstInstallment = (employee: Employee, year: number): PayslipData => {
    const mesesTrabalhados = getMonthsWorked(employee.dataAdmissao, year);
    const base13 = getThirteenthBase(employee);
    const valor13Proporcional = (base13 / 12) * mesesTrabalhados;
    const primeiraParcelaValor = valor13Proporcional / 2;

    const proventos: PayslipItem[] = [{ descricao: `Adiant. 13º Salário (${mesesTrabalhados}/12 avos)`, valor: primeiraParcelaValor }];
    const descontos: PayslipItem[] = [];

    const baseCalculoFGTS = primeiraParcelaValor;
    const valorFGTS = baseCalculoFGTS * FGTS_ALIQUOTA;

    return {
        employee,
        mesReferencia: `${year}-11`,
        titulo: `Demonstrativo - 1ª Parcela 13º Salário`,
        salarioBase: employee.salarioBase,
        proventos,
        descontos,
        totalProventos: primeiraParcelaValor,
        totalDescontos: 0,
        liquidoReceber: primeiraParcelaValor,
        baseCalculoINSS: 0,
        baseCalculoFGTS,
        valorFGTS,
        baseCalculoIRRF: 0,
        faixaIRRF: 'N/A',
    };
};


export const generateThirteenthSecondInstallment = (employee: Employee, year: number): PayslipData => {
    const mesesTrabalhados = getMonthsWorked(employee.dataAdmissao, year);
    const base13 = getThirteenthBase(employee);
    const valor13Proporcional = (base13 / 12) * mesesTrabalhados;
    const primeiraParcelaValor = valor13Proporcional / 2;

    const proventos: PayslipItem[] = [{ descricao: `13º Salário Integral (${mesesTrabalhados}/12 avos)`, valor: valor13Proporcional }];
    
    // Descontos incidem sobre o valor integral do 13º
    const { valor: inssValor, faixa: inssFaixa } = calcularINSS(valor13Proporcional);
    const { valor: irrfValor, faixa: irrfFaixa, baseCalculoFinal: baseCalculoIRRFFinal } = calcularIRRF(valor13Proporcional, inssValor, employee.dependentes);

    const descontos: PayslipItem[] = [
        { descricao: 'Adiant. 13º Salário (1ª Parcela)', valor: primeiraParcelaValor },
    ];
    if (inssValor > 0) descontos.push({ descricao: `INSS sobre 13º (${inssFaixa})`, valor: inssValor });
    if (irrfValor > 0) descontos.push({ descricao: `IRRF sobre 13º (${irrfFaixa})`, valor: irrfValor });
    
    const totalProventos = valor13Proporcional;
    const totalDescontos = descontos.reduce((acc, item) => acc + item.valor, 0);
    const liquidoReceber = totalProventos - totalDescontos;
    
    // FGTS é sobre a segunda parcela
    const baseCalculoFGTS = valor13Proporcional - primeiraParcelaValor;
    const valorFGTS = baseCalculoFGTS * FGTS_ALIQUOTA;

    return {
        employee,
        mesReferencia: `${year}-12`,
        titulo: `Demonstrativo - 2ª Parcela 13º Salário`,
        salarioBase: employee.salarioBase,
        proventos,
        descontos,
        totalProventos,
        totalDescontos,
        liquidoReceber,
        baseCalculoINSS: valor13Proporcional,
        baseCalculoFGTS,
        valorFGTS,
        baseCalculoIRRF: baseCalculoIRRFFinal,
        faixaIRRF: irrfFaixa,
    };
};


export const generateVacationPayslip = (employee: Employee): PayslipData => {
  const proventos: PayslipItem[] = [];
  const descontos: PayslipItem[] = [];

  const { salarioBase, adicionalLixo, dataAdmissao, ats, dependentes, vacationDays = 0, vacationSellDays = 0 } = employee;

  const now = new Date();
  const mesReferencia = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;

  if (vacationDays <= 0 && vacationSellDays <= 0) {
    return {
      employee,
      mesReferencia,
      titulo: 'Demonstrativo de Férias',
      salarioBase: employee.salarioBase,
      proventos: [{ descricao: 'Nenhum período de férias ou abono agendado.', valor: 0 }],
      descontos: [],
      totalProventos: 0,
      totalDescontos: 0,
      liquidoReceber: 0,
      baseCalculoINSS: 0,
      baseCalculoFGTS: 0,
      valorFGTS: 0,
      baseCalculoIRRF: 0,
      faixaIRRF: 'N/A',
    };
  }

  let baseCalculoVerbas = salarioBase + (adicionalLixo || 0);
  const quinquenio = calcularQuinquenio(salarioBase, dataAdmissao, ats);
  if (quinquenio && ats.incideFerias) {
    baseCalculoVerbas += quinquenio.valor;
  }
  
  const valorDia = baseCalculoVerbas / 30;

  // 1. Férias Gozadas
  const valorFeriasGozadas = valorDia * vacationDays;
  const tercoFeriasGozadas = valorFeriasGozadas / 3;
  if(valorFeriasGozadas > 0) {
    proventos.push({ descricao: `Férias Gozadas (${vacationDays} dias)`, valor: valorFeriasGozadas });
    proventos.push({ descricao: '1/3 Constitucional sobre Férias', valor: tercoFeriasGozadas });
  }

  // 2. Abono Pecuniário (Venda de Férias)
  const valorAbono = valorDia * vacationSellDays;
  const tercoAbono = valorAbono / 3;
   if(valorAbono > 0) {
    proventos.push({ descricao: `Abono Pecuniário (${vacationSellDays} dias)`, valor: valorAbono });
    proventos.push({ descricao: '1/3 sobre Abono Pecuniário', valor: tercoAbono });
  }

  const totalProventos = proventos.reduce((acc, item) => acc + item.valor, 0);
  
  // Encargos incidem apenas sobre férias gozadas + 1/3
  const baseEncargos = valorFeriasGozadas + tercoFeriasGozadas;
  
  const { valor: inssValor, faixa: inssFaixa } = calcularINSS(baseEncargos);
  if (inssValor > 0) descontos.push({ descricao: `INSS sobre Férias (${inssFaixa})`, valor: inssValor });

  const { valor: irrfValor, faixa: irrfFaixa, baseCalculoFinal: baseCalculoIRRFFinal } = calcularIRRF(baseEncargos, inssValor, dependentes);
  if (irrfValor > 0) descontos.push({ descricao: `IRRF sobre Férias (${irrfFaixa})`, valor: irrfValor });
  
  const valorFGTS = baseEncargos * FGTS_ALIQUOTA;
  const totalDescontos = descontos.reduce((acc, item) => acc + item.valor, 0);
  const liquidoReceber = totalProventos - totalDescontos;

  return {
    employee,
    mesReferencia,
    titulo: 'Demonstrativo de Férias',
    salarioBase: salarioBase,
    proventos,
    descontos,
    totalProventos,
    totalDescontos,
    liquidoReceber,
    baseCalculoINSS: baseEncargos,
    baseCalculoFGTS: baseEncargos,
    valorFGTS,
    baseCalculoIRRF: baseCalculoIRRFFinal,
    faixaIRRF: irrfFaixa,
  };
};