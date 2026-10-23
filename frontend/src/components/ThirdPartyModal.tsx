import { useState, useEffect } from 'react';
import axios from 'axios';

interface ThirdPartyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialData?: any;
}

export const ThirdPartyModal = ({ isOpen, onClose, onSaved, initialData }: ThirdPartyModalProps) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', document: '' });

  useEffect(() => {
    if (isOpen) {
      setFormData(initialData
        ? { name: initialData.name, document: initialData.document || '' }
        : { name: '', document: '' }
      );
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (initialData) {
        await axios.patch(`/third-parties/${initialData.id}`, formData);
      } else {
        await axios.post('/third-parties', formData);
      }
      onSaved();
      onClose();
    } catch (err) {
      console.error('Error saving third party', err);
      alert('Hubo un error al guardar el tercero.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 m-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain border border-slate-200 dark:border-slate-800 animate-sheet-up sm:animate-none" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 z-10 px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${initialData ? 'bg-primary/10 text-primary' : 'bg-orange-100 text-orange-600 dark:bg-orange-900/30'}`}>
              <span className="material-symbols-outlined text-sm">{initialData ? 'edit' : 'person_add'}</span>
            </div>
            <h3 className="font-bold text-lg text-slate-800 dark:text-white">
              {initialData ? 'Editar Tercero' : 'Nuevo Tercero'}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full p-2 transition-colors">
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-5">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nombre / Razón Social</label>
            <input
              required
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ej. Cliente ABC, Proveedor XYZ..."
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">NIT / C.C. (opcional)</label>
            <input
              type="text"
              value={formData.document}
              onChange={e => setFormData({ ...formData, document: e.target.value })}
              placeholder="Ej. 900123456-1"
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 gap-3 flex flex-col-reverse sm:flex-row">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-3 sm:py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-sm rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors" disabled={loading}>
              Cancelar
            </button>
            <button type="submit" className="flex-1 px-4 py-3 sm:py-2 bg-primary text-white font-bold text-sm rounded-lg hover:bg-primary/90 shadow-md shadow-primary/20 transition-all flex items-center justify-center gap-2" disabled={loading}>
              {loading ? <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span> : <span className="material-symbols-outlined text-sm">save</span>}
              Guardar Tercero
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
