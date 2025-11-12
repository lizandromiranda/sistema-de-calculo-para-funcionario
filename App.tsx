import React, { useState, useMemo, useCallback } from 'react';
import { Employee, EmployeeStatus, JornadaTrabalho, TimesheetData, PayslipData, EmployeeWithStatus, CompanySettings } from './types';
import Header from './components/Header';
import EmployeeList from './components/EmployeeList';
import Payslip from './components/Payslip';
import EmployeeForm from './components/EmployeeForm';
import { generatePayslip, generateThirteenthFirstInstallment, generateThirteenthSecondInstallment, generateVacationPayslip, generateRescissionPayslip } from './services/payrollService';
import TimesheetView from './components/TimesheetView';
import Button from './components/ui/Button';
import ConfirmationModal from './components/ConfirmationModal';
import DataManagement from './components/DataManagement';
import { useToast } from './hooks/useToast';
import { ToastContainer } from './components/Toast';
import Dashboard from './components/Dashboard';
import { calculateVacationStatus } from './utils/dateUtils';
import SettingsModal from './components/SettingsModal';
import BulkPayslipView from './components/BulkPayslipView';
import RescissionView from './components/RescissionView';

const initialEmployees: Employee[] = [];

const getCurrentMonthYear = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  return `${year}-${month}`;
};

const createEmptyTimesheet = (employeeId: string, mesAno: string, jornada: JornadaTrabalho): TimesheetData => ({
  id: `${employeeId}-${mesAno}`,
  employeeId,
  mesAno,
  entries: [],
  calculaHorasExtras: jornada === JornadaTrabalho.NORMAL,
  horasExtras50: 0,
  horasExtras100: 0,
  adicionalNoturnoHoras: 0,
  faltasHoras: 0,
});

type PayslipView = 'monthly' | 'thirteenth_first' | 'thirteenth_second' | 'vacation';

export default function App() {
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeWithStatus | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [activeTab, setActiveTab] = useState<'payslip' | 'timesheet' | 'rescission'>('payslip');
  const [activePayslipView, setActivePayslipView] = useState<PayslipView>('monthly');
  
  const { toasts, showToast, removeToast } = useToast();
  
  const systemCurrentMonthYear = getCurrentMonthYear();
  const [viewingMonthYear, setViewingMonthYear] = useState<string>(systemCurrentMonthYear);

  const [timesheets, setTimesheets] = useState<Record<string, TimesheetData>>(() => {
    const initialData: Record<string, TimesheetData> = {};
    initialEmployees.forEach(emp => {
      const mesAno = getCurrentMonthYear();
      const id = `${emp.id}-${mesAno}`;
      initialData[id] = createEmptyTimesheet(emp.id, mesAno, emp.jornada);
    });
    return initialData;
  });

  const [isConfirmOpen, setConfirmOpen] = useState(false);
  const [deletingEmployeeId, setDeletingEmployeeId] = useState<string | null>(null);

  // State for new features
  const [companySettings, setCompanySettings] = useState<CompanySettings>({
    name: 'Folha de Pagamento Pro',
    logoSvg: `<svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>`
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [bulkPayslips, setBulkPayslips] = useState<PayslipData[] | null>(null);


  const employeesWithStatus: EmployeeWithStatus[] = useMemo(() => {
    return employees.map(emp => ({
        ...emp,
        vacationStatus: calculateVacationStatus(emp.dataAdmissao)
    }));
  }, [employees]);

  const currentTimesheet = useMemo((): TimesheetData | null => {
    if (!selectedEmployee) return null;
    const id = `${selectedEmployee.id}-${viewingMonthYear}`;
    return timesheets[id] || createEmptyTimesheet(selectedEmployee.id, viewingMonthYear, selectedEmployee.jornada);
  }, [selectedEmployee, viewingMonthYear, timesheets]);

  const monthlyPayslip: PayslipData | null = useMemo(() => {
    if (selectedEmployee && currentTimesheet) {
      return generatePayslip(selectedEmployee, currentTimesheet);
    }
    return null;
  }, [selectedEmployee, currentTimesheet]);

  const allMonthlyPayslipsForDashboard = useMemo(() => {
    return employees
      .filter(emp => emp.status === EmployeeStatus.ATIVO)
      .map(emp => {
        const timesheetId = `${emp.id}-${systemCurrentMonthYear}`;
        const timesheet = timesheets[timesheetId] || createEmptyTimesheet(emp.id, systemCurrentMonthYear, emp.jornada);
        return generatePayslip(emp, timesheet);
      });
  }, [employees, timesheets, systemCurrentMonthYear]);


  const displayedPayslip: PayslipData | null = useMemo(() => {
      if (!selectedEmployee) return null;
      const year = new Date().getFullYear();
      switch(activePayslipView) {
          case 'thirteenth_first':
              return generateThirteenthFirstInstallment(selectedEmployee, year);
          case 'thirteenth_second':
              return generateThirteenthSecondInstallment(selectedEmployee, year);
          case 'vacation':
              return generateVacationPayslip(selectedEmployee);
          case 'monthly':
          default:
              return monthlyPayslip;
      }
  }, [activePayslipView, selectedEmployee, monthlyPayslip]);

  const handleSelectEmployee = (employee: EmployeeWithStatus) => {
    setSelectedEmployee(employee);
    setActiveTab('payslip');
    setActivePayslipView('monthly');
    setViewingMonthYear(systemCurrentMonthYear); 
  };
  
  const handleMonthChange = (direction: 'next' | 'prev') => {
    if (!selectedEmployee) return;

    const [year, month] = viewingMonthYear.split('-').map(Number);
    const currentDate = new Date(year, month - 1, 1);

    if (direction === 'next') {
        currentDate.setMonth(currentDate.getMonth() + 1);
    } else {
        currentDate.setMonth(currentDate.getMonth() - 1);
    }

    const newYear = currentDate.getFullYear();
    const newMonth = (currentDate.getMonth() + 1).toString().padStart(2, '0');
    const newMonthYear = `${newYear}-${newMonth}`;

    const timesheetId = `${selectedEmployee.id}-${newMonthYear}`;
    if (!timesheets[timesheetId]) {
        setTimesheets(prev => ({
            ...prev,
            [timesheetId]: createEmptyTimesheet(selectedEmployee.id, newMonthYear, selectedEmployee.jornada)
        }));
    }

    setViewingMonthYear(newMonthYear);
  };

  const handleOpenForm = (employee: Employee | null) => {
    setEditingEmployee(employee);
    setIsFormOpen(true);
  };

  const handleCloseForm = useCallback(() => {
    setEditingEmployee(null);
    setIsFormOpen(false);
  }, []);

  const handleSaveEmployee = (employeeData: Employee) => {
    let updatedEmployees: Employee[];
    let employeeToSelect: Employee;

    if (editingEmployee) {
      employeeToSelect = { ...employeeData, id: editingEmployee.id };
      updatedEmployees = employees.map(e => (e.id === editingEmployee.id ? employeeToSelect : e));
    } else {
      employeeToSelect = { ...employeeData, id: new Date().toISOString() };
      updatedEmployees = [...employees, employeeToSelect];
    }
    
    setEmployees(updatedEmployees);
    const employeeWithStatus = { ...employeeToSelect, vacationStatus: calculateVacationStatus(employeeToSelect.dataAdmissao) };
    setSelectedEmployee(employeeWithStatus);
    handleCloseForm();
    showToast('Funcionário salvo com sucesso!', 'success');
  };
  
  const handleDeleteRequest = (employeeId: string) => {
    setDeletingEmployeeId(employeeId);
    setConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
      if (!deletingEmployeeId) return;

      setEmployees(prev => {
          const updated = prev.filter(e => e.id !== deletingEmployeeId);
          if (selectedEmployee?.id === deletingEmployeeId) {
              setSelectedEmployee(updated.length > 0 ? { ...updated[0], vacationStatus: calculateVacationStatus(updated[0].dataAdmissao)} : null);
          }
          return updated;
      });

      setConfirmOpen(false);
      setDeletingEmployeeId(null);
      handleCloseForm();
      showToast('Funcionário excluído.', 'info');
  };

  const handleCancelDelete = () => {
      setConfirmOpen(false);
      setDeletingEmployeeId(null);
  };


  const handleSaveTimesheet = useCallback((updatedTimesheet: TimesheetData) => {
      setTimesheets(prev => ({
          ...prev,
          [updatedTimesheet.id]: updatedTimesheet,
      }));
      showToast('Folha de ponto salva com sucesso!', 'success');
  }, [showToast]);

  const handleBackup = useCallback(() => {
    try {
      const dataToBackup = {
        employees,
        timesheets,
        companySettings
      };
      const jsonString = JSON.stringify(dataToBackup, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const date = new Date().toISOString().slice(0, 10);
      link.download = `backup-folha-ponto-${date}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Backup gerado com sucesso!', 'success');
    } catch (error) {
      console.error('Falha ao criar backup:', error);
      showToast('Ocorreu um erro ao gerar o backup.', 'error');
    }
  }, [employees, timesheets, showToast, companySettings]);

  const handleRestore = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') {
          throw new Error('Formato de arquivo inválido.');
        }
        const data = JSON.parse(text);

        if (!data.employees || !data.timesheets || !Array.isArray(data.employees)) {
          throw new Error('Arquivo de backup inválido ou corrompido.');
        }

        setEmployees(data.employees);
        setTimesheets(data.timesheets);
        if(data.companySettings) setCompanySettings(data.companySettings);
        setSelectedEmployee(null);
        setViewingMonthYear(getCurrentMonthYear());
        showToast('Dados restaurados com sucesso!', 'success');

      } catch (error) {
        console.error('Falha ao restaurar backup:', error);
        showToast(`Erro ao restaurar: ${error.message}`, 'error');
      } finally {
        if (event.target) {
          event.target.value = '';
        }
      }
    };
    reader.onerror = () => {
        showToast('Erro ao ler o arquivo de backup.', 'error');
        if (event.target) {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
  }, [showToast]);

  const handleGenerateBulkPayslips = (employeeIds: string[]) => {
    const payslipsToGenerate = employees
      .filter(emp => employeeIds.includes(emp.id) && emp.status === EmployeeStatus.ATIVO)
      .map(emp => {
        const timesheetId = `${emp.id}-${systemCurrentMonthYear}`;
        const timesheet = timesheets[timesheetId] || createEmptyTimesheet(emp.id, systemCurrentMonthYear, emp.jornada);
        return generatePayslip(emp, timesheet);
      });
    setBulkPayslips(payslipsToGenerate);
    showToast(`${payslipsToGenerate.length} contracheques foram gerados.`, 'success');
  };

  const handleSaveSettings = (settings: CompanySettings) => {
    setCompanySettings(settings);
    setIsSettingsOpen(false);
    showToast('Configurações salvas com sucesso!', 'success');
  };

  const TabButton: React.FC<{tab: 'payslip' | 'timesheet' | 'rescission', label: string}> = ({ tab, label }) => (
      <button
          onClick={() => setActiveTab(tab)}
          className={`px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
              activeTab === tab 
                  ? 'border-blue-600 text-blue-600' 
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
          }`}
      >
          {label}
      </button>
  );

  const PayslipViewSelector = () => (
      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 mb-6">
          <h3 className="text-sm font-semibold mb-2 text-slate-600">Visualizar Demonstrativo</h3>
          <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={activePayslipView === 'monthly' ? 'primary' : 'secondary'} onClick={() => setActivePayslipView('monthly')}>Contracheque Mensal</Button>
              <Button size="sm" variant={activePayslipView === 'thirteenth_first' ? 'primary' : 'secondary'} onClick={() => setActivePayslipView('thirteenth_first')}>1ª Parcela 13º</Button>
              <Button size="sm" variant={activePayslipView === 'thirteenth_second' ? 'primary' : 'secondary'} onClick={() => setActivePayslipView('thirteenth_second')}>2ª Parcela 13º</Button>
               <Button size="sm" variant={activePayslipView === 'vacation' ? 'primary' : 'secondary'} onClick={() => setActivePayslipView('vacation')}>Férias</Button>
          </div>
      </div>
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <Header companySettings={companySettings} onOpenSettings={() => setIsSettingsOpen(true)} />
      <main className="container mx-auto p-4 md:p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          <div className="md:col-span-1 lg:col-span-1 flex flex-col gap-6">
            <EmployeeList
              employees={employeesWithStatus}
              selectedEmployee={selectedEmployee}
              onSelectEmployee={handleSelectEmployee}
              onAddEmployee={() => handleOpenForm(null)}
              onEditEmployee={handleOpenForm}
              onGenerateBulkPayslips={handleGenerateBulkPayslips}
            />
            <DataManagement onBackup={handleBackup} onRestore={handleRestore} />
          </div>
          <div className="md:col-span-2 lg:col-span-3">
            {selectedEmployee ? (
              <div>
                  <div className="border-b border-slate-200">
                     <nav className="flex space-x-2" aria-label="Tabs">
                         <TabButton tab="payslip" label="Contracheque" />
                         <TabButton tab="timesheet" label="Folha de Ponto" />
                         <TabButton tab="rescission" label="Rescisão" />
                     </nav>
                  </div>
                  <div className="mt-6">
                      {activeTab === 'payslip' && (
                          <div>
                              <PayslipViewSelector />
                              {displayedPayslip ? <Payslip payslip={displayedPayslip} companySettings={companySettings} /> : <p>Carregando demonstrativo...</p>}
                          </div>
                      )}
                      {activeTab === 'timesheet' && currentTimesheet && (
                          <TimesheetView 
                              employee={selectedEmployee} 
                              timesheet={currentTimesheet}
                              onSave={handleSaveTimesheet}
                              onMonthChange={handleMonthChange}
                          />
                      )}
                      {activeTab === 'rescission' && (
                        <RescissionView 
                          employee={selectedEmployee} 
                          companySettings={companySettings} 
                          generateRescissionPayslip={generateRescissionPayslip}
                        />
                      )}
                  </div>
              </div>
            ) : (
              <Dashboard employees={employees} monthlyPayslips={allMonthlyPayslipsForDashboard} />
            )}
          </div>
        </div>
      </main>
      {isFormOpen && (
        <EmployeeForm
          employee={editingEmployee}
          onSave={handleSaveEmployee}
          onClose={handleCloseForm}
          onDelete={handleDeleteRequest}
        />
      )}
      {isConfirmOpen && (
        <ConfirmationModal
            title="Confirmar Exclusão"
            onClose={handleCancelDelete}
            onConfirm={handleConfirmDelete}
        >
            <p>Tem certeza que deseja excluir este funcionário? Esta ação não pode ser desfeita.</p>
        </ConfirmationModal>
      )}
      {isSettingsOpen && (
        <SettingsModal
            settings={companySettings}
            onSave={handleSaveSettings}
            onClose={() => setIsSettingsOpen(false)}
        />
      )}
       {bulkPayslips && (
        <BulkPayslipView 
            payslips={bulkPayslips}
            companySettings={companySettings}
            onClose={() => setBulkPayslips(null)}
        />
    )}
    </div>
  );
}