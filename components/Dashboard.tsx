import React from 'react';
import { Employee, PayslipData, EmployeeStatus } from '../types';

interface DashboardProps {
  employees: Employee[];
  monthlyPayslips: (PayslipData | null)[];
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactElement }> = ({ title, value, icon }) => (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 flex items-center gap-4">
        <div className="bg-blue-100 text-blue-600 p-3 rounded-full">
            {icon}
        </div>
        <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-2xl font-bold text-slate-800">{value}</p>
        </div>
    </div>
);

const Dashboard: React.FC<DashboardProps> = ({ employees, monthlyPayslips }) => {
    const activeEmployees = employees.filter(e => e.status === EmployeeStatus.ATIVO);
    const totalNetPay = monthlyPayslips
        .filter((p): p is PayslipData => p !== null)
        .reduce((sum, p) => sum + p.liquidoReceber, 0);

    const formatCurrency = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

    const upcomingVacations = activeEmployees.filter(e => {
        if (!e.vacationStartDate) return false;
        const startDate = new Date(e.vacationStartDate + 'T00:00:00');
        const today = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(today.getDate() + 30);
        return startDate > today && startDate <= thirtyDaysFromNow;
    }).sort((a,b) => new Date(a.vacationStartDate!).getTime() - new Date(b.vacationStartDate!).getTime());


  if (employees.length === 0) {
       return (
            <div className="flex flex-col items-center justify-center h-[60vh] bg-white rounded-lg shadow-sm p-6 text-center">
                <h2 className="text-xl font-semibold text-slate-700">Bem-vindo ao Sistema de Folha de Ponto</h2>
                <p className="text-slate-500 mt-2">Para começar, adicione um funcionário clicando no botão "Adicionar".</p>
            </div>
       );
  }

  return (
    <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-800">Painel de Controle de RH</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <StatCard 
                title="Funcionários Ativos"
                value={activeEmployees.length}
                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
            />
             <StatCard 
                title="Custo Total (Líquido/Mês)"
                value={formatCurrency(totalNetPay)}
                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
            />
        </div>

        {upcomingVacations.length > 0 && (
             <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-700 mb-4">Férias Agendadas (Próximos 30 dias)</h3>
                <ul className="space-y-3">
                    {upcomingVacations.map(emp => (
                        <li key={emp.id} className="flex justify-between items-center text-sm p-3 bg-slate-50 rounded-md">
                            <div>
                                <p className="font-medium text-slate-800">{emp.nomeCompleto}</p>
                                <p className="text-slate-500">{emp.cargo}</p>
                            </div>
                            <div className="text-right">
                                <p className="font-semibold text-slate-700">Início: {new Date(emp.vacationStartDate + 'T00:00:00').toLocaleDateString('pt-BR')}</p>
                                <p className="text-slate-500">{emp.vacationDays} dias</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        )}
    </div>
  );
};

export default Dashboard;