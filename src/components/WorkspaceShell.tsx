import { useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckCheck,
  GitCompare,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  Search,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useFindIQ, type ActiveTab } from '../lib/store.tsx';
import { AdminView } from './AdminView.tsx';
import { AnalyticsView } from './AnalyticsView.tsx';
import { DashboardView } from './DashboardView.tsx';
import { MapView } from './MapView.tsx';
import { MatchesView } from './MatchesView.tsx';
import { ReportForm } from './ReportForm.tsx';
import { SearchView } from './SearchView.tsx';
import { VerificationView } from './VerificationView.tsx';

export function WorkspaceShell() {
  const {
    user,
    userProfile,
    lang,
    setLang,
    t,
    activeTab,
    setActiveTab,
    setShowWorkspace,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    loginWithGoogle,
    logout,
    toastMessage,
  } = useFindIQ();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: t.sidebarDashboard, icon: LayoutDashboard },
    { id: 'report-lost', label: t.sidebarReportLost, icon: PlusCircle },
    { id: 'report-found', label: t.sidebarReportFound, icon: PlusCircle },
    { id: 'matches', label: t.sidebarMatches, icon: GitCompare },
    { id: 'search', label: t.sidebarSearch, icon: Search },
    { id: 'map', label: t.sidebarMap, icon: MapPin },
    { id: 'verification', label: t.sidebarVerification, icon: ShieldCheck },
    { id: 'analytics', label: t.sidebarAnalytics, icon: BarChart3 },
    { id: 'admin', label: t.sidebarAdmin, icon: Shield },
  ];

  const handleNav = (id: ActiveTab) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#060B18] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#080E1E]">
        <div className="h-16 px-5 border-b border-slate-800/80 flex items-center justify-between">
          <button
            onClick={() => setShowWorkspace(false)}
            className="text-lg font-bold tracking-tight text-white hover:text-cyan-400 transition-colors cursor-pointer"
          >
            {t.brand}
          </button>
          <span className="text-[11px] text-slate-500">Workspace</span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer ${
                  active
                    ? 'bg-blue-600/20 text-cyan-300 border border-blue-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          {user ? (
            <div className="space-y-2">
              <div className="text-xs">
                <p className="font-semibold text-white truncate">
                  {userProfile?.displayName || user.displayName}
                </p>
                <p className="text-slate-400 truncate">{user.email}</p>
              </div>
              <button
                onClick={() => void logout()}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t.signOut}
              </button>
            </div>
          ) : (
            <button
              onClick={() => void loginWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {t.signInGoogle}
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 px-4 sm:px-6 border-b border-slate-800/80 bg-[#060B18]/90 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-400 truncate">
              <button
                onClick={() => setShowWorkspace(false)}
                className="hover:text-cyan-400 cursor-pointer"
              >
                FindIQ
              </button>
              <span className="mx-2">/</span>
              <span className="text-white font-medium">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Language Segmented Control */}
            <div className="inline-flex items-center p-1 bg-[#0C152B] border border-slate-800 rounded-lg">
              <button
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLang('ta')}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                  lang === 'ta' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>

            {/* Real-time Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg bg-[#0C152B] border border-slate-800 hover:border-cyan-500/40 text-slate-200 cursor-pointer"
                aria-label={t.notificationsTitle}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-cyan-500 text-[#060B18] text-[10px] font-bold flex items-center justify-center font-mono">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#0C152B] border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      {t.notificationsTitle}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => void markAllNotificationsRead()}
                        className="text-[11px] text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        {t.markAllRead}
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/80">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-400 text-center">
                        {t.noNotifications}
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            void markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.type === 'match') setActiveTab('matches');
                            else if (n.type === 'verification' || n.type === 'recovery') {
                              setActiveTab('verification');
                            }
                          }}
                          className={`w-full text-left p-3.5 hover:bg-slate-800/40 transition-colors cursor-pointer ${
                            n.isRead ? 'opacity-65' : 'bg-blue-600/10'
                          }`}
                        >
                          <p className="text-xs font-semibold text-white">{n.title}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'report-lost' && <ReportForm reportType="lost" />}
          {activeTab === 'report-found' && <ReportForm reportType="found" />}
          {activeTab === 'matches' && <MatchesView />}
          {activeTab === 'search' && <SearchView />}
          {activeTab === 'map' && <MapView />}
          {activeTab === 'verification' && <VerificationView />}
          {activeTab === 'analytics' && <AnalyticsView />}
          {activeTab === 'admin' && <AdminView />}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 lg:hidden flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 bg-[#080E1E] border-r border-slate-800 h-full flex flex-col p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <span className="text-lg font-bold text-white">{t.brand}</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left cursor-pointer ${
                      active ? 'bg-blue-600/20 text-cyan-300' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-slate-800">
              {user ? (
                <button
                  onClick={() => void logout()}
                  className="w-full py-2 rounded-lg border border-slate-700 text-xs text-slate-300 cursor-pointer"
                >
                  {t.signOut}
                </button>
              ) : (
                <button
                  onClick={() => void loginWithGoogle()}
                  className="w-full py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white cursor-pointer"
                >
                  {t.signInGoogle}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#0F172A] border border-cyan-500/40 text-slate-100 text-xs sm:text-sm px-4 py-3 rounded-xl shadow-2xl">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
