import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { formatCurrency } from '../lib/utils';
import { clsx } from 'clsx';
import { TransactionViewModal } from '../components/TransactionViewModal';
import { Pagination } from '../components/Pagination';

interface Transaction {
  id: string;
  date: string;
  type: string;
  amount: number;
  description?: string;
  thirdPartyName?: string;
  accountFrom?: { name: string };
  accountTo?: { name: string };
  category?: { name: string };
  partner?: { name: string };
  status: string;
  createdAt: string;
  attachmentUrl?: string;
  transactionSources?: { source: { name: string }; amount: number }[];
}

export const ObligationMovements = () => {
  const navigate = useNavigate();
  const [movements, setMovements] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // States
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPartner, setFilterPartner] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // View Modal
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  useEffect(() => {
    fetchMovements();
  }, []);

  const fetchMovements = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get("/transactions");
      // Filtramos solo los abonos a obligaciones
      const filtered = res.data.filter((t: Transaction) => t.description?.includes('Abono a obligación'));
      // Orden descendente por fecha
      filtered.sort((a: Transaction, b: Transaction) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setMovements(filtered);
    } catch (err) {
      console.error("Error fetching obligation movements", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewDetails = (tx: Transaction) => {
    setSelectedTx(tx);
    setIsViewModalOpen(true);
  };

  // Lista única de sociedades para el filtro
  const uniquePartners = Array.from(
    new Set(movements.filter(tx => tx.partner?.name).map(tx => tx.partner!.name))
  ).sort();

  // Filtrado y búsqueda
  const filteredMovements = movements.filter((tx) => {
    if (filterPartner && tx.partner?.name !== filterPartner) return false;
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      const matchDesc = tx.description?.toLowerCase().includes(searchLower);
      const matchThirdParty = tx.thirdPartyName?.toLowerCase().includes(searchLower);
      const matchAccount = (tx.accountFrom?.name || tx.accountTo?.name || '').toLowerCase().includes(searchLower);
      if (!matchDesc && !matchThirdParty && !matchAccount) return false;
    }
    return true;
  });

  const totalPages = Math.ceil(filteredMovements.length / itemsPerPage);
  const paginatedMovements = filteredMovements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="flex-1 overflow-y-auto md:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 md:mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <button 
              onClick={() => navigate('/obligations')} 
              className="text-slate-400 hover:text-primary transition-colors flex items-center justify-center shrink-0 size-9 -ml-2 sm:ml-0 sm:size-auto sm:p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="material-symbols-outlined text-xl">arrow_back</span>
            </button>
            <h2 className="text-xl sm:text-2xl md:text-3xl leading-tight font-black text-primary dark:text-slate-100 tracking-tight">Movimientos de Obligaciones</h2>
          </div>
          <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 ml-0 sm:ml-9 mt-1 sm:mt-0">Historial detallado de los abonos y pagos realizados</p>
        </div>
      </div>

      {/* Bar: Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm mb-6 flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4 sm:items-center justify-between">
        <div className="relative flex-1 min-w-0 w-full sm:max-w-md">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">search</span>
          <input
            type="text"
            placeholder="Buscar por tercero, cuenta o descripción..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm py-2.5 pl-12 pr-4 focus:ring-2 focus:ring-primary/20 text-slate-700 dark:text-slate-300 transition-all outline-none"
          />
        </div>
        <div className="relative w-full sm:w-auto">
          <select
            value={filterPartner}
            onChange={(e) => { setFilterPartner(e.target.value); setCurrentPage(1); }}
            className="w-full sm:w-auto appearance-none bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm py-2.5 pl-4 pr-10 focus:ring-2 focus:ring-primary/20 text-slate-700 dark:text-slate-300 transition-all outline-none cursor-pointer font-medium"
          >
            <option value="">Todas las sociedades</option>
            {uniquePartners.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none">expand_more</span>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col md:min-h-[500px]">
        {/* Mobile: card list */}
        <div className="md:hidden flex-1">
          {isLoading ? (
            <div className="px-6 py-20 text-center text-slate-500">
              <span className="material-symbols-outlined animate-spin text-4xl mb-2 text-primary opacity-50">progress_activity</span>
              <p className="font-medium text-sm">Cargando movimientos...</p>
            </div>
          ) : paginatedMovements.length === 0 ? (
            <div className="px-6 py-20 text-center text-slate-500">
              <span className="material-symbols-outlined text-4xl mb-2 opacity-50">receipt_long</span>
              <p className="font-medium text-sm">No se encontraron movimientos</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {paginatedMovements.map((tx) => (
                <li key={tx.id} className="p-4 flex items-center gap-3 active:bg-slate-50 dark:active:bg-slate-800/40 transition-colors" onClick={() => handleViewDetails(tx)}>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2">{tx.description}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {new Date(tx.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                      {' · '}{tx.accountTo?.name || tx.accountFrom?.name || 'Movimiento'}
                    </p>
                    {(tx.partner?.name || tx.thirdPartyName) && (
                      <p className="text-xs text-slate-500 truncate">
                        {[tx.partner?.name, tx.thirdPartyName].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                  <p className="text-sm font-black text-slate-900 dark:text-slate-100 whitespace-nowrap">{formatCurrency(Number(tx.amount))}</p>
                  <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-lg -mr-1">chevron_right</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Desktop: table */}
        <div className="hidden md:block overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <th className="px-6 py-4 text-xs font-black text-primary dark:text-slate-400 uppercase tracking-widest w-32">Fecha</th>
                <th className="px-6 py-4 text-xs font-black text-primary dark:text-slate-400 uppercase tracking-widest">Descripción</th>
                <th className="px-6 py-4 text-xs font-black text-primary dark:text-slate-400 uppercase tracking-widest">Sociedad</th>
                <th className="px-6 py-4 text-xs font-black text-primary dark:text-slate-400 uppercase tracking-widest">Tercero</th>
                <th className="px-6 py-4 text-xs font-black text-primary dark:text-slate-400 uppercase tracking-widest text-right">Monto</th>
                <th className="px-6 py-4 text-xs font-black text-primary dark:text-slate-400 uppercase tracking-widest text-right w-24">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {isLoading ? (
                <tr>
                   <td colSpan={6} className="px-6 py-20 text-center text-slate-500">
                     <span className="material-symbols-outlined animate-spin text-4xl mb-4 text-primary opacity-50">progress_activity</span>
                     <p className="font-medium text-sm">Cargando movimientos...</p>
                   </td>
                </tr>
              ) : paginatedMovements.length === 0 ? (
                 <tr>
                   <td colSpan={6} className="px-6 py-20 text-center text-slate-500">
                     <span className="material-symbols-outlined text-4xl mb-2 opacity-50">receipt_long</span>
                     <p className="font-medium text-sm">No se encontraron movimientos</p>
                   </td>
                </tr>
              ) : (
                paginatedMovements.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                         {new Date(tx.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 uppercase tracking-wider font-semibold">
                         {new Date(tx.date).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{tx.description}</div>
                      <div className="text-xs text-slate-500 font-medium mt-0.5">{tx.accountTo?.name || tx.accountFrom?.name || 'Movimiento'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {tx.partner?.name || <span className="text-slate-400 font-normal">—</span>}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                        {tx.thirdPartyName || <span className="text-slate-400 font-normal">—</span>}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className={clsx("text-sm font-black text-slate-900 dark:text-slate-100")}>
                        {formatCurrency(Number(tx.amount))}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <button onClick={() => handleViewDetails(tx)} className="size-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 hover:text-primary transition-colors inline-flex items-center justify-center pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100" title="Ver Detalles">
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                       </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!isLoading && filteredMovements.length > 0 && (
          <div className="mt-auto">
            <Pagination currentPage={currentPage} totalPages={totalPages} totalItems={filteredMovements.length} itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} itemLabel="movimientos" />
          </div>
        )}
      </div>

       <TransactionViewModal 
        transaction={selectedTx}
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
      />
    </div>
  );
};
