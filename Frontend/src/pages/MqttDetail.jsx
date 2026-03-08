import React, { useState, useEffect } from 'react';
import { ArrowLeft, Table, LayoutGrid, Activity, RefreshCw, Radio } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMqttBrokerDetail, fetchTags } from '../api';

export default function MqttDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [connection, setConnection] = useState(null);
    const [liveData, setLiveData] = useState({});
    const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDetail = async () => {
            try {
                const data = await getMqttBrokerDetail(id);
                setConnection(data);
            } catch (err) {
                console.error('Failed to load connection detail:', err);
            } finally {
                setLoading(false);
            }
        };
        loadDetail();
    }, [id]);

    useEffect(() => {
        let interval;
        const fetchLive = async () => {
            try {
                const tags = await fetchTags();
                setLiveData(tags);
            } catch (err) {
                console.error('Failed to fetch live tags:', err);
            }
        };

        fetchLive();
        interval = setInterval(fetchLive, 2000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
                <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-gray-500 font-medium tracking-wide">Fetching MQTT Details...</p>
            </div>
        );
    }

    if (!connection) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                <div className="bg-red-50 p-6 rounded-2xl border border-red-100 max-w-md">
                    <h2 className="text-xl font-bold text-red-700 mb-2">Connection Not Found</h2>
                    <p className="text-red-600/70 mb-6">The MQTT connection you are looking for does not exist or has been deleted.</p>
                    <button
                        onClick={() => navigate('/connect-mqtt')}
                        className="px-6 py-2.5 bg-red-600 text-white rounded-xl font-semibold shadow-lg shadow-red-200 hover:bg-red-700 transition-all active:scale-95 flex items-center gap-2 mx-auto"
                    >
                        <ArrowLeft size={18} /> Back to Connections
                    </button>
                </div>
            </div>
        );
    }

    // Ensure topics is an array regardless of whether it's stored as text[] or string in DB
    const topics = Array.isArray(connection.topics)
        ? connection.topics
        : (typeof connection.topics === 'string' ? connection.topics.split(',').map(t => t.trim()) : []);

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Advanced Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-white border-b border-gray-100 gap-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/connect-mqtt')}
                        className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl transition-all active:scale-95 group"
                        title="Go Back"
                    >
                        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{connection.host}</h1>
                            {connection.isActive ? (
                                <span className="flex items-center gap-1.5 text-[10px] font-black text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full uppercase tracking-widest animate-pulse">
                                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span> Live
                                </span>
                            ) : (
                                <span className="text-[10px] font-black text-gray-400 bg-gray-50 border border-gray-100 px-2.5 py-1 rounded-full uppercase tracking-widest">
                                    Offline
                                </span>
                            )}
                        </div>
                        <p className="text-sm font-medium text-gray-400 flex items-center gap-2">
                            <Radio size={14} className="text-emerald-500" /> Monitoring {topics.length} Topics • Port: {connection.port}
                        </p>
                    </div>
                </div>

                <div className="flex items-center bg-gray-100/80 p-1.5 rounded-2xl self-start md:self-center backdrop-blur-sm border border-white/50 shadow-inner">
                    <button
                        onClick={() => setViewMode('card')}
                        className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'card'
                            ? 'bg-white text-emerald-600 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'
                            }`}
                    >
                        <LayoutGrid size={18} /> Card View
                    </button>
                    <button
                        onClick={() => setViewMode('table')}
                        className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'table'
                            ? 'bg-white text-emerald-600 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'
                            }`}
                    >
                        <Table size={18} /> Tabular View
                    </button>
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto pt-6 md:pt-8 bg-[#F9FAFB]">
                {viewMode === 'card' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {topics.map((topic, idx) => (
                            <div key={idx} className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group overflow-hidden relative">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                    <Radio size={80} className="text-emerald-600" />
                                </div>
                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                                            <Radio size={20} />
                                        </div>
                                        <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-2.5 py-1 rounded-lg uppercase tracking-wider border border-emerald-100">
                                            MQTT Topic
                                        </span>
                                    </div>
                                    <h3 className="text-lg font-bold text-gray-800 mb-6 truncate group-hover:text-emerald-600 transition-colors" title={topic}>
                                        {topic}
                                    </h3>

                                    <div className="flex items-baseline gap-2">
                                        <span className="text-4xl font-mono font-black text-gray-900 drop-shadow-sm">
                                            {liveData[topic] !== undefined ? liveData[topic] : '---'}
                                        </span>
                                        <span className="text-sm font-bold text-gray-300 tracking-tighter uppercase">Value</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden backdrop-blur-lg">
                        <table className="w-full text-left">
                            <thead className="bg-gray-50/50 border-b border-gray-100">
                                <tr>
                                    <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Topic Path</th>
                                    <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Protocol</th>
                                    <th className="px-8 py-5 text-xs font-black text-emerald-600 uppercase tracking-[0.2em] text-right">Latest Value</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {topics.map((topic, idx) => (
                                    <tr key={idx} className="hover:bg-emerald-50/30 transition-colors group">
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2 h-2 rounded-full bg-emerald-400 group-hover:scale-125 transition-transform"></div>
                                                <span className="text-base font-bold text-gray-800">{topic}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full uppercase tracking-tighter">MQTT</span>
                                        </td>
                                        <td className="px-8 py-5 text-right">
                                            <span className={`text-2xl font-mono font-black transition-colors ${liveData[topic] !== undefined ? 'text-emerald-600' : 'text-gray-300'}`}>
                                                {liveData[topic] !== undefined ? liveData[topic] : '---'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
