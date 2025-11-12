import React from 'react';
import { PayslipData, CompanySettings } from '../types';
import Button from './ui/Button';

const formatCurrency = (value: number) => {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

interface PayslipProps {
  payslip: PayslipData;
  companySettings: CompanySettings;
  isBulkView?: boolean;
}

const Payslip: React.FC<PayslipProps> = ({ payslip, companySettings, isBulkView = false }) => {
  const { employee } = payslip;
  
  const [year, month] = payslip.mesReferencia.split('-');
  const formattedMonthYear = new Date(parseInt(year), parseInt(month) - 1).toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
  const admissionDate = new Date(employee.dataAdmissao + 'T00:00:00').toLocaleDateString('pt-BR');

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 md:p-8 print:shadow-none border border-slate-200">
      {/* Header */}
      <header className="flex justify-between items-center pb-4 mb-4 border-b-2 border-slate-200">
        <div className="flex items-center gap-4">
          <div 
            className="h-8 w-8 text-white bg-blue-600 flex items-center justify-center rounded-lg shadow-md"
            dangerouslySetInnerHTML={{ __html: companySettings.logoSvg || ''}}
          />
          <div>
            <h2 className="text-lg font-bold text-slate-800">{companySettings.name}</h2>
            <p className="text-sm text-slate-500">DEMONSTRATIVO DE PAGAMENTO</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-semibold text-slate-600">Referência</p>
          <p className="text-slate-800 capitalize">{formattedMonthYear}</p>
        </div>
      </header>

      {/* Employee Info */}
      <section className="mb-6">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3 text-sm p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div><strong className="block text-slate-500 text-xs font-medium">FUNCIONÁRIO(A)</strong> <span className="text-slate-800 font-medium">{employee.nomeCompleto}</span></div>
            <div><strong className="block text-slate-500 text-xs font-medium">CARGO</strong> <span className="text-slate-800">{employee.cargo}</span></div>
            <div><strong className="block text-slate-500 text-xs font-medium">DEPARTAMENTO</strong> <span className="text-slate-800">{employee.departamento}</span></div>
            <div><strong className="block text-slate-500 text-xs font-medium">CPF</strong> <span className="text-slate-800">{employee.cpf}</span></div>
            <div><strong className="block text-slate-500 text-xs font-medium">ADMISSÃO</strong> <span className="text-slate-800">{admissionDate}</span></div>
        </div>
      </section>
      
      {/* Main Table */}
      <section className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
            <thead className="border-b-2 border-slate-300">
                <tr>
                    <th className="p-2 font-semibold text-left text-slate-600 w-1/2">DESCRIÇÃO</th>
                    <th className="p-2 font-semibold text-right text-slate-600">PROVENTOS</th>
                    <th className="p-2 font-semibold text-right text-slate-600">DESCONTOS</th>
                </tr>
            </thead>
            <tbody>
                {payslip.proventos.map((item, index) => (
                    <tr key={`provento-${index}-${item.descricao}`} className="border-b border-slate-100">
                        <td className="p-2 text-slate-900">{item.descricao}</td>
                        <td className="p-2 text-right text-emerald-700">{formatCurrency(item.valor)}</td>
                        <td className="p-2 text-right"></td>
                    </tr>
                ))}
                {payslip.descontos.map((item, index) => (
                    <tr key={`desconto-${index}-${item.descricao}`} className="border-b border-slate-100">
                        <td className="p-2 text-slate-900">{item.descricao}</td>
                        <td className="p-2 text-right"></td>
                        <td className="p-2 text-right text-red-700">{formatCurrency(item.valor)}</td>
                    </tr>
                ))}
                {(payslip.proventos.length === 0 && payslip.descontos.length === 0) && (
                    <tr className="border-b border-slate-100">
                        <td className="p-3 text-center text-slate-500" colSpan={3}>Nenhum lançamento encontrado.</td>
                    </tr>
                )}
            </tbody>
            <tfoot className="font-semibold">
                <tr className="border-t-2 border-slate-300">
                    <td className="p-2 text-left text-slate-900">TOTAIS</td>
                    <td className="p-2 text-right">{formatCurrency(payslip.totalProventos)}</td>
                    <td className="p-2 text-right">{formatCurrency(payslip.totalDescontos)}</td>
                </tr>
                 <tr>
                    <td colSpan={2} className="p-3 text-lg text-right bg-blue-50 text-blue-800 border-t-4 border-white">VALOR LÍQUIDO</td>
                    <td className="p-3 text-lg text-right bg-blue-50 text-blue-800 font-bold border-t-4 border-white">{formatCurrency(payslip.liquidoReceber)}</td>
                </tr>
            </tfoot>
        </table>
      </section>

      {/* Footer with Calculation Bases */}
      <footer className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-600">
         <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div><span className="font-semibold">Salário Base:</span> {formatCurrency(payslip.salarioBase)}</div>
            <div><span className="font-semibold">Base INSS:</span> {formatCurrency(payslip.baseCalculoINSS)}</div>
            <div><span className="font-semibold">Base FGTS:</span> {formatCurrency(payslip.baseCalculoFGTS)}</div>
            <div><span className="font-semibold">FGTS do Mês:</span> {formatCurrency(payslip.valorFGTS)}</div>
            <div><span className="font-semibold">Base IRRF:</span> {formatCurrency(payslip.baseCalculoIRRF)}</div>
         </div>
      </footer>
      
      {!isBulkView && (
        <div className="mt-8 text-center print:hidden">
            <Button onClick={() => window.print()} variant="secondary">Imprimir Demonstrativo</Button>
        </div>
      )}
    </div>
  );
};

export default Payslip;