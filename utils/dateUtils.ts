import { VacationStatus, VacationStatusInfo } from '../types';

export const calculateVacationStatus = (admissionDateStr: string): VacationStatusInfo => {
    if (!admissionDateStr) {
        return { status: 'Aquisitivo', description: 'Data de admissão não informada.' };
    }

    try {
        const admissionDate = new Date(admissionDateStr + 'T00:00:00');
        if (isNaN(admissionDate.getTime())) {
            throw new Error('Invalid date');
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Calculate total months of service
        let monthsOfService = (today.getFullYear() - admissionDate.getFullYear()) * 12;
        monthsOfService -= admissionDate.getMonth();
        monthsOfService += today.getMonth();
        if (today.getDate() < admissionDate.getDate()) {
            monthsOfService--;
        }

        if (monthsOfService < 12) {
            return { status: 'Aquisitivo', description: 'Funcionário em período aquisitivo.' };
        }

        const completedCycles = Math.floor(monthsOfService / 12);

        // The concession period for the last completed cycle
        const concessionStartDate = new Date(admissionDate);
        concessionStartDate.setFullYear(admissionDate.getFullYear() + completedCycles -1);
        concessionStartDate.setMonth(admissionDate.getMonth() + 11);


        const concessionEndDate = new Date(admissionDate);
        concessionEndDate.setFullYear(admissionDate.getFullYear() + completedCycles + 1);


        // Warning period (2 months before concession ends)
        const warningDate = new Date(concessionEndDate);
        warningDate.setMonth(concessionEndDate.getMonth() - 2);

        if (today > concessionEndDate) {
            return {
                status: 'Vencida',
                description: `Férias vencidas! O período para concessão terminou em ${concessionEndDate.toLocaleDateString('pt-BR')}.`
            };
        }

        if (today >= warningDate) {
            return {
                status: 'Vencendo',
                description: `Atenção: O prazo para conceder férias termina em ${concessionEndDate.toLocaleDateString('pt-BR')}.`
            };
        }

        return {
            status: 'Disponível',
            description: `Férias disponíveis para agendamento até ${concessionEndDate.toLocaleDateString('pt-BR')}.`
        };
    } catch (e) {
        return { status: 'Aquisitivo', description: 'Data de admissão inválida.' };
    }
};
