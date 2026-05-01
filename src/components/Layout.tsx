import { NavLink, Outlet } from 'react-router-dom';

const navItems = [
  { to: '/', label: 'Search', icon: '🔍' },
  { to: '/cabinets', label: 'Browse', icon: '🗄️' },
  { to: '/parts', label: 'Parts', icon: '🔩' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function Layout() {
  return (
    <div className="min-h-full flex flex-col">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <NavLink to="/" className="font-semibold text-slate-800 flex-shrink-0">
            GridFinity <span className="text-brand-500">Stock</span>
          </NavLink>
          {/* Desktop nav */}
          <nav className="hidden sm:flex gap-1">
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-brand-50 text-brand-600'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <span aria-hidden="true">{n.icon}</span>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-4 pb-24 sm:pb-6">
        <Outlet />
      </main>

      {/* Mobile bottom nav */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200">
        <div className="max-w-3xl mx-auto grid grid-cols-4">
          {navItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center py-2.5 text-xs ${
                  isActive ? 'text-brand-600 font-medium' : 'text-slate-500'
                }`
              }
            >
              <span className="text-lg leading-none" aria-hidden="true">{n.icon}</span>
              <span className="mt-1">{n.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
