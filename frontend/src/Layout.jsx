import React, { useState, useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, UsersRound, BrainCircuit, Database, LogOut, ChevronDown, Briefcase, BarChart3, GraduationCap, Sun, Moon, CheckCircle2, X, UserCheck } from 'lucide-react';
import { useStore } from './store';
import clsx from 'clsx';

export default function Layout() {
  const user = useStore(s => s.user);
  const logout = useStore(s => s.logout);
  const theme = useStore(s => s.theme);
  const toggleTheme = useStore(s => s.toggleTheme);
  const justLoggedIn = useStore(s => s.justLoggedIn);
  const clearLoginSuccess = useStore(s => s.clearLoginSuccess);
  const pendingRequests = useStore(s => s.pendingRequests);
  const fetchPendingRequests = useStore(s => s.fetchPendingRequests);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (justLoggedIn) {
      const timer = setTimeout(() => {
        clearLoginSuccess();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [justLoggedIn, clearLoginSuccess]);

  useEffect(() => {
    if (user?.email === 'hr@igsglobal.com') {
      fetchPendingRequests();
      const interval = setInterval(fetchPendingRequests, 30000);
      return () => clearInterval(interval);
    }
  }, [user, fetchPendingRequests]);

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Analytics Dashboard' },
    { to: '/employees', icon: Users, label: 'Employee Management' },
    { to: '/teams', icon: UsersRound, label: 'Team Management' },
    { to: '/projects', icon: Briefcase, label: 'Project Management' },
    { to: '/visuals', icon: BarChart3, label: 'Visual Skill Map' },
    { to: '/learning', icon: GraduationCap, label: 'Learning & Courses' },
    { to: '/intelligence', icon: BrainCircuit, label: 'Strategic Insights' },
  ];

  if (user?.email === 'hr@igsglobal.com') {
    navItems.push({ to: '/requests', icon: UserCheck, label: 'Account Requests', isRequest: true });
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 flex">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-800 bg-zinc-950/50 backdrop-blur-xl flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-zinc-800 gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-emerald-400 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
             <Database className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg text-white">SkillMatrix <span className="text-xs bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded ml-1">OS</span></span>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1">
          <p className="px-3 text-xs font-bold text-zinc-500 uppercase tracking-wider mb-4">Platform</p>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                clsx(
                  'flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-all w-full',
                  isActive
                    ? 'bg-zinc-800/80 text-white shadow-sm border border-zinc-700/50'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
                )
              }
            >
              <div className="flex items-center gap-3">
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </div>
              {item.isRequest && pendingRequests.length > 0 && (
                <span className="bg-indigo-600/80 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 animate-pulse border border-indigo-500/20">
                  {pendingRequests.length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        
        <div className="p-4 border-t border-zinc-800">
           <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
             <p className="text-xs font-semibold text-zinc-300">Enterprise Edition</p>
             <p className="text-[10px] text-zinc-500 mt-1">MongoDB Connected</p>
           </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        <div className="h-16 border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-xl flex items-center justify-between px-8 sticky top-0 z-10">
           <h2 className="text-sm font-medium text-zinc-400">Workforce Capability Intelligence</h2>
            <div className="flex items-center gap-3">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 active:scale-[0.98] transition-all cursor-pointer text-zinc-400 hover:text-zinc-200 flex items-center justify-center"
                title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <div className="relative">
                <button 
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 active:scale-[0.98] transition-all text-xs font-semibold text-zinc-300 cursor-pointer select-none"
                >
                  <div className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-bold text-[10px]">
                    {user?.initials || 'HR'}
                  </div>
                  <span className="hidden sm:inline text-zinc-200">{user?.name || 'HR Manager'}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-550" />
                </button>

                {showDropdown && (
                  <>
                    {/* Click outside overlay */}
                    <div className="fixed inset-0 z-30" onClick={() => setShowDropdown(false)} />
                    
                    {/* Dropdown Menu */}
                    <div className="absolute right-0 mt-2 w-56 bg-zinc-950 border border-zinc-800 rounded-2xl p-2 shadow-2xl backdrop-blur-xl z-40 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="px-3 py-2.5">
                        <p className="text-xs font-bold text-white leading-tight">{user?.name || 'HR Manager'}</p>
                        <p className="text-[10px] text-zinc-500 mt-0.5 leading-none">{user?.email || 'hr@skillmatrix.com'}</p>
                        <span className="inline-block mt-2 px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[8px] font-extrabold uppercase rounded border border-indigo-500/20 tracking-wider">
                          {user?.role || 'Administrator'}
                        </span>
                      </div>
                      
                      <div className="h-px bg-zinc-800/80 my-1.5" />
                      
                      <button
                        onClick={() => {
                          setShowDropdown(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-red-500/10 hover:text-red-400 rounded-xl text-xs font-semibold text-zinc-400 transition-colors cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        Logout from Session
                      </button>
                    </div>
                  </>
                )}
              </div>
           </div>
        </div>
        <div className="flex-1 overflow-auto p-6 md:p-8 custom-scrollbar">
          <Outlet />
        </div>
      </main>

      {/* Toast Notification for Success Login */}
      {justLoggedIn && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-zinc-900/90 border border-emerald-500/30 text-white px-4 py-3.5 rounded-2xl shadow-2xl backdrop-blur-xl animate-in fade-in duration-300 max-w-sm">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0 pr-2">
            <p className="text-xs font-semibold text-emerald-400">Success</p>
            <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed">{justLoggedIn}</p>
          </div>
          <button 
            onClick={clearLoginSuccess}
            className="p-1 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 transition-colors cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
