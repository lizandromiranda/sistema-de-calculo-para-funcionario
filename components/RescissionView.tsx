import React, { useState } from 'react';
import { Employee, CompanySettings, PayslipData, RescissionDetails } from '../types';
import Button from './ui/Button';
import Input from './ui/Input';
import Select from './ui/Select';
import Checkbox from './ui/Checkbox';
import Payslip from './Payslip';

interface RescissionViewProps {
  employee: Employee;
  companySettings: CompanySettings;
  generateRescissionPayslip: (employee: Employee, details: RescissionDetails) => PayslipData;
}

const today = new Date().toISOString().slice(0, 10);
const daysInMonth = new Date(today.slice(0, 7) + '-01T00:00:00').getDate();


const initialDetails: RescissionDetails = {
    motivo: 'dispensa_sem_justa_causa',
    dataRescisao: today,
    diasTrabalhadosMes: daysInMonth,
    avisoPrevio: 'indenizado',
    feriasVencidasNaoGozadas: false,
    saldoFgts: 0
};

const RescissionView: React.FC<RescissionViewProps> = ({ employee, companySettings, generateRescissionPayslip }) => {
    const [details, setDetails] = useState<RescissionDetails>(initialDetails);
    const [rescissionPayslip, setRescissionPayslip] = useState<PayslipData | null>(null);

    const handleDetailsChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        if (type === 'checkbox') {
            const { checked } = e.target as HTMLInputElement;
            setDetails(prev => ({...prev, [name]: checked }));
        } else {
            const isNumber = type === 'number';
            setDetails(prev => ({ ...prev, [name]: isNumber ? parseFloat(value) || 0 : value }));
        }
    };
    
    const handleCalculate = () => {
        const result = generateRescissionPayslip(employee, details);
        setRescissionPayslip(result);
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6 md:p-8 border border-slate-200">
                <h2 className="text-2xl font-bold text-slate-800 mb-4">Cálculo de Rescisão Contratual</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Select label="Motivo da Rescisão" name="motivo" value={details.motivo} onChange={handleDetailsChange}>
                        <option value="dispensa_sem_justa_causa">Dispensa sem Justa Causa</option>
                        <option value="pedido_demissao">Pedido de Demissão</option>
                        <option value="dispensa_com_justa_causa">Dispensa com Justa Causa</option>
                        <option value="termino_contrato_experiencia">Término de Contrato</option>
                        <option value="acordo_comum">Acordo Comum (Art. 484-A)</option>
                    </Select>

                     <Select label="Aviso Prévio" name="avisoPrevio" value={details.avisoPrevio} onChange={handleDetailsChange}>
                        <option value="indenizado">Indenizado (pelo empregador)</option>
                        <option value="trabalhado">Trabalhado</option>
                        <option value="nao_cumprido_empregado">Não cumprido (descontado do empregado)</option>
                        <option value="dispensado">Dispensado</option>
                    </Select>
                    
                    <Input label="Data da Rescisão" name="dataRescisao" type="date" value={details.dataRescisao} onChange={handleDetailsChange} required />

                    <Input label="Dias Trabalhados no Mês" name="diasTrabalhadosMes" type="number" value={details.diasTrabalhadosMes} onChange={handleDetailsChange} required />
                    
                    <Input label="Saldo do FGTS (para multa)" name="saldoFgts" type="number" step="0.01" value={details.saldoFgts} onChange={handleDetailsChange} />
                    
                    <div className="flex items-center pt-5">
                       <Checkbox label="Possui Férias Vencidas e Não Gozadas?" name="feriasVencidasNaoGozadas" checked={details.feriasVencidasNaoGozadas} onChange={handleDetailsChange} />
                    </div>

                </div>
                <div className="mt-6 border-t pt-4 flex justify-end">
                    <Button onClick={handleCalculate} size="lg">Calcular Rescisão</Button>
                </div>
            </div>

            {rescissionPayslip && (
                <div>
                     <h3 className="text-xl font-bold text-slate-800 mb-4">Termo de Rescisão</h3>
                     <Payslip payslip={rescissionPayslip} companySettings={companySettings} />
                </div>
            )}
        </div>
    );
};

export default RescissionView;