import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { TimesheetData, TimesheetEntry, Employee, JornadaTrabalho } from '../types';
import Button from './ui/Button';
import Input from './ui/Input';
import Checkbox from './ui/Checkbox';

interface TimesheetViewProps {
  timesheet: TimesheetData;
  employee: Employee;
  onSave: (updatedTimesheet: TimesheetData) => void;
  onMonthChange: (direction: 'next' | 'prev') => void;
}

const timeToMinutes = (time: string): number => {
  if (!time || !time.includes(':')) return 0;
  const [hours, minutes] = time.split(':').map(Number);
  if (isNaN(hours) || isNaN(minutes)) return 0;
  return hours * 60 + minutes;
};

const minutesToFormattedHours = (minutes: number): string => {
    if (minutes <= 0) return '0:00';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h}:${m.toString().padStart(2, '0')}`;
}

const getDaysInMonth = (year: number, month: number): number => {
  return new Date(year, month, 0).getDate();
};

const TimesheetView: React.FC<TimesheetViewProps> = ({ timesheet, employee, onSave, onMonthChange }) => {
  const [localTimesheet, setLocalTimesheet] = useState<TimesheetData>(timesheet);
  const [standardHours, setStandardHours] = useState({ entryTime: '08:00', breakStart: '12:00', breakEnd: '13:00', exitTime: '17:00' });

  const admissionDateObj = useMemo(() => {
    if (!employee.dataAdmissao) return null;
    try {
        const date = new Date(employee.dataAdmissao + 'T00:00:00');
        return isNaN(date.getTime()) ? null : date;
    } catch {
        return null;
    }
  }, [employee.dataAdmissao]);

  const is12x36WorkDay = useCallback((date: Date): boolean => {
    if (employee.jornada !== JornadaTrabalho.ESCALA_12x36 || !admissionDateObj) {
        return false;
    }
    
    const currentDateUTC = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    const admissionDateUTC = Date.UTC(admissionDateObj.getFullYear(), admissionDateObj.getMonth(), admissionDateObj.getDate());
    
    if (currentDateUTC < admissionDateUTC) return false;

    const diffTime = currentDateUTC - admissionDateUTC;
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays % 2 === 0; // Dia 0 (admissão), 2, 4... são de trabalho.
  }, [employee.jornada, admissionDateObj]);


  const calculateDailyHours = (entry: TimesheetEntry): number => {
    const entryMinutes = timeToMinutes(entry.entryTime);
    const exitMinutes = timeToMinutes(entry.exitTime);
    if(entryMinutes === 0 || exitMinutes === 0) return 0;
    
    const breakStartMinutes = timeToMinutes(entry.breakStart);
    const breakEndMinutes = timeToMinutes(entry.breakEnd);
    let breakMinutes = 0;

    if (breakEndMinutes > breakStartMinutes) { // Same day break
        breakMinutes = breakEndMinutes - breakStartMinutes;
    } else if (breakEndMinutes < breakStartMinutes) { // Overnight break
        breakMinutes = (24 * 60 - breakStartMinutes) + breakEndMinutes;
    }
    
    if (exitMinutes > entryMinutes) { // Same day shift
        return exitMinutes - entryMinutes - breakMinutes;
    } else { // Overnight shift
        return (24 * 60 - entryMinutes) + exitMinutes - breakMinutes;
    }
  };

  const { vacationStartDate, vacationDays = 0 } = employee;

  const vacationPeriod = useMemo(() => {
    if (!vacationStartDate || vacationDays <= 0) return null;
    try {
        const start = new Date(vacationStartDate + 'T00:00:00');
        if (isNaN(start.getTime())) return null;
        const end = new Date(start);
        end.setDate(start.getDate() + vacationDays - 1);
        return { start, end };
    } catch (e) {
        return null;
    }
  }, [vacationStartDate, vacationDays]);


  const handleRecalculate = useCallback(() => {
    setLocalTimesheet(prevSheet => {
        if (!prevSheet.calculaHorasExtras) {
            return prevSheet;
        }

        let totalExtras50Min = 0;
        let totalExtras100Min = 0;
        let totalNoturnoMin = 0;
        let totalFaltasMin = 0;
        
        const [year, month] = prevSheet.mesAno.split('-').map(Number);
        const daysInMonth = getDaysInMonth(year, month);

        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month - 1, day);
            const dayOfWeek = date.getDay(); // 0=Sun, 6=Sat

            const entry = prevSheet.entries.find(e => e.day === day);
            const workedMinutes = entry ? calculateDailyHours(entry) : 0;

            // 1. Determine expected work minutes for the day
            let jornadaDiariaNormalMinutos = 0;
            const isVacation = vacationPeriod && date >= vacationPeriod.start && date <= vacationPeriod.end;
            if (!isVacation) {
                if (employee.jornada === JornadaTrabalho.ESCALA_12x36) {
                    if (is12x36WorkDay(date)) {
                        jornadaDiariaNormalMinutos = 12 * 60;
                    }
                } else { // Normal
                    if (dayOfWeek >= 1 && dayOfWeek <= 5) jornadaDiariaNormalMinutos = 8 * 60; // Mon-Fri
                }
            }
            
            if (workedMinutes === 0) {
                 if (jornadaDiariaNormalMinutos > 0) totalFaltasMin += jornadaDiariaNormalMinutos;
                 continue; 
            }

            // 2. Calculate Absences / Delays
            if (workedMinutes < jornadaDiariaNormalMinutos) {
                totalFaltasMin += (jornadaDiariaNormalMinutos - workedMinutes);
            }

            // 3. Calculate Overtime
            const extraMinutes = workedMinutes - jornadaDiariaNormalMinutos;
            if (extraMinutes > 0) {
                if (dayOfWeek === 0) { // Sunday is 100%
                    totalExtras100Min += extraMinutes;
                } else {
                    totalExtras50Min += extraMinutes;
                }
            }

            // 4. Calculate Night Shift Hours
            if(entry) {
                const entryTimeMin = timeToMinutes(entry.entryTime);
                const exitTimeMin = timeToMinutes(entry.exitTime);
                const breakStartMin = timeToMinutes(entry.breakStart);
                const breakEndMin = timeToMinutes(entry.breakEnd);

                const nightStart = 22 * 60;
                const nightEnd = 5 * 60;
                const midnight = 24 * 60;

                const calculateOverlap = (start1, end1, start2, end2) => Math.max(0, Math.min(end1, end2) - Math.max(start1, start2));

                let dailyNightMinutes = 0;
                if (exitTimeMin >= entryTimeMin) { // Same-day shift
                    dailyNightMinutes = calculateOverlap(entryTimeMin, exitTimeMin, nightStart, midnight);
                    const breakOverlap = calculateOverlap(breakStartMin, breakEndMin, nightStart, midnight);
                    dailyNightMinutes -= breakOverlap;
                } else { // Overnight shift
                    const nightMinutesBeforeMidnight = calculateOverlap(entryTimeMin, midnight, nightStart, midnight);
                    const nightMinutesAfterMidnight = calculateOverlap(0, exitTimeMin, 0, nightEnd);
                    
                    let breakOverlap = 0;
                    if (breakEndMin >= breakStartMin) { // break does not cross midnight
                         breakOverlap = calculateOverlap(breakStartMin, breakEndMin, nightStart, midnight) + calculateOverlap(breakStartMin, breakEndMin, 0, nightEnd);
                    } else { // break crosses midnight
                         const breakBeforeMidnight = calculateOverlap(breakStartMin, midnight, nightStart, midnight);
                         const breakAfterMidnight = calculateOverlap(0, breakEndMin, 0, nightEnd);
                         breakOverlap = breakBeforeMidnight + breakAfterMidnight;
                    }
                    dailyNightMinutes = nightMinutesBeforeMidnight + nightMinutesAfterMidnight - breakOverlap;
                }
                totalNoturnoMin += dailyNightMinutes;
            }
        }
        
        const toHours = (minutes: number) => parseFloat((minutes / 60).toFixed(2));

        return {
            ...prevSheet,
            horasExtras50: toHours(totalExtras50Min),
            horasExtras100: toHours(totalExtras100Min),
            adicionalNoturnoHoras: toHours(totalNoturnoMin),
            faltasHoras: toHours(totalFaltasMin),
        };
    });
  }, [employee, vacationPeriod, is12x36WorkDay]);


  useEffect(() => {
    setLocalTimesheet(timesheet);
  }, [timesheet]);

  // Efeito para recalcular automaticamente
  useEffect(() => {
    handleRecalculate();
  }, [localTimesheet.entries, localTimesheet.calculaHorasExtras, handleRecalculate]);


  const [year, month] = useMemo(() => localTimesheet.mesAno.split('-').map(Number), [localTimesheet.mesAno]);
  const daysInMonth = useMemo(() => getDaysInMonth(year, month), [year, month]);
  
  const formattedMonthYear = useMemo(() => {
    const date = new Date(year, month - 1, 1);
    return date.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
  }, [year, month]);


  const handleEntryChange = (day: number, field: keyof Omit<TimesheetEntry, 'day'>, value: string) => {
    const updatedEntries = [...localTimesheet.entries];
    let entry = updatedEntries.find(e => e.day === day);
    if (!entry) {
      entry = { day, entryTime: '', breakStart: '', breakEnd: '', exitTime: '' };
      updatedEntries.push(entry);
    }
    entry[field] = value;
    updatedEntries.sort((a, b) => a.day - b.day);
    setLocalTimesheet(prev => ({ ...prev, entries: updatedEntries }));
  };

  const handleSaveClick = () => {
    onSave(localTimesheet);
  };
  
  const handleSummaryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value, type, checked } = e.target;
       if (type === 'checkbox') {
           setLocalTimesheet(prev => ({ ...prev, [name]: checked }));
       } else {
           setLocalTimesheet(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
       }
  }

  const handleApplyStandardHours = () => {
    const updatedEntries = [...localTimesheet.entries];
    const existingDays = new Set(updatedEntries.map(e => e.day));

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month - 1, day);
        
        const isVacation = vacationPeriod && date >= vacationPeriod.start && date <= vacationPeriod.end;
        if (isVacation || existingDays.has(day)) continue;

        let isWorkDay = true;
        if (employee.jornada === JornadaTrabalho.NORMAL) {
            const dayOfWeek = date.getDay(); // 0-Sunday, 6-Saturday
            if (dayOfWeek === 0 || dayOfWeek === 6) {
                isWorkDay = false;
            }
        } else if (employee.jornada === JornadaTrabalho.ESCALA_12x36) {
            isWorkDay = is12x36WorkDay(date);
        }

        if (isWorkDay) {
            let entry = updatedEntries.find(e => e.day === day);
            if (!entry) {
                 updatedEntries.push({ day, ...standardHours });
            }
        }
    }
    updatedEntries.sort((a, b) => a.day - b.day);
    setLocalTimesheet(prev => ({ ...prev, entries: updatedEntries }));
};

  const renderDayRow = (day: number) => {
    const entry = localTimesheet.entries.find(e => e.day === day) || { day, entryTime: '', breakStart: '', breakEnd: '', exitTime: '' };
    const date = new Date(year, month - 1, day);
    const dayName = date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    
    const isWeekStart = date.getDay() === 1; // Monday

    // Determine day status
    const isVacation = vacationPeriod && date >= vacationPeriod.start && date <= vacationPeriod.end;
    
    const isOffDay = employee.jornada === JornadaTrabalho.ESCALA_12x36 && 
                   !is12x36WorkDay(date) && 
                   admissionDateObj && 
                   date >= admissionDateObj;

    const isWeekend = employee.jornada === JornadaTrabalho.NORMAL && (date.getDay() === 0 || date.getDay() === 6);
    
    const dailyTotalMinutes = calculateDailyHours(entry);

    // Build className
    let rowClass = day % 2 === 0 ? 'bg-slate-50' : 'bg-white';
    let label = '';
    if (isVacation) {
        rowClass = 'bg-blue-50';
        label = 'FÉRIAS';
    } else if (isOffDay) {
        rowClass = 'bg-slate-100';
        label = 'FOLGA';
    } else if (isWeekend) {
        rowClass += ' opacity-70';
    }
    
    if (isWeekStart) {
        rowClass += ' border-t-2 border-slate-300';
    }

    return (
      <tr key={day} className={rowClass}>
        <td className="p-2 border-b border-slate-200 text-center font-medium text-slate-900">
            {String(day).padStart(2, '0')} <span className="text-slate-500 capitalize">{dayName}</span>
            {label && <span className={`ml-2 text-xs font-bold ${isVacation ? 'text-blue-800' : 'text-slate-500'}`}>({label})</span>}
        </td>
        <td className="p-2 border-b border-slate-200"><input type="time" value={entry.entryTime} onChange={(e) => handleEntryChange(day, 'entryTime', e.target.value)} className="w-full p-1 border rounded bg-white text-slate-900" /></td>
        <td className="p-2 border-b border-slate-200"><input type="time" value={entry.breakStart} onChange={(e) => handleEntryChange(day, 'breakStart', e.target.value)} className="w-full p-1 border rounded bg-white text-slate-900" /></td>
        <td className="p-2 border-b border-slate-200"><input type="time" value={entry.breakEnd} onChange={(e) => handleEntryChange(day, 'breakEnd', e.target.value)} className="w-full p-1 border rounded bg-white text-slate-900" /></td>
        <td className="p-2 border-b border-slate-200"><input type="time" value={entry.exitTime} onChange={(e) => handleEntryChange(day, 'exitTime', e.target.value)} className="w-full p-1 border rounded bg-white text-slate-900" /></td>
        <td className={`p-2 border-b border-slate-200 text-center font-semibold ${dailyTotalMinutes > 0 ? 'text-slate-700' : 'text-slate-400'}`}>{minutesToFormattedHours(dailyTotalMinutes)}</td>
      </tr>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 md:p-8">
      <div className="flex justify-between items-start border-b border-slate-200 pb-4 mb-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Folha de Ponto Manual</h2>
          <div className="flex items-center gap-2 mt-1">
            <button onClick={() => onMonthChange('prev')} className="p-1 rounded-full hover:bg-slate-200 transition-colors" aria-label="Mês anterior">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <p className="text-slate-500 font-semibold text-lg w-40 text-center capitalize">
              {formattedMonthYear}
            </p>
             <button onClick={() => onMonthChange('next')} className="p-1 rounded-full hover:bg-slate-200 transition-colors" aria-label="Próximo mês">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
        </div>
        <div className="flex gap-2">
            <Button onClick={handleSaveClick}>Salvar Folha de Ponto</Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm mb-4 text-slate-800">
        <div><strong>Funcionário:</strong> {employee.nomeCompleto}</div>
        <div><strong>Cargo:</strong> {employee.cargo}</div>
      </div>
      
      <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 mb-6">
          <h3 className="text-md font-semibold text-slate-700 mb-2">Preenchimento Rápido</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-end">
              <Input label="Entrada" type="time" name="std_entry" value={standardHours.entryTime} onChange={e => setStandardHours(s => ({...s, entryTime: e.target.value}))}/>
              <Input label="Início Intervalo" type="time" name="std_break_start" value={standardHours.breakStart} onChange={e => setStandardHours(s => ({...s, breakStart: e.target.value}))}/>
              <Input label="Fim Intervalo" type="time" name="std_break_end" value={standardHours.breakEnd} onChange={e => setStandardHours(s => ({...s, breakEnd: e.target.value}))}/>
              <Input label="Saída" type="time" name="std_exit" value={standardHours.exitTime} onChange={e => setStandardHours(s => ({...s, exitTime: e.target.value}))}/>
              <Button onClick={handleApplyStandardHours} variant="secondary" size="md">Aplicar Horário</Button>
          </div>
      </div>


      <div className="max-h-[50vh] overflow-y-auto pr-2 border border-slate-200 rounded-lg">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-slate-100 sticky top-0 z-10">
            <tr>
              <th className="p-2 w-[15%] font-semibold text-center text-slate-600">Dia</th>
              <th className="p-2 w-[15%] font-semibold text-slate-600">Entrada</th>
              <th className="p-2 w-[15%] font-semibold text-slate-600">Início Intervalo</th>
              <th className="p-2 w-[15%] font-semibold text-slate-600">Fim Intervalo</th>
              <th className="p-2 w-[15%] font-semibold text-slate-600">Saída</th>
              <th className="p-2 w-[10%] font-semibold text-center text-slate-600">Total Dia</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => renderDayRow(day))}
          </tbody>
        </table>
      </div>
      
      <div className="border-t border-slate-200 pt-4 mt-6">
          <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Resumo para Contracheque</h3>
                <p className="text-xs text-slate-500">
                    Os totais são calculados em tempo real. Ajuste os valores abaixo se necessário.
                </p>
              </div>
              <Checkbox 
                label="Calcular Horas Extras" 
                name="calculaHorasExtras"
                checked={localTimesheet.calculaHorasExtras}
                onChange={handleSummaryChange}
              />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Input label="Horas Extras 50% (h)" name="horasExtras50" type="number" step="0.01" value={localTimesheet.horasExtras50} onChange={handleSummaryChange} />
              <Input label="Horas Extras 100% (h)" name="horasExtras100" type="number" step="0.01" value={localTimesheet.horasExtras100} onChange={handleSummaryChange} />
              <Input label="Adicional Noturno (h)" name="adicionalNoturnoHoras" type="number" step="0.01" value={localTimesheet.adicionalNoturnoHoras} onChange={handleSummaryChange} />
              <Input label="Faltas e Atrasos (h)" name="faltasHoras" type="number" step="0.01" value={localTimesheet.faltasHoras} onChange={handleSummaryChange} />
          </div>
      </div>
    </div>
  );
};

export default TimesheetView;