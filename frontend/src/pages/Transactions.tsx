import { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import axios from 'axios';
import { formatCurrency } from '../lib/utils';
import { clsx } from 'clsx';
import { TransactionModal } from '../components/TransactionModal';
import { TransactionViewModal } from '../components/TransactionViewModal';
import { TransactionReportModal } from '../components/TransactionReportModal';
import { Pagination } from '../components/Pagination';

interface Transaction {
  id: string;
  categoryId: string;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  amount: number;
  description: string;
  thirdPartyName?: string;
  date: string;
  createdAt: string;
  category?: { id: string; name: string };
  accountFrom?: { id: string; name: string };
  accountTo?: { id: string; name: string };
  partner?: { id: string; name: string };
  partnerId?: string;
  transactionSources?: { sourceId: string; source: { id: string; name: string }; amount: number }[];
}

export const Transactions = () => {
  const { globalSearch = '' } = useOutletContext<{ globalSearch?: string }>() || {};
  const searchTerm = globalSearch;
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [allPartners, setAllPartners] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedTxForEdit, setSelectedTxForEdit] = useState<Transaction | null>(null);
  const [selectedTxForView, setSelectedTxForView] = useState<Transaction | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Filters
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [filterType, setFilterType] = useState('Todos los tipos');

  const [filterAccount, setFilterAccount] = useState('Todas las cuentas');
  const [filterCategory, setFilterCategory] = useState('Todas las categorías');
  const [filterPartner, setFilterPartner] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const itemsPerPage = 10;

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const [res, partnersRes] = await Promise.all([
        axios.get("/transactions"),
        axios.get("/partners"),
      ]);
      setTransactions(res.data);
      setAllPartners(partnersRes.data);
    } catch (err) {
      console.error("Error fetching transactions", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = searchTerm === '' ||
      tx.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.thirdPartyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.category?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.accountFrom?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.accountTo?.name?.toLowerCase().includes(searchTerm.toLowerCase());

    const txDate = tx.date.slice(0, 10);
    const matchesDateFrom = filterDateFrom === '' || txDate >= filterDateFrom;
    const matchesDateTo = filterDateTo === '' || txDate <= filterDateTo;

    const matchesType = filterType === 'Todos los tipos' ||
      (filterType === 'Ingreso' && tx.type === 'INCOME') ||
      (filterType === 'Gasto' && tx.type === 'EXPENSE') ||
      (filterType === 'Transferencia' && tx.type === 'TRANSFER');

    const accName = tx.type === 'INCOME' ? tx.accountTo?.name : tx.accountFrom?.name;
    const matchesAccount = filterAccount === 'Todas las cuentas' || accName === filterAccount;

    const matchesCategory = filterCategory === 'Todas las categorías' || tx.category?.name === filterCategory;

    const matchesPartner = filterPartner === '' || tx.partner?.id === filterPartner;

    return matchesSearch && matchesDateFrom && matchesDateTo && matchesType && matchesAccount && matchesCategory && matchesPartner;
  });

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage) || 1;
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleClearFilters = () => {
    setFilterDateFrom('');
    setFilterDateTo(new Date().toISOString().split('T')[0]);
    setFilterType('Todos los tipos');
    setFilterAccount('Todas las cuentas');
    setFilterCategory('Todas las categorías');
    setFilterPartner('');
    setCurrentPage(1);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("¿Estás seguro de que deseas eliminar este movimiento?")) {
      try {
        await axios.delete(`/transactions/${id}`);
        fetchTransactions();
      } catch (err) {
        console.error("Error al eliminar el movimiento", err);
        alert("Hubo un error al eliminar el movimiento.");
      }
    }
  };

  const activeFilterCount = [
    filterDateFrom !== '',
    filterDateTo !== new Date().toISOString().split('T')[0],
    filterType !== 'Todos los tipos',
    filterAccount !== 'Todas las cuentas',
    filterCategory !== 'Todas las categorías',
    filterPartner !== '',
  ].filter(Boolean).length;

  const getTypeBadgeClass = (type: Transaction['type']) =>
    type === 'INCOME' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
    type === 'EXPENSE' ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400' :
    type === 'TRANSFER' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400' :
    'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300';

  const getTypeLabel = (type: Transaction['type']) =>
    type === 'INCOME' ? 'Ingreso' : type === 'EXPENSE' ? 'Gasto' : 'Transferencia';

  const getAmountClass = (type: Transaction['type']) =>
    type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' :
    type === 'EXPENSE' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white';

  const uniqueCategories = Array.from(new Set(transactions.map(t => t.category?.name).filter(Boolean)));
  const uniqueAccounts = Array.from(new Set(transactions.map(t => t.type === 'INCOME' ? t.accountTo?.name : t.accountFrom?.name).filter(Boolean)));

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Title Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">Movimientos</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm md:text-base">Registro y control de ingresos, gastos, transferencias y pagos</p>
        </div>
        <div className="grid grid-cols-2 md:flex md:items-center gap-3 w-full md:w-auto">
          <button
            onClick={() => setIsReportModalOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 md:px-5 py-3 md:py-2.5 text-sm md:text-base font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all w-full md:w-auto shadow-sm"
          >
            <span className="material-symbols-outlined text-lg">description</span>
            <span><span className="hidden sm:inline">Crear </span>Reporte</span>
          </button>
          <button
            onClick={() => { setSelectedTxForEdit(null); setIsModalOpen(true); }}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 md:px-5 py-3 md:py-2.5 text-sm md:text-base font-bold text-white shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all w-full md:w-auto"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            <span>Nuevo<span className="hidden sm:inline"> Movimiento</span></span>
          </button>
        </div>
      </div>

      {/* Mobile filters toggle */}
      <button
        type="button"
        onClick={() => setShowMobileFilters(v => !v)}
        className="md:hidden w-full flex items-center justify-between glass-card px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-200"
      >
        <span className="flex items-center gap-2">
          <span className="material-symbols-outlined text-lg text-primary dark:text-slate-300">tune</span>
          Filtros
          {activeFilterCount > 0 && (
            <span className="min-w-5 h-5 px-1.5 rounded-full bg-primary text-white text-[11px] font-black flex items-center justify-center">{activeFilterCount}</span>
          )}
        </span>
        <span className="material-symbols-outlined text-slate-400 transition-transform" style={{ transform: showMobileFilters ? 'rotate(180deg)' : 'none' }}>expand_more</span>
      </button>

      {/* Quick Search & Filters */}
      <div className={clsx("glass-card p-4 md:p-5 space-y-4", !showMobileFilters && "hidden md:block")}>
        <div className="grid grid-cols-2 md:flex md:flex-wrap md:items-end gap-3 md:gap-4">
          <div className="flex-1 min-w-0 md:min-w-[140px]">
            <label className="block text-[10px] md:text-xs font-bold text-slate-500 uppercase mb-1.5 md:mb-2">Desde</label>
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => { setFilterDateFrom(e.target.value); setCurrentPage(1); }}
              className="w-full h-10 md:h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 text-xs md:text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <div className="flex-1 min-w-0 md:min-w-[140px]">
            <label className="block text-[10px] md:text-xs font-bold text-slate-500 uppercase mb-1.5 md:mb-2">Hasta</label>
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => { setFilterDateTo(e.target.value); setCurrentPage(1); }}
              min={filterDateFrom || undefined}
              className="w-full h-10 md:h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 text-xs md:text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <div className="flex-1 min-w-0 md:min-w-[140px]">
            <label className="block text-[10px] md:text-xs font-bold text-slate-500 uppercase mb-1.5 md:mb-2">Tipo</label>
            <select value={filterType} onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }} className="w-full h-10 md:h-11 rounded-lg border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 text-xs md:text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none cursor-pointer">
              <option>Todos los tipos</option>
              <option>Ingreso</option>
              <option>Gasto</option>
              <option>Transferencia</option>
            </select>
          </div>

          <div className="flex-1 min-w-0 md:min-w-[140px]">
            <label className="block text-[10px] md:text-xs font-bold text-slate-500 uppercase mb-1.5 md:mb-2">Cuenta</label>
            <select value={filterAccount} onChange={(e) => { setFilterAccount(e.target.value); setCurrentPage(1); }} className="w-full h-10 md:h-11 rounded-lg border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 text-xs md:text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none cursor-pointer">
              <option>Todas las cuentas</option>
              {uniqueAccounts.map(acc => <option key={acc} value={acc}>{acc}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-0 md:min-w-[140px]">
             <label className="block text-[10px] md:text-xs font-bold text-slate-500 uppercase mb-1.5 md:mb-2">Categoría</label>
             <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }} className="w-full h-10 md:h-11 rounded-lg border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 text-xs md:text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none cursor-pointer">
               <option>Todas las categorías</option>
               {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
             </select>
          </div>
          <div className="flex-1 min-w-0 md:min-w-[140px]">
             <label className="block text-[10px] md:text-xs font-bold text-slate-500 uppercase mb-1.5 md:mb-2">Sociedad</label>
             <select value={filterPartner} onChange={(e) => { setFilterPartner(e.target.value); setCurrentPage(1); }} className="w-full h-10 md:h-11 rounded-lg border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 text-xs md:text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-primary/20 transition-all appearance-none cursor-pointer">
               <option value="">Todas las sociedades</option>
               {allPartners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
             </select>
          </div>
          <div className="col-span-2 w-full md:w-auto flex items-center gap-2 md:pt-6">
            <button onClick={() => setShowMobileFilters(false)} className="flex-1 md:flex-none h-11 px-4 md:px-6 rounded-lg md:rounded-xl bg-primary text-white text-xs md:text-sm font-bold hover:bg-primary/90 transition-colors shadow-md shadow-primary/20">Filtrar</button>
            <button onClick={handleClearFilters} className="flex-1 md:flex-none h-11 px-4 md:px-6 rounded-lg md:rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs md:text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Limpiar</button>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="glass-card overflow-hidden">
        {/* Mobile: card list */}
        <div className="md:hidden">
          {loading ? (
            <div className="p-12 text-center text-slate-500">Cargando movimientos...</div>
          ) : paginatedTransactions.length === 0 ? (
            <div className="p-8 text-center text-slate-500 font-medium">No se encontraron movimientos.</div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {paginatedTransactions.map(tx => (
                <li key={tx.id} className="p-4 active:bg-slate-50 dark:active:bg-slate-800/40 transition-colors" onClick={() => { setSelectedTxForView(tx); setIsViewModalOpen(true); }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={clsx("px-2 py-0.5 text-[10px] font-black rounded uppercase shrink-0", getTypeBadgeClass(tx.type))}>
                          {getTypeLabel(tx.type)}
                        </span>
                        <span className="text-xs text-slate-500 capitalize truncate">
                          {new Date(tx.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{tx.category?.name || 'General'}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {tx.type === 'INCOME' ? (tx.accountTo?.name || 'Varios') : (tx.accountFrom?.name || 'Varios')}
                        {tx.description ? ` · ${tx.description}` : ''}
                      </p>
                    </div>
                    <p className={clsx("text-sm font-black whitespace-nowrap", getAmountClass(tx.type))}>
                      {tx.type === 'EXPENSE' ? '-' : ''}{formatCurrency(Number(tx.amount))}
                    </p>
                  </div>
                  <div className="flex justify-end gap-1 mt-2 -mb-1 -mr-1">
                    <button onClick={(e) => { e.stopPropagation(); setSelectedTxForEdit(tx); setIsModalOpen(true); }} className="flex items-center gap-1 px-3 h-9 text-xs font-bold text-slate-600 dark:text-slate-300 rounded-lg active:bg-slate-100 dark:active:bg-slate-800" aria-label="Editar">
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                      Editar
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(tx.id); }} className="flex items-center gap-1 px-3 h-9 text-xs font-bold text-rose-600 dark:text-rose-400 rounded-lg active:bg-rose-50 dark:active:bg-rose-900/20" aria-label="Eliminar">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Desktop: table */}
        <div className="hidden md:block overflow-x-auto">
          {loading ? (
             <div className="p-12 text-center text-slate-500">Cargando movimientos...</div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800/80">
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">Fecha</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">Tipo</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">Cuenta</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">Categoría</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider">Descripción</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Monto</th>
                  <th className="px-4 md:px-6 py-3 md:py-4 text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {paginatedTransactions.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-slate-500 font-medium">No se encontraron movimientos.</td></tr>
                ) : (
                  paginatedTransactions.map(tx => (
                    <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group cursor-pointer">
                      <td className="px-4 md:px-6 py-3 md:py-4">
                      <div className="flex flex-col">
                        <span className="text-xs md:text-sm font-bold text-slate-900 dark:text-white capitalize">
                          {new Date(tx.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}
                        </span>
                        <span className="text-[10px] md:text-xs text-slate-500">{new Date(tx.createdAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </td>
                      <td className="px-4 md:px-6 py-3 md:py-4">
                        <span className={clsx(
                          "px-2 md:px-2.5 py-1 text-[9px] md:text-[10px] font-black rounded uppercase",
                          tx.type === 'INCOME' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' :
                          tx.type === 'EXPENSE' ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400' :
                          tx.type === 'TRANSFER' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400' :
                          'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        )}>
                          {tx.type === 'INCOME' ? 'Ingreso' : tx.type === 'EXPENSE' ? 'Gasto' : 'Transferencia'}
                        </span>
                      </td>
                      <td className="px-4 md:px-6 py-3 md:py-4">
                        <span className="font-semibold text-xs md:text-sm text-slate-700 dark:text-slate-300">
                          {tx.type === 'INCOME' ? (tx.accountTo?.name || 'Varios') : (tx.accountFrom?.name || 'Varios')}
                        </span>
                      </td>
                      <td className="px-4 md:px-6 py-3 md:py-4">
                        <span className="text-xs md:text-sm text-slate-600 dark:text-slate-400">{tx.category?.name || 'General'}</span>
                      </td>
                      <td className="px-4 md:px-6 py-3 md:py-4 relative">
                        <div className="group/desc relative">
                          <span className="text-xs md:text-sm text-slate-600 dark:text-slate-400 line-clamp-1 cursor-default">{tx.description || '—'}</span>
                          {tx.description && tx.description.length > 40 && (
                            <div className="invisible group-hover/desc:visible opacity-0 group-hover/desc:opacity-100 transition-all duration-200 absolute z-50 left-0 top-full mt-1 max-w-xs w-max bg-slate-900 dark:bg-slate-700 text-white text-xs rounded-lg px-3 py-2 shadow-xl border border-slate-700 dark:border-slate-600">
                              <div className="absolute -top-1 left-4 w-2 h-2 bg-slate-900 dark:bg-slate-700 rotate-45 border-l border-t border-slate-700 dark:border-slate-600"></div>
                              {tx.description}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className={clsx("px-4 md:px-6 py-3 md:py-4 text-right font-bold text-xs md:text-sm whitespace-nowrap",
                        tx.type === 'INCOME' ? 'text-emerald-600 dark:text-emerald-400' : 
                        tx.type === 'EXPENSE' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
                      )}>
                        {tx.type === 'EXPENSE' ? '-' : ''}{formatCurrency(Number(tx.amount))}
                      </td>
                      <td className="px-4 md:px-6 py-3 md:py-4 text-center">
                        <div className="flex justify-center gap-1 md:gap-2 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 transition-opacity">
                          <button onClick={(e) => { e.stopPropagation(); setSelectedTxForView(tx); setIsViewModalOpen(true); }} className="p-1 md:p-1.5 text-slate-400 hover:text-blue-500 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Ver detalle">
                            <span className="material-symbols-outlined text-[18px] md:text-[20px]">visibility</span>
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); setSelectedTxForEdit(tx); setIsModalOpen(true); }} className="p-1 md:p-1.5 text-slate-400 hover:text-primary transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Editar">
                            <span className="material-symbols-outlined text-[18px] md:text-[20px]">edit</span>
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(tx.id); }} className="p-1 md:p-1.5 text-slate-400 hover:text-rose-500 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Eliminar">
                            <span className="material-symbols-outlined text-[18px] md:text-[20px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
        <Pagination currentPage={currentPage} totalPages={totalPages} totalItems={filteredTransactions.length} itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} />
      </div>

      <TransactionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSaved={fetchTransactions} initialData={selectedTxForEdit} />
      <TransactionViewModal isOpen={isViewModalOpen} onClose={() => setIsViewModalOpen(false)} transaction={selectedTxForView} />
      <TransactionReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} />
    </div>
  );
};
