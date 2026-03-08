import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FaUserCircle,
  FaCog,
  FaSignOutAlt,
  FaChartBar,
  FaFileAlt,
  FaBell,
  FaBars,
  FaChevronLeft,
  FaChevronDown,
  FaChevronUp,
  FaHome,
  FaVideo,
  FaVrCardboard,
  FaDatabase
} from 'react-icons/fa';

export const Sidebar = ({ collapsed, toggleSidebar }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [connectionsOpen, setConnectionsOpen] = useState(false);

  const menuItems = [
    { icon: <FaHome />, label: 'Home', path: '/home' },
    {
      icon: <FaDatabase />,
      label: 'Telemetric Nodes',
      isDropdown: true,
      open: connectionsOpen,
      setOpen: setConnectionsOpen,
      subItems: [
        { icon: <FaChartBar />, label: 'MQTT Gateways', path: '/connect-mqtt' },
        { icon: <FaCog />, label: 'Modbus TCP', path: '/connect-modbus' },
      ]
    },
    { icon: <FaFileAlt />, label: 'Analytics Engine', path: '/chart-generation' },
    { icon: <FaFileAlt />, label: 'Intelligence RAG', path: '/rag-chat' },
    { icon: <FaBell />, label: 'Alert Registry', path: '/user-alerts' },
    { icon: <FaDatabase />, label: 'Historical Archives', path: '/history' },
    { icon: <FaVideo />, label: 'AR Experience', path: '/ar-mode' },
    { icon: <FaVrCardboard />, label: 'Asset Management', path: '/ar-management' },
  ];

  const handleItemClick = (item) => {
    if (item.isDropdown) {
      if (collapsed) toggleSidebar();
      item.setOpen(!item.open);
    } else {
      navigate(item.path);
    }
  };

  return (
    <div
      className={`h-full flex flex-col bg-gradient-to-b from-[#0F172A] to-[#1E293B] text-slate-300 shadow-2xl transition-all duration-500 ease-in-out border-r border-slate-800
        ${collapsed ? 'w-[80px]' : 'w-[280px]'}`}
    >
      {/* Top Branding Section */}
      <div
        className={`flex items-center p-8 border-b border-slate-800/50 
    ${collapsed ? 'justify-center' : 'justify-between'}`}
      >
        {!collapsed && (
          <div className="flex flex-col">
            <span className="text-xl font-black text-white tracking-widest uppercase italic">DEVICE</span>
            <span className="text-[10px] font-bold text-indigo-400 tracking-[0.3em] uppercase -mt-1 ml-0.5">Pulse v2.0</span>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="p-2.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-all active:scale-90"
        >
          {collapsed ? <FaBars size={18} /> : <FaChevronLeft size={16} />}
        </button>
      </div>

      {/* Navigation Menu */}
      <div className="flex-1 mt-6 overflow-y-auto no-scrollbar px-4 pb-8">
        <div className="space-y-1">
          {menuItems.map((item, idx) => {
            const isActive = location.pathname === item.path || (item.subItems?.some(si => si.path === location.pathname));

            return (
              <div key={idx} className="flex flex-col">
                <div
                  onClick={() => handleItemClick(item)}
                  title={collapsed ? item.label : ''}
                  className={`flex items-center p-3.5 rounded-2xl cursor-pointer transition-all duration-300 group
                    ${isActive && !item.isDropdown ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'hover:bg-slate-800/50 text-slate-400 hover:text-slate-100'}
                    ${collapsed ? 'justify-center' : 'space-x-4'}`}
                >
                  <span className={`text-lg transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-500'}`}>{item.icon}</span>
                  {!collapsed && <span className="flex-1 text-[13px] font-black uppercase tracking-widest">{item.label}</span>}
                  {!collapsed && item.isDropdown && (
                    <div className={`transition-transform duration-300 ${item.open ? 'rotate-180' : ''}`}>
                      <FaChevronDown size={10} className="text-slate-600" />
                    </div>
                  )}
                </div>

                {/* Submenu with animation */}
                {!collapsed && item.isDropdown && item.open && (
                  <div className="mt-2 ml-4 space-y-1 border-l-2 border-slate-800 pl-4 animate-in slide-in-from-left-2 duration-300">
                    {item.subItems.map((sub, sIdx) => {
                      const isSubActive = location.pathname === sub.path;
                      return (
                        <div
                          key={sIdx}
                          onClick={() => navigate(sub.path)}
                          className={`flex items-center p-2.5 rounded-xl cursor-pointer transition-all text-[11px] font-black uppercase tracking-widest
                            ${isSubActive ? 'text-indigo-400 bg-indigo-500/5' : 'text-slate-500 hover:text-slate-200'}`}
                        >
                          <span className={`mr-3 text-sm ${isSubActive ? 'text-indigo-400' : 'text-slate-600'}`}>{sub.icon}</span>
                          <span>{sub.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const Topbar = ({ userName, onLogoutClick }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef();
  const location = useLocation();

  const pageTitles = {
    '/home': 'Control Center',
    '/connect-mqtt': 'MQTT Gateways',
    '/connect-modbus': 'Modbus TCP',
    '/chart-generation': 'Analytics Engine',
    '/rag-chat': 'Intelligence RAG',
    '/user-alerts': 'Alert Registry',
    '/ar-mode': 'AR Experience',
    '/ar-management': 'Asset Management',
    '/alert-builder': 'Alert Builder',
    '/history': 'Historical Archives',
  };

  const currentPage = pageTitles[location.pathname] || 'Dashboard';

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="flex items-center justify-between bg-white/80 backdrop-blur-xl border-b border-slate-100 px-10 py-5 sticky top-0 z-30">
      {/* Left side: Animated Breadcrumbs */}
      <div className="flex flex-col">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase italic">{currentPage}</h1>
        <div className="flex items-center text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mt-2">
          <span className="hover:text-indigo-600 cursor-pointer transition-colors" onClick={() => window.location.href = '/home'}>Pulse</span>
          <span className="mx-3 text-[8px] opacity-30">/</span>
          <span className="text-indigo-600 italic">Instance_Active</span>
        </div>
      </div>

      {/* Right side: Compact User Profile */}
      <div className="relative">
        <button
          className="flex items-center gap-3 bg-slate-50 hover:bg-indigo-50 p-1.5 rounded-full cursor-pointer transition-all border border-slate-200/50 group"
          onClick={() => setShowMenu(!showMenu)}
        >
          <div className="w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white font-black text-xs shadow-lg shadow-indigo-100 group-hover:scale-105 transition-transform">
            {userName ? userName[0].toUpperCase() : 'U'}
          </div>
          <div className="flex flex-col text-left pr-3 hidden lg:flex">
            <span className="text-[9px] font-black text-slate-900 uppercase tracking-tight">{userName || 'User'}</span>
            <span className="text-[7px] font-bold text-slate-400 uppercase tracking-tighter -mt-0.5">Administrator</span>
          </div>
        </button>

        {showMenu && (
          <div
            ref={menuRef}
            className="absolute right-0 top-full mt-3 bg-white border border-slate-100 rounded-2xl shadow-2xl w-52 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-300"
          >
            <div className="p-2">
              <button
                className="flex items-center w-full px-4 py-3 hover:bg-rose-50 text-rose-500 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all group"
                onClick={onLogoutClick}
              >
                <FaSignOutAlt size={12} className="mr-3 opacity-40 group-hover:opacity-100 transition-opacity" />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const Layout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (user === null) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-900">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin shadow-2xl shadow-indigo-500/20"></div>
          <p className="mt-6 text-slate-400 text-[11px] font-black uppercase tracking-[0.4em] animate-pulse">Synchronizing Core...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC] overflow-hidden selection:bg-indigo-100 selection:text-indigo-900">
      <Sidebar collapsed={collapsed} toggleSidebar={() => setCollapsed(!collapsed)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar userName={user?.name} onLogoutClick={handleLogout} />
        <main className="flex-1 overflow-auto bg-[#F8FAFC] p-6 lg:p-10">
          <div className="max-w-[1600px] mx-auto h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
