import React, { useEffect, useState } from 'react';
import { fetchBrokerTypes, connectToBroker, getUserBrokers, deleteBrokerConnection } from '../api';
import { useAuth } from '../context/AuthContext';
import { Trash2, Plus, Server, CheckCircle2, XCircle, Eye, Radio, Globe, ShieldCheck, Cpu } from 'lucide-react';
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

  useEffect(() => {
    if (user?.id) {
      loadBrokerTypes();
      fetchUserBrokers();
    }
  }, [user]);

  const loadBrokerTypes = async () => {
    try {
      const types = await fetchBrokerTypes();
      setBrokerTypes(types);
    } catch (err) {
      console.error("Failed to load broker types", err);
    }
  };

  const fetchUserBrokers = async () => {
    try {
      const data = await getUserBrokers(user.id);
      setBrokers(data);
    } catch (err) {
      console.error("Failed to fetch user brokers", err);
    }
  };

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
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <Radio className="text-blue-600" size={32} />
            MQTT Connections
          </h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg shadow transition-colors"
          >
            <Plus size={20} />
            New Connection
          </button>
        </div>

        {/* Connection Form */}
        {showForm && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6 animate-in slide-in-from-top duration-300">
            <h2 className="text-xl font-semibold mb-4 text-gray-700">Establish New MQTT Gateway</h2>
            <form onSubmit={handleConnect} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">Broker Platform</label>
                  <select
                    name="brokerType"
                    value={formData.brokerType}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none"
                  >
                    <option value="">Select Platform Type</option>
                    {brokerTypes.map(type => (
                      <option key={type.id} value={type.id}>{type.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">Server URL</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      name="brokerUrl"
                      placeholder="mqtt://broker.hivemq.com"
                      value={formData.brokerUrl}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">Identity (Client ID)</label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      name="clientId"
                      placeholder="DevicePulse_monitor_01"
                      value={formData.clientId}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-1">Subscribed Topics</label>
                  <input
                    type="text"
                    name="topics"
                    placeholder="sensors/temp, factory/status"
                    value={formData.topics}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                    required
                  />
                  <p className="text-[10px] text-gray-400 mt-1 font-medium italic">Separate multiple topics with commas</p>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-bold shadow-md shadow-blue-100 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoading ? <Cpu className="animate-spin" size={18} /> : 'Connect & Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 bg-gray-100 hover:bg-gray-200 text-gray-600 py-2.5 rounded-lg font-bold transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Active Brokers */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Connected MQTT Gateways</h2>
          {brokers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <Server size={48} className="mb-4 opacity-20" />
              <p className="font-medium tracking-wide">No active MQTT gateways found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {brokers.map((b) => (
                <div key={b.id} className={`group border ${b.isActive ? 'border-emerald-200 bg-emerald-50/5' : 'border-gray-200'} rounded-[1.25rem] p-5 hover:shadow-xl hover:border-blue-300 transition-all relative overflow-hidden backdrop-blur-sm`}>
                  {b.isActive && <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>}

                  <div className="flex justify-between items-start relative z-10">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-bold text-gray-800 truncate text-lg">{b.broker_name}</h3>
                        {b.isActive ? (
                          <span className="flex items-center gap-1.5 text-[10px] font-black text-emerald-600 bg-emerald-100/50 border border-emerald-200 px-2.5 py-1 rounded-full uppercase tracking-wider animate-pulse-slow">
                            <CheckCircle2 size={12} /> Active
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-[10px] font-black text-gray-400 bg-gray-100 border border-gray-200 px-2.5 py-1 rounded-full uppercase tracking-wider">
                            <XCircle size={12} /> Offline
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5 mb-4">
                        <p className="text-xs font-bold text-gray-400 flex items-center gap-2 truncate">
                          <Globe size={14} className="text-blue-400" /> {b.host}
                        </p>
                        <p className="text-xs font-bold text-gray-400 flex items-center gap-2">
                          <Cpu size={14} className="text-purple-400" /> Port: <span className="text-gray-600">{b.port}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(Array.isArray(b.topics) ? b.topics : (typeof b.topics === 'string' ? b.topics.split(',') : [])).slice(0, 3).map((topic, idx) => (
                          <span key={idx} className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded-lg border border-sky-100 font-bold truncate max-w-[120px]">
                            #{topic.trim()}
                          </span>
                        ))}
                        {/* Show count for more topics */}
                        {(Array.isArray(b.topics) ? b.topics : (typeof b.topics === 'string' ? b.topics.split(',') : [])).length > 3 && (
                          <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-lg border border-gray-200 font-bold">
                            +{((Array.isArray(b.topics) ? b.topics : (typeof b.topics === 'string' ? b.topics.split(',') : [])).length - 3)} More
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => navigate(`/mqtt-detail/${b.id}`)}
                        className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm hover:shadow-blue-200 group/btn"
                        title="View Live Stream"
                      >
                        <Eye size={20} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="p-2.5 bg-red-50 text-red-500 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm hover:shadow-red-200 group/btn"
                        title="Remove Connection"
                      >
                        <Trash2 size={20} className="group-hover/btn:scale-110 transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConnectMQTT;
