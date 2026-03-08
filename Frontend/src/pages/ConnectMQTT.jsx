import React, { useEffect, useState } from 'react';
import { fetchBrokerTypes, connectToBroker, getUserBrokers, deleteBrokerConnection } from '../api';
import { useAuth } from '../context/AuthContext';
import { Trash2, Plus, Server, CheckCircle2, XCircle, Eye, Radio, Globe, ShieldCheck, Cpu, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ConnectMQTT = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [brokerTypes, setBrokerTypes] = useState([]);
  const [brokers, setBrokers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    brokerType: '',
    brokerUrl: '',
    topics: '',
    clientId: '',
  });

  const loadBrokerTypes = React.useCallback(async () => {
    try {
      const types = await fetchBrokerTypes();
      setBrokerTypes(types);
    } catch (err) {
      console.error("Failed to load broker types", err);
    }
  }, []);

  const fetchUserBrokers = React.useCallback(async () => {
    try {
      const data = await getUserBrokers(user.id);
      setBrokers(data);
    } catch (err) {
      console.error("Failed to fetch user brokers", err);
    }
  }, [user]);

  useEffect(() => {
    if (user?.id) {
      loadBrokerTypes();
      fetchUserBrokers();
    }
  }, [user, loadBrokerTypes, fetchUserBrokers]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this MQTT connection?")) return;
    try {
      await deleteBrokerConnection(id);
      fetchUserBrokers();
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const payload = {
        ...formData,
        userId: user.id,
        topics: formData.topics.split(',').map(t => t.trim())
      };

      const res = await connectToBroker(payload);
      if (res.error) throw new Error(res.error);

      alert('✅ MQTT connection successful!');
      setShowForm(false);
      setFormData({ brokerType: '', brokerUrl: '', topics: '', clientId: '' });
      fetchUserBrokers();
    } catch (err) {
      alert('❌ Connection failed: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = e => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-wrap items-center justify-between gap-6 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-100">
            <Radio size={24} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 leading-tight">MQTT Gateways</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Manage live telemetry streams and broker configurations</p>
          </div>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${showForm ? 'bg-amber-100 text-amber-600 hover:bg-amber-200' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100'}`}
        >
          {showForm ? <XCircle size={14} /> : <Plus size={14} />}
          {showForm ? 'Close Editor' : 'New Connection'}
        </button>
      </div>

      {/* Connection Form Section */}
      {showForm && (
        <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl p-8 animate-in slide-in-from-top-4 duration-500">
          <div className="mb-8">
            <h3 className="text-lg font-black text-slate-900 leading-none">Establish New Gateway</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Define broker parameters and subscription topics</p>
          </div>

          <form onSubmit={handleConnect} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Broker Platform</label>
                <select
                  name="brokerType"
                  value={formData.brokerType}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-indigo-50 transition-all outline-none appearance-none"
                >
                  <option value="">Select Platform...</option>
                  {brokerTypes.map(type => (
                    <option key={type.id} value={type.id}>{type.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Server URL</label>
                <div className="relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="text"
                    name="brokerUrl"
                    placeholder="mqtt://broker.hivemq.com"
                    value={formData.brokerUrl}
                    onChange={handleChange}
                    required
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-indigo-50 transition-all outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Client Identity</label>
                <div className="relative">
                  <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="text"
                    name="clientId"
                    placeholder="DevicePulse_node_01"
                    value={formData.clientId}
                    onChange={handleChange}
                    required
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-indigo-50 transition-all outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Topics</label>
                <div className="relative">
                  <Activity className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
                  <input
                    type="text"
                    name="topics"
                    placeholder="sensors/#, engine/status"
                    value={formData.topics}
                    onChange={handleChange}
                    required
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-indigo-50 transition-all outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-4 border-t border-slate-50">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] shadow-xl shadow-indigo-100 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3"
              >
                {isLoading ? <Cpu className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
                {isLoading ? 'Synchronizing...' : 'Authorize Gateway'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-8 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 py-3.5 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Grid Section */}
      <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 flex flex-col min-h-[400px]">
        <div className="mb-8">
          <h3 className="text-lg font-black text-slate-900 leading-none">Protocol Archives</h3>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Overview of registered MQTT broker instances</p>
        </div>

        {brokers.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center space-y-4">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
              <Server size={40} />
            </div>
            <div>
              <p className="text-sm font-black text-slate-400 uppercase tracking-tighter">Gateway Not Found</p>
              <p className="text-[10px] font-bold text-slate-300 max-w-[200px] mt-1 mx-auto">Click "New Connection" to establish your first MQTT link.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {brokers.map((b) => (
              <div key={b.id} className="relative bg-white border border-slate-100 rounded-[2rem] p-6 hover:shadow-xl hover:shadow-indigo-500/5 transition-all group overflow-hidden">
                {/* Status Indicator Bar */}
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${b.isActive ? 'bg-emerald-500 shadow-[2px_0_10px_rgba(16,185,129,0.2)]' : 'bg-slate-200'}`} />

                <div className="flex justify-between items-start mb-6">
                  <div className="flex-1 min-w-0 pr-4">
                    <div className="flex items-center gap-3 mb-1">
                      <h4 className="text-sm font-black text-slate-800 truncate uppercase tracking-tight">{b.broker_name || 'Generic Broker'}</h4>
                      <div className={`w-2 h-2 rounded-full ${b.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest">
                      <span className={b.isActive ? 'text-emerald-500' : 'text-slate-400'}>
                        {b.isActive ? 'Active Stream' : 'Offline'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/mqtt-detail/${b.id}`)}
                      className="p-2.5 bg-slate-50 hover:bg-indigo-600 text-slate-400 hover:text-white rounded-xl transition-all active:scale-90"
                      title="Monitor Stream"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(b.id)}
                      className="p-2.5 bg-slate-50 hover:bg-rose-600 text-slate-400 hover:text-white rounded-xl transition-all active:scale-90"
                      title="Terminate Link"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-slate-50 rounded-2xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Host</span>
                      <span className="text-[10px] font-black text-slate-600 truncate max-w-[150px]">{b.host}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Client ID</span>
                      <span className="text-[10px] font-black text-slate-600 truncate max-w-[150px]">{b.client_id || 'unnamed'}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Subscription Metrics</span>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(b.topics) ? b.topics : (typeof b.topics === 'string' ? b.topics.split(',') : [])).slice(0, 4).map((topic, idx) => (
                        <div key={idx} className="bg-indigo-50/50 border border-indigo-100 text-[9px] font-black text-indigo-600 px-3 py-1 rounded-lg uppercase tracking-wider">
                          {topic.trim()}
                        </div>
                      ))}
                      {(Array.isArray(b.topics) ? b.topics : (typeof b.topics === 'string' ? b.topics.split(',') : [])).length > 4 && (
                        <div className="bg-slate-50 border border-slate-100 text-[9px] font-black text-slate-400 px-3 py-1 rounded-lg">
                          +{((Array.isArray(b.topics) ? b.topics : (typeof b.topics === 'string' ? b.topics.split(',') : [])).length - 4)} MORE
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConnectMQTT;
