import { useEffect, useRef, useState } from 'react';
import { type User } from 'firebase/auth';
import { ChevronDown, LogOut, Menu, X } from 'lucide-react';
import { type AppView } from '../types/study';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'areas', label: 'Áreas' },
  { id: 'calendario', label: 'Calendario' },
  { id: 'simulacros', label: 'Simulacros' },
  { id: 'guia', label: 'Guía' },
];

export function TopBar({
  currentView,
  onNavigate,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Cuenta';
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#E2E6EC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zona 1: Marca en una línea */}
        <button
          type="button"
          onClick={() => onNavigate('inicio')}
          className="font-display text-lg font-bold tracking-tight text-[#1A1F2B] hover:text-[#6C1D45] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          IPN 2027 · IyCFM
        </button>

        {/* Zona 2: 5 enlaces limpios de texto */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#6C1D45]'
                    : 'text-[#4E5869] hover:text-[#1A1F2B]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#6C1D45]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zona 3: 1 acción principal */}
        <div className="flex items-center gap-2 shrink-0">
          {authLoading ? (
            <span className="text-xs text-[#647084] whitespace-nowrap shrink-0">
              Cargando...
            </span>
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#1A1F2B] bg-[#F0F2F6] hover:bg-[#E2E6EC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-expanded={menuOpen}
              >
                <span className="w-6 h-6 rounded-md bg-[#6C1D45] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials || 'U'}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate">
                  {displayName}
                </span>
                <ChevronDown className="w-4 h-4 text-[#4E5869]" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#E2E6EC] rounded-xl p-2 shadow-sm z-40">
                  <div className="px-3 py-2 border-b border-[#E2E6EC] mb-1">
                    <p className="text-sm font-medium text-[#1A1F2B] truncate">
                      {displayName}
                    </p>
                    <p className="text-xs text-[#647084] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#4E5869] hover:text-[#1A1F2B] hover:bg-[#F7F8FA] rounded-lg transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium text-white bg-[#6C1D45] hover:bg-[#541536] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Iniciar sesión
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#4E5869] hover:text-[#1A1F2B] rounded-lg hover:bg-[#F0F2F6] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Menú desplegable móvil */}
      {mobileOpen && (
        <nav
          aria-label="Navegación móvil"
          className="md:hidden bg-white border-t border-[#E2E6EC] px-4 py-2 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#F8EEF3] text-[#6C1D45]'
                    : 'text-[#4E5869] hover:bg-[#F7F8FA] hover:text-[#1A1F2B]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
