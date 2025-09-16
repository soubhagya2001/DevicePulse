import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaUserCircle, FaCog, FaSignOutAlt, FaChartBar, FaFileAlt, FaUsers, FaFingerprint } from 'react-icons/fa';


export const Sidebar = () => {
  const navigate = useNavigate();

  return (
    <div className="w-64 h-full bg-gradient-to-b from-gray-900 to-gray-700 text-white p-6 shadow-lg">
      <div className="flex items-center space-x-3 mb-10">
        <FaFingerprint className="text-3xl text-indigo-400" />
        <h2 className="text-2xl font-bold tracking-wide">Ashley</h2>
      </div>
      <ul className="space-y-4 text-sm">
        <li
          onClick={() => navigate("/connect-mqtt")}
          className="flex items-center space-x-2 hover:bg-gray-600 p-2 rounded cursor-pointer"
        >
          <FaChartBar className="text-indigo-300" />
          <span>Connect MQTT</span>
        </li>
        <li
          onClick={() => navigate("/reports")}
          className="flex items-center space-x-2 hover:bg-gray-600 p-2 rounded cursor-pointer"
        >
          <FaFileAlt className="text-indigo-300" />
          <span>Reports</span>
        </li>
        <li
          onClick={() => navigate("/users")}
          className="flex items-center space-x-2 hover:bg-gray-600 p-2 rounded cursor-pointer"
        >
          <FaUsers className="text-indigo-300" />
          <span>Users</span>
        </li>
        <li
          onClick={() => navigate("/chart-generation")}
          className="flex items-center space-x-2 hover:bg-gray-600 p-2 rounded cursor-pointer"
        >
          <FaFileAlt className="text-indigo-300" />
          <span>Chart Generation</span>
        </li>
      </ul>
    </div>
  );
};

export const Topbar = ({ userName, onLogoutClick }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="flex items-center justify-end bg-white shadow px-6 py-4 relative">
      <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setShowMenu(!showMenu)}>
        <FaUserCircle className="text-2xl text-gray-700" />
        <span className="font-medium text-gray-700">{userName}</span>
      </div>
      {showMenu && (
        <div ref={menuRef} className="absolute right-6 top-16 bg-white border rounded shadow-md w-48 z-10">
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

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleLogout = () => {
    logout();  // Clear auth context
    navigate('/');
  };

  if (!user) return null;

  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Topbar userName={user.name} onLogoutClick={handleLogout} />
        <div className="p-6 overflow-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Layout;
