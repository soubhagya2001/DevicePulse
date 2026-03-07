// main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import {
  BrowserRouter as Router,
  Routes,
  Route,
} from 'react-router-dom';
import './index.css';

import Signup from './pages/Signup';
import Login from './pages/Login';
import Home from './pages/Home';
import ConnectMQTT from './pages/ConnectMQTT';
import ModbusConnection from './pages/ModbusConnection';
import ChartGeneration from './pages/ChartGeneration';
import RagChatPage from './pages/RagChat';
import Layout from './components/Layout';
import UserAlertsPage from './pages/UserAlertsPage';
import AlertBuilderPage from './pages/AlertBuilderPage';
import ArMode from './pages/ArMode';
import ArManagement from './pages/ArManagement';
import ModbusDetail from './pages/ModbusDetail';
import MqttDetail from './pages/MqttDetail';
import HistoricalDataPage from './pages/HistoricalDataPage';

import { AuthProvider } from './context/AuthContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Protected routes (with Sidebar + Topbar) */}
          <Route element={<Layout />}>
            <Route path="/home" element={<Home />} />
            <Route path="/connect-mqtt" element={<ConnectMQTT />} />
            <Route path="/connect-modbus" element={<ModbusConnection />} />
            <Route path="/chart-generation" element={<ChartGeneration />} />
            <Route path="/rag-chat" element={<RagChatPage />} />
            <Route path="/user-alerts" element={<UserAlertsPage />} />
            <Route path="/alert-builder" element={<AlertBuilderPage />} />
            <Route path="/alert-builder/:id" element={<AlertBuilderPage />} />
            <Route path="/ar-mode" element={<ArMode />} />
            <Route path="/ar-management" element={<ArManagement />} />
            <Route path="/modbus-detail/:id" element={<ModbusDetail />} />
            <Route path="/mqtt-detail/:id" element={<MqttDetail />} />
            <Route path="/history" element={<HistoricalDataPage />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  </React.StrictMode>
);
