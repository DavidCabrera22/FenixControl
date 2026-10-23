import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';

const menuItems = [
  { name: 'Dashboard', icon: 'dashboard', path: '/' },
  { name: 'Transacciones', icon: 'receipt_long', path: '/transactions' },
  { name: 'Repartos', icon: 'account_tree', path: '/allocations' },
  { name: 'Obligaciones', icon: 'account_balance_wallet', path: '/obligations' },
  { name: 'Reportes', icon: 'bar_chart', path: '/reports' },
  { name: 'Configuración', icon: 'settings', path: '/settings' },
];

// Mobile bottom bar: the 4 most used sections + a "Más" sheet for the rest
const mobileTabs = [
  { name: 'Inicio', icon: 'dashboard', path: '/' },
  { name: 'Movimientos', icon: 'receipt_long', path: '/transactions' },
  { name: 'Repartos', icon: 'account_tree', path: '/allocations' },
  { name: 'Obligaciones', icon: 'account_balance_wallet', path: '/obligations' },
];

const moreItems = [
  { name: 'Reportes', icon: 'bar_chart', path: '/reports' },
  { name: 'Configuración', icon: 'settings', path: '/settings' },
];

const isPathActive = (pathname: string, path: string) =>
  path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`);

export const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('fenix_token');
    localStorage.removeItem('fenix_user');
    navigate('/login');
  };

  const isMoreActive = moreItems.some(item => isPathActive(location.pathname, item.path));

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col shrink-0 z-20">
        <div className="p-6 flex items-center gap-3">
          <div className="size-10 bg-primary rounded-xl flex items-center justify-center text-white">
            <span className="material-symbols-outlined text-2xl">local_fire_department</span>
          </div>
          <div>
            <h1 className="text-primary dark:text-slate-100 font-extrabold text-lg leading-tight uppercase tracking-wider">FÉNIX</h1>
            <p className="text-xs text-slate-500 font-medium uppercase">Control de Cuentas</p>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-4">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg font-semibold transition-colors',
                  isActive
                    ? 'sidebar-active text-primary dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                )}
              >
                <span className="material-symbols-outlined">{item.icon}</span>
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <Link
            to="/settings"
            className={clsx(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
              location.pathname === '/settings'
                ? 'sidebar-active text-primary dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold'
            )}
          >
            <span className="material-symbols-outlined">settings</span>
            <span>Configuración</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full mt-2 flex items-center gap-3 px-3 py-2.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 font-semibold transition-colors"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile "Más" sheet */}
      {isMoreOpen && (
        <div className="md:hidden fixed inset-0 m-0 z-40">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl border-t border-slate-200 dark:border-slate-800 pb-[calc(4.5rem+env(safe-area-inset-bottom))] animate-sheet-up">
            <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="px-5 pt-4 pb-2 flex items-center gap-3">
              <div className="size-10 bg-primary rounded-xl flex items-center justify-center text-white">
                <span className="material-symbols-outlined text-2xl">local_fire_department</span>
              </div>
              <div>
                <p className="text-primary dark:text-slate-100 font-extrabold leading-tight uppercase tracking-wider">FÉNIX</p>
                <p className="text-xs text-slate-500 font-medium uppercase">Control de Cuentas</p>
              </div>
            </div>
            <nav className="px-3 py-2 space-y-1">
              {moreItems.map(item => {
                const isActive = isPathActive(location.pathname, item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsMoreOpen(false)}
                    className={clsx(
                      'flex items-center gap-4 px-4 py-3.5 rounded-2xl font-semibold transition-colors',
                      isActive
                        ? 'bg-primary/10 text-primary dark:bg-white/10 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300 active:bg-slate-100 dark:active:bg-slate-800'
                    )}
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    <span className="flex-1">{item.name}</span>
                    <span className="material-symbols-outlined text-slate-400">chevron_right</span>
                  </Link>
                );
              })}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-semibold text-rose-600 dark:text-rose-400 active:bg-rose-50 dark:active:bg-rose-900/20 transition-colors"
              >
                <span className="material-symbols-outlined">logout</span>
                <span>Cerrar Sesión</span>
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 pb-safe z-50">
        <div className="h-16 grid grid-cols-5 px-1">
          {mobileTabs.map((item) => {
            const isActive = isPathActive(location.pathname, item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMoreOpen(false)}
                className={clsx(
                  'flex flex-col items-center justify-center gap-0.5 min-w-0 transition-colors',
                  isActive ? 'text-primary dark:text-white' : 'text-slate-500'
                )}
              >
                <span className={clsx(
                  'material-symbols-outlined text-[22px] px-4 py-0.5 rounded-full transition-colors',
                  isActive && 'bg-primary/10 dark:bg-white/10'
                )}>{item.icon}</span>
                <span className={clsx('text-[10px] leading-tight truncate max-w-full px-0.5', isActive ? 'font-bold' : 'font-medium')}>{item.name}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setIsMoreOpen(open => !open)}
            className={clsx(
              'flex flex-col items-center justify-center gap-0.5 min-w-0 transition-colors',
              isMoreOpen || isMoreActive ? 'text-primary dark:text-white' : 'text-slate-500'
            )}
          >
            <span className={clsx(
              'material-symbols-outlined text-[22px] px-4 py-0.5 rounded-full transition-colors',
              (isMoreOpen || isMoreActive) && 'bg-primary/10 dark:bg-white/10'
            )}>{isMoreOpen ? 'close' : 'menu'}</span>
            <span className={clsx('text-[10px] leading-tight', isMoreOpen || isMoreActive ? 'font-bold' : 'font-medium')}>Más</span>
          </button>
        </div>
      </nav>
    </>
  );
};
