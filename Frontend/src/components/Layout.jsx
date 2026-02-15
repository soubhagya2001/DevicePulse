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
      label: 'Tag Connections',
      isDropdown: true,
      open: connectionsOpen,
      setOpen: setConnectionsOpen,
      subItems: [
        { icon: <FaChartBar />, label: 'Connect MQTT', path: '/connect-mqtt' },
        { icon: <FaCog />, label: 'Connect Modbus', path: '/connect-modbus' },
      ]
    },
    { icon: <FaFileAlt />, label: 'Chart Generation', path: '/chart-generation' },
    { icon: <FaFileAlt />, label: 'Rag Chat', path: '/rag-chat' },
    { icon: <FaBell />, label: 'User Alerts', path: '/user-alerts' },
    { icon: <FaVideo />, label: 'AR Mode', path: '/ar-mode' },
    { icon: <FaVrCardboard />, label: 'AR Management', path: '/ar-management' },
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
      className={`h-full flex flex-col bg-gradient-to-b from-gray-900 to-gray-700 text-white shadow-lg transition-all duration-300
        ${collapsed ? 'w-20' : 'w-64'}`}
    >
      {/* Top Section */}
      <div
        className={`flex items-center p-4 border-b border-gray-700 
    ${collapsed ? 'justify-center' : 'justify-between'}`}
      >
        {!collapsed && <span className="text-xl font-bold tracking-tight">Ashley AI</span>}
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-md hover:bg-gray-600 transition-colors"
        >
          {collapsed ? <FaBars /> : <FaChevronLeft />}
        </button>
      </div>

      {/* Navigation Menu */}
      <div className="flex-1 mt-4 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-gray-600">
        <ul className="px-2 space-y-1">
          {menuItems.map((item, idx) => {
            const isActive = location.pathname === item.path || (item.subItems?.some(si => si.path === location.pathname));

            return (
              <li key={idx} className="flex flex-col">
                <div
                  onClick={() => handleItemClick(item)}
                  title={collapsed ? item.label : ''}
                  className={`flex items-center p-3 rounded-lg cursor-pointer transition-all duration-200
                    ${isActive && !item.isDropdown ? 'bg-indigo-600 text-white shadow-md' : 'hover:bg-gray-700 text-gray-300 hover:text-white'}
                    ${collapsed ? 'justify-center' : 'space-x-3'}`}
                >
                  <span className={`text-lg ${isActive ? 'text-white' : 'text-indigo-400'}`}>{item.icon}</span>
                  {!collapsed && <span className="flex-1 font-medium">{item.label}</span>}
                  {!collapsed && item.isDropdown && (
                    item.open ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />
                  )}
                </div>

                {/* Submenu */}
                {!collapsed && item.isDropdown && item.open && (
                  <ul className="mt-1 ml-4 space-y-1 border-l border-gray-600 pl-4">
                    {item.subItems.map((sub, sIdx) => {
                      const isSubActive = location.pathname === sub.path;
                      return (
                        <li
                          key={sIdx}
                          onClick={() => navigate(sub.path)}
                          className={`flex items-center p-2 rounded-md cursor-pointer transition-colors text-sm
                            ${isSubActive ? 'bg-indigo-500/20 text-indigo-300 font-bold' : 'text-gray-400 hover:text-white hover:bg-gray-700/50'}`}
                        >
                          <span className="mr-3 text-base opacity-75">{sub.icon}</span>
                          <span>{sub.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

export const Topbar = ({ userName, onLogoutClick }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef();
  const location = useLocation();

  const pageTitles = {
    '/home': 'Home',
    '/connect-mqtt': 'Connect MQTT',
    '/connect-modbus': 'Connect Modbus',
    '/chart-generation': 'Chart Generation',
    '/rag-chat': 'Rag Chat',
    '/user-alerts': 'User Alerts',
    '/ar-mode': 'AR Experience',
    '/ar-management': 'AR Tag Management',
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
    <div className="flex items-center justify-between bg-white shadow-sm border-b border-gray-100 px-8 py-4 relative z-20">
      {/* Left side: Page title */}
      <div className="flex flex-col">
        <h1 className="text-2xl font-bold text-gray-900 leading-tight">{currentPage}</h1>
        <div className="flex items-center text-xs text-gray-500 mt-1">
          <span className="hover:text-indigo-600 cursor-pointer transition-colors" onClick={() => window.location.href = '/home'}>Ashley AI</span>
          <span className="mx-2">/</span>
          <span className="font-medium text-indigo-600">{currentPage}</span>
        </div>
      </div>

      {/* Right side: User menu */}
      <div className="flex items-center space-x-4">
        <div
          className="flex items-center space-x-3 bg-gray-50 hover:bg-gray-100 p-2 pl-3 pr-4 rounded-full cursor-pointer transition-all border border-gray-200 group"
          onClick={() => setShowMenu(!showMenu)}
        >
          <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold group-hover:bg-indigo-600 group-hover:text-white transition-all">
            {userName ? userName[0].toUpperCase() : 'U'}
          </div>
          <span className="font-semibold text-gray-700 text-sm">{userName || 'User'}</span>
          <FaChevronDown size={10} className={`text-gray-400 transition-transform ${showMenu ? 'rotate-180' : ''}`} />
        </div>

        {showMenu && (
          <div
            ref={menuRef}
            className="absolute right-8 top-20 bg-white border border-gray-100 rounded-2xl shadow-xl w-56 z-50 overflow-hidden animate-in fade-in zoom-in duration-200"
          >
            <div className="px-4 py-3 border-b border-gray-50 bg-gray-50/50">
              <p className="text-xs text-gray-500">Logged in as</p>
              <p className="text-sm font-bold text-gray-800 truncate">{userName}</p>
            </div>
            <div className="p-2">
              <button
                className="flex items-center w-full px-3 py-2.5 hover:bg-indigo-50 text-gray-700 hover:text-indigo-600 text-sm rounded-lg transition-colors font-medium text-left"
                onClick={() => alert('Settings clicked')}
              >
                <div className="w-8 h-8 flex items-center justify-center mr-2 bg-gray-100 rounded-md text-gray-500 group-hover:bg-indigo-600 group-hover:text-white">
                  <FaCog />
                </div>
                Settings
              </button>
              <button
                className="flex items-center w-full px-3 py-2.5 hover:bg-rose-50 text-rose-600 text-sm rounded-lg transition-colors font-medium text-left"
                onClick={onLogoutClick}
              >
                <div className="w-8 h-8 flex items-center justify-center mr-2 bg-rose-100 rounded-md text-rose-500">
                  <FaSignOutAlt />
                </div>
                Logout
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
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-500 font-medium animate-pulse">Initializing Ashley AI...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar collapsed={collapsed} toggleSidebar={() => setCollapsed(!collapsed)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar userName={user?.name} onLogoutClick={handleLogout} />
        <main className="flex-1 overflow-auto bg-[#F9FAFB] p-4 lg:p-8">
          <div className="max-w-full mx-auto h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
