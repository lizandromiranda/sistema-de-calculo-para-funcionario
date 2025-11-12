import React from 'react';
import { CompanySettings } from '../types';
import Button from './ui/Button';

interface HeaderProps {
    companySettings: CompanySettings;
    onOpenSettings: () => void;
}

const Header: React.FC<HeaderProps> = ({ companySettings, onOpenSettings }) => {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="container mx-auto px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div 
                className="h-8 w-8 text-white bg-blue-600 flex items-center justify-center rounded-lg shadow-md"
                dangerouslySetInnerHTML={{ __html: companySettings.logoSvg || ''}}
             />
            <h1 className="text-xl font-bold text-slate-800">
              {companySettings.name}
            </h1>
          </div>
          <Button onClick={onOpenSettings} variant="secondary" size="sm">
             Configurações
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;