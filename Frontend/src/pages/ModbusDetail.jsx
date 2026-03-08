import React, { useState, useEffect } from 'react';
import { ArrowLeft, Table, LayoutGrid, Activity, RefreshCw } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { getModbusBrokerDetail, fetchTags } from '../api';

export default function ModbusDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [connection, setConnection] = useState(null);
    const [liveData, setLiveData] = useState({});
    const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadDetail = async () => {
            try {
                const data = await getModbusBrokerDetail(id);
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
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-gray-500 font-medium tracking-wide">Fetching Connection Details...</p>
            </div>
        );
    }

    if (!connection) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                <div className="bg-red-50 p-6 rounded-2xl border border-red-100 max-w-md">
                    <h2 className="text-xl font-bold text-red-700 mb-2">Connection Not Found</h2>
                    <p className="text-red-600/70 mb-6">The Modbus connection you are looking for does not exist or has been deleted.</p>
                    <button
                        onClick={() => navigate('/connect-modbus')}
                        className="px-6 py-2.5 bg-red-600 text-white rounded-xl font-semibold shadow-lg shadow-red-200 hover:bg-red-700 transition-all active:scale-95 flex items-center gap-2 mx-auto"
                    >
                        <ArrowLeft size={18} /> Back to Connections
                    </button>
                </div>
            </div>
        );
    }

    const registers = typeof connection.registers === 'string' ? JSON.parse(connection.registers) : connection.registers;

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Advanced Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-white border-b border-gray-100 gap-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/connect-modbus')}
                        className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl transition-all active:scale-95 group"
                        title="Go Back"
                    >
                        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{connection.host}:{connection.port}</h1>
                            {connection.isActive ? (
                                <span className="flex items-center gap-1.5 text-[10px] font-black text-green-600 bg-green-50 border border-green-100 px-2.5 py-1 rounded-full uppercase tracking-widest animate-pulse">
                                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Live
                                </span>
                            ) : (
                                <span className="text-[10px] font-black text-gray-400 bg-gray-50 border border-gray-100 px-2.5 py-1 rounded-full uppercase tracking-widest">
                                    Offline
                                </span>
                            )}
                        </div>
                        <p className="text-sm font-medium text-gray-400 flex items-center gap-2">
                            <RefreshCw size={14} className="animate-spin-slow" /> Monitoring {registers.length} Tags • Unit ID: {connection.unit_id}
                        </p>
                    </div>
                </div>

                <div className="flex items-center bg-gray-100/80 p-1.5 rounded-2xl self-start md:self-center backdrop-blur-sm border border-white/50 shadow-inner">
                    <button
                        onClick={() => setViewMode('card')}
                        className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'card'
                                ? 'bg-white text-blue-600 shadow-sm'
                                : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'
                            }`}
                    >
                        <LayoutGrid size={18} /> Card View
                    </button>
                    <button
                        onClick={() => setViewMode('table')}
                        className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === 'table'
                                ? 'bg-white text-blue-600 shadow-sm'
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
                        {registers.map((reg, idx) => (
                            <div key={idx} className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group overflow-hidden relative">
                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                    <Activity size={80} className="text-blue-600" />
                                </div>
                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                                            <Activity size={20} />
                                        </div>
                                        <span className="text-[10px] font-black text-blue-500 bg-blue-50 px-2.5 py-1 rounded-lg uppercase tracking-wider border border-blue-100">
                                            {reg.type}
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-800 mb-0.5 truncate group-hover:text-blue-600 transition-colors" title={reg.name}>
                                        {reg.name}
                                    </h3>
                                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-6 border-b border-gray-50 pb-2">
                                        Addr: {reg.address} • Qty: {reg.quantity}
                                    </p>
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-4xl font-mono font-black text-gray-900 drop-shadow-sm">
                                            {liveData[reg.name] !== undefined ? liveData[reg.name] : '---'}
                                        </span>
                                        <span className="text-sm font-bold text-gray-300">Val</span>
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
                                    <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Tag Name</th>
                                    <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Type</th>
                                    <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-center">Address</th>
                                    <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-center">Quantity</th>
                                    <th className="px-8 py-5 text-xs font-black text-blue-600 uppercase tracking-[0.2em] text-right">Live Value</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {registers.map((reg, idx) => (
                                    <tr key={idx} className="hover:bg-blue-50/30 transition-colors group">
                                        <td className="px-8 py-5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2 h-2 rounded-full bg-blue-400 group-hover:scale-125 transition-transform"></div>
                                                <span className="text-base font-bold text-gray-800">{reg.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-5">
                                            <span className="text-xs font-bold text-gray-500 bg-gray-100 px-3 py-1 rounded-full capitalize">{reg.type}</span>
                                        </td>
                                        <td className="px-8 py-5 text-center font-mono font-semibold text-gray-400">{reg.address}</td>
                                        <td className="px-8 py-5 text-center font-mono font-semibold text-gray-400">{reg.quantity}</td>
                                        <td className="px-8 py-5 text-right">
                                            <span className={`text-2xl font-mono font-black transition-colors ${liveData[reg.name] !== undefined ? 'text-blue-600' : 'text-gray-300'}`}>
                                                {liveData[reg.name] !== undefined ? liveData[reg.name] : '---'}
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
