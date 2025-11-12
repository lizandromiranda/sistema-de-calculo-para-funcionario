import React from 'react';
import { PayslipData, CompanySettings } from '../types';
import Modal from './Modal';
import Button from './ui/Button';
import Payslip from './Payslip';

interface BulkPayslipViewProps {
  payslips: PayslipData[];
  companySettings: CompanySettings;
  onClose: () => void;
}

const BulkPayslipView: React.FC<BulkPayslipViewProps> = ({ payslips, companySettings, onClose }) => {
  return (
    <Modal title={`Contracheques Gerados (${payslips.length})`} onClose={onClose}>
        <style>{`
            @media print {
                body * {
                    visibility: hidden;
                }
                .printable-area, .printable-area * {
                    visibility: visible;
                }
                .printable-area {
                    position: absolute;
                    left: 0;
                    top: 0;
                    width: 100%;
                }
                .payslip-page {
                    page-break-after: always;
                    border: none !important;
                    box-shadow: none !important;
                }
                .no-print {
                    display: none;
                }
            }
        `}</style>
        <div className="flex justify-between items-center pb-4 no-print border-b mb-4">
            <p className="text-sm text-slate-600">Pronto para impressão em lote.</p>
            <Button variant="primary" onClick={window.print}>
              Imprimir Todos
            </Button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto bg-slate-100 p-2 sm:p-4 rounded-lg printable-area">
            {payslips.map((p) => (
                <div key={p.employee.id} className="payslip-page">
                    <Payslip payslip={p} companySettings={companySettings} isBulkView={true} />
                </div>
            ))}
             {payslips.length === 0 && (
                <div className="text-center p-10">
                    <h3 className="text-lg font-semibold text-slate-700">Nenhum contracheque para exibir</h3>
                    <p className="text-slate-500">Nenhum funcionário ativo foi selecionado para a geração.</p>
                </div>
            )}
        </div>
    </Modal>
  );
};

export default BulkPayslipView;