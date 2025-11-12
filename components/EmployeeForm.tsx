import React, { useState } from 'react';
import { Employee, EmployeeStatus, JornadaTrabalho, ATSSettings } from '../types';
import Modal from './Modal';
import Input from './ui/Input';
import Select from './ui/Select';
import Button from './ui/Button';
import Checkbox from './ui/Checkbox';

interface EmployeeFormProps {
  employee: Employee | null;
  onSave: (employee: Employee) => void;
  onClose: () => void;
  onDelete: (employeeId: string) => void;
}

const emptyEmployee: Omit<Employee, 'id'> = {
  nomeCompleto: '',
  cpf: '',
  rg: '',
  pisPasep: '',
  cargo: '',
  salarioBase: 0,
  adicionalLixo: 0,
  jornada: JornadaTrabalho.NORMAL,
  dataAdmissao: '',
  departamento: '',
  dependentes: 0,
  status: EmployeeStatus.ATIVO,
  ats: {
    ativo: false,
    tipo: 'quinquenio',
    cicloAnos: 5,
    percentualPorCiclo: 5,
    acumulativo: false,
    incideINSS: false,
    incideFGTS: false,
    incide13: false,
    incideFerias: false,
  },
  vacationStartDate: '',
  vacationDays: 0,
  vacationSellDays: 0,
};


const EmployeeForm: React.FC<EmployeeFormProps> = ({ employee, onSave, onClose, onDelete }) => {
  const [formData, setFormData] = useState<Employee>(employee || { ...emptyEmployee, id: '' });
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const isNumber = type === 'number';
    setFormData({ ...formData, [name]: isNumber ? parseFloat(value) || 0 : value });
  };
  
  const handleAtsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      ats: {
        ...formData.ats,
        [name]: type === 'checkbox' ? checked : (type === 'number' ? parseFloat(value) : value),
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };
  
  return (
    <Modal title={employee ? 'Editar Funcionário' : 'Adicionar Funcionário'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto p-1 pr-4">
        <h3 className="text-lg font-semibold border-b pb-2">Dados Pessoais</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Nome Completo" name="nomeCompleto" value={formData.nomeCompleto} onChange={handleChange} required />
          <Input label="CPF" name="cpf" value={formData.cpf} onChange={handleChange} required />
          <Input label="RG" name="rg" value={formData.rg} onChange={handleChange} />
          <Input label="PIS/PASEP" name="pisPasep" value={formData.pisPasep} onChange={handleChange} />
        </div>

        <h3 className="text-lg font-semibold border-b pb-2 mt-6">Dados Contratuais</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Cargo" name="cargo" value={formData.cargo} onChange={handleChange} required />
            <Input label="Departamento" name="departamento" value={formData.departamento} onChange={handleChange} />
            <Input label="Salário Base (R$)" name="salarioBase" type="number" step="0.01" value={formData.salarioBase} onChange={handleChange} required />
            <Input label="Adicional de Lixo (R$)" name="adicionalLixo" type="number" step="0.01" value={formData.adicionalLixo || 0} onChange={handleChange} />
            <Select label="Jornada de Trabalho" name="jornada" value={formData.jornada} onChange={handleChange}>
                {Object.values(JornadaTrabalho).map(j => <option key={j} value={j}>{j}</option>)}
            </Select>
            <Input label="Data de Admissão" name="dataAdmissao" type="date" value={formData.dataAdmissao} onChange={handleChange} required />
            <Input label="Nº de Dependentes (IRRF)" name="dependentes" type="number" value={formData.dependentes} onChange={handleChange} />
             <Select label="Status" name="status" value={formData.status} onChange={handleChange}>
                {Object.values(EmployeeStatus).map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
        </div>

        <h3 className="text-lg font-semibold border-b pb-2 mt-6">Agendamento de Férias</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Data de Início das Férias" name="vacationStartDate" type="date" value={formData.vacationStartDate || ''} onChange={handleChange} />
            <Input label="Dias de Férias (Gozo)" name="vacationDays" type="number" min="0" max="30" value={formData.vacationDays || 0} onChange={handleChange} />
            <Input label="Dias Vendidos (Abono)" name="vacationSellDays" type="number" min="0" max="10" value={formData.vacationSellDays || 0} onChange={handleChange} />
        </div>

        <h3 className="text-lg font-semibold border-b pb-2 mt-6">Adicional por Tempo de Serviço (ATS)</h3>
        <div className="p-4 border rounded-lg bg-gray-50 space-y-4">
            <Checkbox label="Ativar ATS (Quinquênio/Outros)" name="ativo" checked={formData.ats.ativo} onChange={handleAtsChange} />
            {formData.ats.ativo && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Percentual por Ciclo (%)" name="percentualPorCiclo" type="number" value={formData.ats.percentualPorCiclo} onChange={handleAtsChange} />
                    <Input label="Duração do Ciclo (anos)" name="cicloAnos" type="number" value={formData.ats.cicloAnos} onChange={handleAtsChange} />
                    <Checkbox label="Acumulativo" name="acumulativo" checked={formData.ats.acumulativo} onChange={handleAtsChange} />
                    <div className="col-span-full">
                        <p className="font-medium mb-2">Incidência (Base de Cálculo)</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-2">
                             <Checkbox label="INSS" name="incideINSS" checked={formData.ats.incideINSS} onChange={handleAtsChange} />
                             <Checkbox label="FGTS" name="incideFGTS" checked={formData.ats.incideFGTS} onChange={handleAtsChange} />
                             <Checkbox label="13º Salário" name="incide13" checked={formData.ats.incide13} onChange={handleAtsChange} />
                             <Checkbox label="Férias" name="incideFerias" checked={formData.ats.incideFerias} onChange={handleAtsChange} />
                        </div>
                    </div>
                </div>
            )}
        </div>
        
        <div className="flex justify-between items-center pt-6">
          <div>
            {employee && (
              <Button type="button" variant="danger" onClick={() => onDelete(employee.id)}>
                Excluir
              </Button>
            )}
          </div>
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button type="submit">Salvar</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default EmployeeForm;