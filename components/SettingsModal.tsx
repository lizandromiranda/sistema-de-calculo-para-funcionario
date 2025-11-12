import React, { useState } from 'react';
import { CompanySettings } from '../types';
import Modal from './Modal';
import Input from './ui/Input';
import Button from './ui/Button';

interface SettingsModalProps {
  settings: CompanySettings;
  onSave: (settings: CompanySettings) => void;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onSave, onClose }) => {
  const [localSettings, setLocalSettings] = useState<CompanySettings>(settings);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setLocalSettings({ ...localSettings, [e.target.name]: e.target.value });
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(localSettings);
  };

  return (
    <Modal title="Configurações da Empresa" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input 
          label="Nome da Empresa" 
          name="name" 
          value={localSettings.name} 
          onChange={handleChange} 
          required 
        />
        <div>
          <label htmlFor="logoSvg" className="block text-sm font-medium text-gray-700 mb-1">
            Logo da Empresa (código SVG)
          </label>
          <textarea 
            id="logoSvg"
            name="logoSvg" 
            value={localSettings.logoSvg} 
            onChange={handleChange} 
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm font-mono" 
            rows={6}
            placeholder='<svg>...</svg>'
          ></textarea>
           <p className="text-xs text-slate-500 mt-1">Cole o código de um ícone SVG. Recomendado usar ícones 24x24 de bibliotecas como Heroicons.</p>
        </div>
        <div className="flex justify-end items-center pt-4 border-t mt-6">
          <div className="flex space-x-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button type="submit">Salvar</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default SettingsModal;