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
  FaHome,
} from 'react-icons/fa';

export const Sidebar = ({ collapsed, toggleSidebar }) => {
  const navigate = useNavigate();

  const menuItems = [
    { icon: <FaHome />, label: 'Home', path: '/home' },
    { icon: <FaChartBar />, label: 'Connect MQTT', path: '/connect-mqtt' },
    { icon: <FaCog />, label: 'Connect Modbus', path: '/connect-modbus' },
    { icon: <FaFileAlt />, label: 'Chart Generation', path: '/chart-generation' },
    { icon: <FaFileAlt />, label: 'Rag Chat', path: '/rag-chat' },
    { icon: <FaBell  />, label: 'User Alerts', path: '/user-alerts' },
  ];

  return (
    <div
      className={`h-full flex flex-col bg-gradient-to-b from-gray-900 to-gray-700 text-white shadow-lg transition-all duration-300
        ${collapsed ? 'w-20' : 'w-60'}`}
    >
      {/* Top Section */}
      <div
        className={`flex items-center p-4 border-b border-gray-700 
    ${collapsed ? 'justify-center' : 'justify-between'}`}
      >
        {!collapsed && <span className="text-xl font-bold">Ashley</span>}
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-md hover:bg-gray-600 transition-colors"
        >
          {collapsed ? <FaBars /> : <FaChevronLeft />}
        </button>
      </div>

      {/* Navigation Menu */}
      <ul className="flex-1 mt-4 space-y-2 text-sm">
        {menuItems.map((item, idx) => (
          <li
            key={idx}
            onClick={() => navigate(item.path)}
            title={collapsed ? item.label : ''} // Tooltip only when collapsed
            className={`flex items-center p-2 rounded cursor-pointer hover:bg-gray-600 
              ${collapsed ? 'justify-center' : 'space-x-2'}`}
          >
            <span className="text-indigo-300 text-lg">{item.icon}</span>
            {!collapsed && <span className="text-lg">{item.label}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
};

export const Topbar = ({ userName, onLogoutClick }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef();
  const location = useLocation();

  // Map route paths to page names
  const pageTitles = {
    '/home': 'Home',
    '/connect-mqtt': 'Connect MQTT',
    '/connect-modbus': 'Connect Modbus',
    '/chart-generation': 'Chart Generation',
    '/rag-chat': 'Rag Chat',
    '/user-alerts': 'User Alerts',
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
    <div className="flex items-center justify-between bg-white shadow px-6 py-4 relative">
      {/* Left side: Page title */}
      <h1 className="text-xl font-semibold text-gray-800">{currentPage}</h1>

      {/* Right side: User menu */}
      <div
        className="flex items-center space-x-3 cursor-pointer"
        onClick={() => setShowMenu(!showMenu)}
      >
        <FaUserCircle className="text-2xl text-gray-700" />
        <span className="font-medium text-gray-700">{userName || 'User'}</span>
      </div>

      {showMenu && (
        <div
          ref={menuRef}
          className="absolute right-6 top-16 bg-white border rounded shadow-md w-48 z-10"
        >
          <button
            className="flex items-center w-full px-4 py-2 hover:bg-gray-100 text-left"
            onClick={() => alert('Settings clicked')}
          >
            <FaCog className="mr-2" /> Settings
          </button>
          <button
            className="flex items-center w-full px-4 py-2 hover:bg-gray-100 text-left"
            onClick={onLogoutClick}
          >
            <FaSignOutAlt className="mr-2" /> Logout
          </button>
        </div>
      )}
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
      <div className="flex items-center justify-center h-screen">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      <Sidebar collapsed={collapsed} toggleSidebar={() => setCollapsed(!collapsed)} />
      <div className="flex-1 flex flex-col">
        <Topbar userName={user?.name} onLogoutClick={handleLogout} />
        <div className="flex-1 overflow-hidden">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default Layout;
