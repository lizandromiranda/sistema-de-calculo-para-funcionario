import React, { useState, useMemo } from 'react';
import { EmployeeWithStatus, VacationStatus } from '../types';
import Button from './ui/Button';

interface EmployeeListProps {
  employees: EmployeeWithStatus[];
  selectedEmployee: EmployeeWithStatus | null;
  onSelectEmployee: (employee: EmployeeWithStatus) => void;
  onAddEmployee: () => void;
  onEditEmployee: (employee: EmployeeWithStatus) => void;
  onGenerateBulkPayslips: (employeeIds: string[]) => void;
}

const statusIndicator: Record<VacationStatus, { color: string; }> = {
    'Disponível': { color: '#10B981' }, // emerald-500
    'Vencendo':   { color: '#F59E0B' }, // amber-500
    'Vencida':    { color: '#EF4444' }, // red-500
    'Aquisitivo': { color: '#6B7280' }  // gray-500
};

const EmployeeList: React.FC<EmployeeListProps> = ({ employees, selectedEmployee, onSelectEmployee, onAddEmployee, onEditEmployee, onGenerateBulkPayslips }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [vacationFilter, setVacationFilter] = useState<VacationStatus | 'Todos'>('Todos');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      const matchesSearch = emp.nomeCompleto.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            emp.cargo.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesFilter = vacationFilter === 'Todos' || emp.vacationStatus.status === vacationFilter;
      return matchesSearch && matchesFilter;
    });
  }, [employees, searchTerm, vacationFilter]);
  
  const handleSelect = (id: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };
  
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(new Set(filteredEmployees.map(emp => emp.id)));
    } else {
      setSelectedIds(new Set());
    }
  };
  
  const isAllSelected = filteredEmployees.length > 0 && selectedIds.size === filteredEmployees.length;

  return (
    <div className="bg-white rounded-lg shadow p-4 h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Funcionários</h2>
        <Button onClick={onAddEmployee} size="sm">Adicionar</Button>
      </div>
      
      <div className="mb-4 space-y-3">
        <input
          type="search"
          placeholder="Buscar por nome ou cargo..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
        <div className="flex items-center gap-2">
            <label htmlFor="vacationFilter" className="text-sm font-medium text-gray-700">Férias:</label>
            <select 
              id="vacationFilter"
              value={vacationFilter}
              onChange={e => setVacationFilter(e.target.value as any)}
              className="block w-full text-sm bg-white border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 rounded-md"
            >
              <option value="Todos">Todos</option>
              {Object.keys(statusIndicator).map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
        </div>
      </div>
      
      {selectedIds.size > 0 && (
          <div className="mb-4 p-2 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-800 mb-2">{selectedIds.size} funcionário(s) selecionado(s).</p>
              <Button onClick={() => onGenerateBulkPayslips(Array.from(selectedIds))} size="sm" className="w-full">
                  Gerar Contracheques
              </Button>
          </div>
      )}

      <ul className="space-y-2 overflow-y-auto flex-grow">
        {filteredEmployees.length > 0 && (
            <li className="flex items-center gap-3 px-3 py-2 border-b border-slate-200">
                <input 
                  type="checkbox" 
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  checked={isAllSelected}
                  onChange={handleSelectAll}
                  aria-label="Selecionar todos"
                />
                <label className="text-sm font-medium text-slate-600">Selecionar Todos</label>
            </li>
        )}
        {filteredEmployees.map((employee) => (
          <li key={employee.id}>
            <div
              className={`w-full text-left p-3 rounded-lg transition-colors duration-200 flex items-center gap-3 ${
                selectedEmployee?.id === employee.id
                  ? 'bg-blue-100'
                  : 'hover:bg-slate-100'
              }`}
            >
              <input 
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                checked={selectedIds.has(employee.id)}
                onChange={() => handleSelect(employee.id)}
                onClick={e => e.stopPropagation()}
                aria-label={`Selecionar ${employee.nomeCompleto}`}
               />
              <div 
                className="flex-grow cursor-pointer"
                onClick={() => onSelectEmployee(employee)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectEmployee(employee);
                  }
                }}
                role="button"
                tabIndex={0}
              >
                  <div className="flex items-center gap-2">
                      <span 
                          className="h-2.5 w-2.5 rounded-full flex-shrink-0" 
                          style={{ backgroundColor: statusIndicator[employee.vacationStatus.status].color }}
                          title={employee.vacationStatus.description}
                      ></span>
                      <p className="font-medium">{employee.nomeCompleto}</p>
                  </div>
                  <p className="text-sm text-slate-500 pl-5">{employee.cargo}</p>
              </div>
               <button 
                onClick={(e) => { e.stopPropagation(); onEditEmployee(employee);}} 
                className="p-1 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500"
                aria-label={`Editar ${employee.nomeCompleto}`}
              >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L14.732 3.732z" />
                  </svg>
               </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default EmployeeList;