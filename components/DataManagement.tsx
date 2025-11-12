import React, { useRef } from 'react';
import Button from './ui/Button';

interface DataManagementProps {
  onBackup: () => void;
  onRestore: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

const DataManagement: React.FC<DataManagementProps> = ({ onBackup, onRestore }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleRestoreClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <h2 className="text-lg font-semibold mb-4">Backup e Restauração</h2>
      <div className="space-y-3">
        <p className="text-sm text-slate-600">
          Salve todos os dados dos funcionários e folhas de ponto em um arquivo ou restaure a partir de um backup.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button onClick={onBackup} variant="secondary" className="w-full justify-center flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Backup Dados
          </Button>
          <Button onClick={handleRestoreClick} variant="secondary" className="w-full justify-center flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Restaurar Dados
          </Button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={onRestore}
            accept="application/json"
            className="hidden"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
};

export default DataManagement;
