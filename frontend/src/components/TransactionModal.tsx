import { useState, useEffect } from 'react';
import axios from 'axios';
import { SearchableSelect } from './SearchableSelect';
import { CurrencyInput } from './CurrencyInput';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialData?: any;
}

interface Account {
  id: string;
  name: string;
  currentBalance: number;
}

interface Category {
  id: string;
  name: string;
}

interface Source {
  id: string;
  name: string;
  type: 'INCOME' | 'EXPENSE';
}

export const TransactionModal = ({ isOpen, onClose, onSaved, initialData }: TransactionModalProps) => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sources, setSources] = useState<Source[]>([]);

  const [thirdParties, setThirdParties] = useState<{ id: string; name: string }[]>([]);
  const [partners, setPartners] = useState<{ id: string; name: string }[]>([]);
  const [accountFrom, setAccountFrom] = useState('');
  const [accountTo, setAccountTo] = useState('');
  const [category, setCategory] = useState('');
  const [sourceId, setSourceId] = useState('');
  const [thirdPartyId, setThirdPartyId] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [fileName, setFileName] = useState('');
  const [isTransfer, setIsTransfer] = useState(false);

  // Form fields
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const loadData = async () => {
      try {
        const requests: Promise<any>[] = [
          axios.get('/accounts'),
          axios.get('/categories'),
          axios.get('/sources'),
          axios.get('/third-parties'),
          axios.get('/partners'),
        ];
        // Fetch full transaction detail from API to guarantee all fields
        if (initialData?.id) {
          requests.push(axios.get(`/transactions/${initialData.id}`));
        }

        const [accountsRes, categoriesRes, sourcesRes, thirdPartiesRes, partnersRes, txDetailRes] = await Promise.all(requests);

        setAccounts(accountsRes.data);
        setCategories(categoriesRes.data);
        setSources(sourcesRes.data);
        setThirdParties(thirdPartiesRes.data);
        setPartners(partnersRes.data);

        if (initialData?.id && txDetailRes) {
          const tx = txDetailRes.data;
          setDate(tx.date ? new Date(tx.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
          setAmount(tx.amount ? String(tx.amount) : '');
          setAccountFrom(tx.accountFrom?.id || tx.accountFromId || tx.accountTo?.id || tx.accountToId || '');
          setAccountTo('');
          setCategory(tx.category?.id || tx.categoryId || '');
          setPartnerId(tx.partner?.id || tx.partnerId || '');
          setDescription(tx.description || '');
          setFileName(tx.attachmentUrl ? tx.attachmentUrl.split('/').pop() : '');
          setIsTransfer(false);

          // Source: take from transactionSources array
          const firstSource = tx.transactionSources?.[0];
          setSourceId(firstSource?.source?.id || firstSource?.sourceId || '');

          // Third party: match by name since it's stored as a string
          if (tx.thirdPartyName) {
            const matched = thirdPartiesRes.data.find(
              (t: { id: string; name: string }) => t.name === tx.thirdPartyName
            );
            setThirdPartyId(matched?.id || '');
          } else {
            setThirdPartyId('');
          }
        } else if (!initialData) {
          setDate(new Date().toISOString().split('T')[0]);
          setAmount('');
          setAccountFrom('');
          setAccountTo('');
          setCategory('');
          setSourceId('');
          setThirdPartyId('');
          setPartnerId('');
          setDescription('');
          setFileName('');
          setIsTransfer(false);
        }
      } catch (err) {
        console.error(err);
      }
    };

    loadData();
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const selectedSource = sources.find(s => s.id === sourceId);
  const derivedType = selectedSource?.type ?? 'INCOME';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      alert('Por favor ingresa un monto válido.');
      return;
    }
    if (!accountFrom) {
      alert('Debes seleccionar una Cuenta.');
      return;
    }
    if (isTransfer && !accountTo) {
      alert('Para transferencias debes seleccionar Cuenta Destino.');
      return;
    }

    try {
      setIsSubmitting(true);
      const sourcesPayload = sourceId ? [{ sourceId, amount: Number(amount) }] : undefined;

      const base = {
        date,
        amount: Number(amount),
        categoryId: category || undefined,
        description: description || undefined,
        thirdPartyName: thirdPartyId ? thirdParties.find(t => t.id === thirdPartyId)?.name : undefined,
        partnerId: partnerId || undefined,
        attachmentUrl: fileName ? `https://dummy-bucket.s3.amazonaws.com/${fileName}` : undefined,
        sources: sourcesPayload,
      };

      if (initialData?.id) {
        const payload = derivedType === 'INCOME'
          ? { ...base, type: 'INCOME', accountToId: accountFrom, accountFromId: undefined }
          : { ...base, type: 'EXPENSE', accountFromId: accountFrom, accountToId: undefined };
        await axios.patch(`/transactions/${initialData.id}`, payload);
      } else if (isTransfer) {
        const transferBase = { ...base, sources: undefined };
        await axios.post('/transactions', { ...transferBase, type: 'EXPENSE', accountFromId: accountFrom, description: description || 'Transferencia - Salida' });
        await axios.post('/transactions', { ...transferBase, type: 'INCOME', accountToId: accountTo, description: description || 'Transferencia - Entrada' });
      } else if (derivedType === 'INCOME') {
        await axios.post('/transactions', { ...base, type: 'INCOME', accountToId: accountFrom });
      } else {
        await axios.post('/transactions', { ...base, type: 'EXPENSE', accountFromId: accountFrom });
      }

      onSaved();
      setFileName('');
      setAccountFrom('');
      setAccountTo('');
      setCategory('');
      setSourceId('');
      setThirdPartyId('');
      setPartnerId('');
      setDate(new Date().toISOString().split('T')[0]);
      setAmount('');
      setDescription('');
      setIsTransfer(false);
      onClose();
    } catch (err) {
      console.error(err);
      alert('Hubo un error al guardar el movimiento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const accountOptions = accounts.map(a => ({ value: a.id, label: a.name }));
  const categoryOptions = categories.map(c => ({ value: c.id, label: c.name }));
  const sourceOptions = sources.map(s => ({ value: s.id, label: s.name }));

  const accFrom = accounts.find(a => a.id === accountFrom);
  const accTo = accounts.find(a => a.id === accountTo);

  return (
    <div className="fixed inset-0 m-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-slate-900/50 dark:bg-background-dark/80 backdrop-blur-sm transition-opacity" onClick={onClose}></div>

      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto overscroll-contain animate-sheet-up sm:animate-none">
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 sm:px-6 py-4">
          <div className="flex items-center gap-3 text-primary dark:text-white">
            <span className="material-symbols-outlined">{initialData ? 'edit' : 'add_circle'}</span>
            <h2 className="text-lg font-bold tracking-tight">{initialData ? 'Editar Movimiento' : 'Nuevo Movimiento'}</h2>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Fecha & Transferencia toggle */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Fecha</label>
              <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full h-11 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary/20 outline-none transition-all"/>
            </div>
            <div className="space-y-1.5 flex flex-col justify-end">
              <label
                className="flex items-center gap-2 cursor-pointer select-none w-fit"
                onClick={() => { setIsTransfer(!isTransfer); setAccountTo(''); if (!isTransfer) setSourceId(''); }}
              >
                <div className={`w-9 h-5 rounded-full transition-colors flex items-center px-0.5 ${isTransfer ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'}`}>
                  <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${isTransfer ? 'translate-x-4' : 'translate-x-0'}`}/>
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Transferencia entre cuentas</span>
              </label>
            </div>

            {/* Fuente — oculta en transferencia */}
            {!isTransfer && (
              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Fuente</label>
                <SearchableSelect options={sourceOptions} value={sourceId} onChange={setSourceId} placeholder="Buscar fuente..." />
                {selectedSource && (
                  <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${selectedSource.type === 'INCOME' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                    <span className="material-symbols-outlined text-[12px]">{selectedSource.type === 'INCOME' ? 'trending_up' : 'trending_down'}</span>
                    {selectedSource.type === 'INCOME' ? 'Ingreso' : 'Gasto'}
                  </div>
                )}
              </div>
            )}

            {/* Monto */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Monto</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">$</span>
                <CurrencyInput required value={amount} onChange={setAmount} placeholder="0" className="w-full h-12 rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-8 pr-4 text-lg font-black text-slate-900 dark:text-slate-100 placeholder:font-medium focus:ring-2 focus:ring-primary/20 outline-none transition-all"/>
              </div>
            </div>

            {/* Cuenta */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                {isTransfer ? 'Cuenta Origen' : 'Cuenta'}
              </label>
              <SearchableSelect options={accountOptions} value={accountFrom} onChange={setAccountFrom} placeholder="Buscar cuenta..." />
              {accFrom && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs text-slate-600 dark:text-slate-400">
                  <span className="material-symbols-outlined text-[14px]">account_balance_wallet</span>
                  <span>Disponible: <span className="font-bold text-slate-800 dark:text-slate-200">${Number(accFrom.currentBalance).toLocaleString('es-CO')}</span></span>
                </div>
              )}
            </div>

            {/* Cuenta Destino — solo si es transferencia */}
            {isTransfer && (
              <div className="space-y-1.5 md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Cuenta Destino</label>
                <SearchableSelect options={accountOptions} value={accountTo} onChange={setAccountTo} placeholder="Buscar cuenta..." />
                {accTo && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs text-slate-600 dark:text-slate-400">
                    <span className="material-symbols-outlined text-[14px]">account_balance_wallet</span>
                    <span>Disponible: <span className="font-bold text-slate-800 dark:text-slate-200">${Number(accTo.currentBalance).toLocaleString('es-CO')}</span></span>
                  </div>
                )}
              </div>
            )}

            {/* Categoría */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Categoría</label>
              <SearchableSelect options={categoryOptions} value={category} onChange={setCategory} placeholder="Buscar categoría..." />
            </div>

            {/* Sociedad & Tercero */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Sociedad <span className="text-slate-400 font-normal">(opcional)</span></label>
              <SearchableSelect options={partners.map(p => ({ value: p.id, label: p.name }))} value={partnerId} onChange={setPartnerId} placeholder="Buscar sociedad..." />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Tercero <span className="text-slate-400 font-normal">(opcional)</span></label>
              <SearchableSelect options={thirdParties.map(t => ({ value: t.id, label: t.name }))} value={thirdPartyId} onChange={setThirdPartyId} placeholder="Buscar tercero..." />
            </div>

            {/* Notas */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Notas / Descripción</label>
              <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)} className="w-full rounded-xl border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-4 text-sm text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none"></textarea>
            </div>

            {/* Adjunto */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Adjuntar comprobante</label>
              <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 sm:p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:border-primary/50 transition-all group relative">
                <input type="file" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={(e) => setFileName(e.target.files?.[0]?.name || '')} />
                <span className="material-symbols-outlined text-3xl text-primary dark:text-slate-400 group-hover:text-primary transition-colors mb-2">
                  {fileName ? 'check_circle' : 'upload_file'}
                </span>
                <p className="text-xs text-slate-500 font-medium">
                  {fileName ? (
                    <span className="text-primary font-bold">{fileName}</span>
                  ) : (
                    'Haz clic para subir o arrastra el archivo (PDF, JPG, PNG)'
                  )}
                </p>
              </label>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={onClose} className="w-full sm:w-auto px-6 py-3 sm:py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={isSubmitting} className="w-full sm:w-auto px-6 py-3 sm:py-2.5 rounded-xl bg-primary text-white text-sm font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-95 disabled:opacity-70 disabled:pointer-events-none">
              {isSubmitting ? 'Guardando...' : isTransfer ? 'Guardar Transferencia' : 'Guardar Movimiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
