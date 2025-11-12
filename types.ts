export enum JornadaTrabalho {
  NORMAL = "Normal (44h semanais)",
  ESCALA_12x36 = "Escala 12x36",
}

export enum EmployeeStatus {
  ATIVO = "Ativo",
  INATIVO = "Inativo",
}

export interface ATSSettings {
  ativo: boolean;
  tipo: 'quinquenio' | 'bienio' | 'trienio';
  cicloAnos: number;
  percentualPorCiclo: number;
  acumulativo: boolean;
  limiteMaximo?: number;
  incideINSS: boolean;
  incideFGTS: boolean;
  incide13: boolean;
  incideFerias: boolean;
}

export interface Employee {
  id: string;
  nomeCompleto: string;
  cpf: string;
  rg: string;
  pisPasep: string;
  cargo: string;
  salarioBase: number;
  adicionalLixo: number;
  jornada: JornadaTrabalho;
  dataAdmissao: string; // YYYY-MM-DD
  departamento: string;
  dependentes: number;
  status: EmployeeStatus;
  ats: ATSSettings;
  vacationStartDate?: string; // YYYY-MM-DD
  vacationDays?: number;
  vacationSellDays?: number;
}

export interface TimesheetEntry {
  day: number;
  entryTime: string; // HH:mm
  breakStart: string; // HH:mm
  breakEnd: string; // HH:mm
  exitTime: string; // HH:mm
}

export interface TimesheetData {
  id: string; // employeeId-YYYY-MM
  employeeId: string;
  mesAno: string; // YYYY-MM
  entries: TimesheetEntry[];
  calculaHorasExtras: boolean;
  // Summary fields that feed the payslip
  horasExtras50: number;
  horasExtras100: number;
  adicionalNoturnoHoras: number;
  faltasHoras: number;
}


export interface PayslipItem {
  descricao: string;
  valor: number;
}

export interface PayslipData {
  employee: Employee;
  mesReferencia: string;
  titulo: string;
  salarioBase: number;
  proventos: PayslipItem[];
  descontos: PayslipItem[];
  totalProventos: number;
  totalDescontos: number;
  liquidoReceber: number;
  baseCalculoINSS: number;
  baseCalculoFGTS: number;
  valorFGTS: number;
  baseCalculoIRRF: number;
  faixaIRRF: string;
}

// Novos Tipos
export type VacationStatus = 'Aquisitivo' | 'Disponível' | 'Vencendo' | 'Vencida';

export interface VacationStatusInfo {
  status: VacationStatus;
  description: string;
}

export interface EmployeeWithStatus extends Employee {
  vacationStatus: VacationStatusInfo;
}

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  message: string;
  type: ToastType;
}

export interface CompanySettings {
  name: string;
  logoSvg: string;
}

export interface RescissionDetails {
    motivo: 'pedido_demissao' | 'dispensa_sem_justa_causa' | 'dispensa_com_justa_causa' | 'termino_contrato_experiencia' | 'acordo_comum';
    dataRescisao: string; // YYYY-MM-DD
    diasTrabalhadosMes: number;
    avisoPrevio: 'trabalhado' | 'indenizado' | 'dispensado' | 'nao_cumprido_empregado';
    feriasVencidasNaoGozadas: boolean;
    saldoFgts: number;
}