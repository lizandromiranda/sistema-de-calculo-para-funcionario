import React from 'react';
import Modal from './Modal';
import Button from './ui/Button';

interface ConfirmationModalProps {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  onConfirm: () => void;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ title, children, onClose, onConfirm }) => {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-6">
        <div className="text-slate-600">
            {children}
        </div>
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            Confirmar Exclusão
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmationModal;