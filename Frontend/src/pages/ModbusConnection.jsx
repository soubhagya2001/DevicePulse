import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { connectToModbus, getUserModbusBrokers, deleteModbusConnection } from '../api';
import { useAuth } from '../context/AuthContext';
import { Trash2, Plus, Server, CheckCircle2, XCircle, Eye, Cpu } from 'lucide-react';

export default function ModbusConnection() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [connections, setConnections] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        brokerType: 'MB_TCP',
        host: '',
        port: 502,
        unitId: 1,
        registers: [{ name: '', address: 0, type: 'holding', quantity: 1 }]
    });

    useEffect(() => {
        if (user?.id) loadConnections();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const loadConnections = async () => {
        try {
            const conns = await getUserModbusBrokers(user.id);
            setConnections(conns);
        } catch {
            console.error('Failed to load connections');
        }
    };

    const addRegister = () => {
        setFormData({
            ...formData,
            registers: [...formData.registers, { name: '', address: 0, type: 'holding', quantity: 1 }]
        });
    };

    const updateRegister = (index, field, value) => {
        const newRegisters = [...formData.registers];
        newRegisters[index][field] = value;
        setFormData({ ...formData, registers: newRegisters });
    };

    const removeRegister = (index) => {
        setFormData({
            ...formData,
            registers: formData.registers.filter((_, i) => i !== index)
        });
    };

    const handleConnect = async () => {
        try {
            await connectToModbus({
                userId: user.id,
                brokerType: formData.brokerType,
                host: formData.host,
                port: parseInt(formData.port),
                unitId: parseInt(formData.unitId),
                registers: formData.registers,
                username: user.name
            });
            alert('✅ Modbus connection successful!');
            setShowForm(false);
            loadConnections();
            setFormData({
                brokerType: 'MB_TCP',
                host: '',
                port: 502,
                unitId: 1,
                registers: [{ name: '', address: 0, type: 'holding', quantity: 1 }]
            });
        } catch (err) {
            alert('❌ Connection failed: ' + err.message);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this Modbus connection?')) return;
        try {
            await deleteModbusConnection(id);
            loadConnections();
        } catch {
            alert('Failed to delete connection');
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 pb-12">
            {/* Header Section */}
            <div className="flex flex-wrap items-center justify-between gap-6 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-600 rounded-2xl text-white shadow-lg shadow-blue-100">
                        <Server size={24} strokeWidth={2.5} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 leading-tight">Modbus TCP Gateways</h2>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Configure and monitor industrial PLC connections</p>
                    </div>
                </div>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${showForm ? 'bg-amber-100 text-amber-600 hover:bg-amber-200' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-100'}`}
                >
                    {showForm ? <XCircle size={14} /> : <Plus size={14} />}
                    {showForm ? 'Close Editor' : 'New Connection'}
                </button>
            </div>

            {/* Connection Form Section */}
            {showForm && (
                <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-xl p-8 animate-in slide-in-from-top-4 duration-500">
                    <div className="mb-8">
                        <h3 className="text-lg font-black text-slate-900 leading-none">Gateway Node Configuration</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Network parameters and register mapping</p>
                    </div>

                    <div className="space-y-8">
                        {/* Network Settings */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Static Host / IP</label>
                                <input
                                    type="text"
                                    value={formData.host}
                                    onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                                    placeholder="192.168.1.100"
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-blue-50/50 transition-all outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Polling Port</label>
                                <input
                                    type="number"
                                    value={formData.port}
                                    onChange={(e) => setFormData({ ...formData, port: e.target.value })}
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-blue-50/50 transition-all outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unit Identity</label>
                                <input
                                    type="number"
                                    value={formData.unitId}
                                    onChange={(e) => setFormData({ ...formData, unitId: e.target.value })}
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-blue-50/50 transition-all outline-none"
                                />
                            </div>
                        </div>

                        {/* Registers Management */}
                        <div className="space-y-4">
                            <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                                <span className="text-[11px] font-black text-slate-800 uppercase tracking-widest">Register Mapping ({formData.registers.length})</span>
                                <button
                                    onClick={addRegister}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all"
                                >
                                    <Plus size={10} /> Add Channel
                                </button>
                            </div>

                            <div className="space-y-3">
                                {formData.registers.map((reg, idx) => (
                                    <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-4 bg-slate-50/50 rounded-2xl border border-slate-50 items-end animate-in fade-in zoom-in-95 duration-300">
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Channel Name</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. Temp_Sensor"
                                                value={reg.name}
                                                onChange={(e) => updateRegister(idx, 'name', e.target.value)}
                                                className="w-full px-3 py-2 bg-white border border-slate-100 rounded-xl text-xs font-bold text-slate-700 outline-none"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Address</label>
                                            <input
                                                type="number"
                                                placeholder="40001"
                                                value={reg.address}
                                                onChange={(e) => updateRegister(idx, 'address', parseInt(e.target.value))}
                                                className="w-full px-3 py-2 bg-white border border-slate-100 rounded-xl text-xs font-bold text-slate-700 outline-none"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Type</label>
                                            <select
                                                value={reg.type}
                                                onChange={(e) => updateRegister(idx, 'type', e.target.value)}
                                                className="w-full px-3 py-2 bg-white border border-slate-100 rounded-xl text-xs font-bold text-slate-700 outline-none"
                                            >
                                                <option value="holding">Holding Register</option>
                                                <option value="input">Input Register</option>
                                                <option value="coil">Coil Status</option>
                                                <option value="discrete">Discrete Input</option>
                                            </select>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Quantity</label>
                                            <input
                                                type="number"
                                                value={reg.quantity}
                                                onChange={(e) => updateRegister(idx, 'quantity', parseInt(e.target.value))}
                                                className="w-full px-3 py-2 bg-white border border-slate-100 rounded-xl text-xs font-bold text-slate-700 outline-none"
                                            />
                                        </div>
                                        <div className="flex justify-end">
                                            <button
                                                onClick={() => removeRegister(idx)}
                                                className="p-2.5 text-rose-400 hover:bg-rose-50 hover:text-rose-600 rounded-xl transition-all"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex gap-4 pt-4 border-t border-slate-50">
                            <button
                                onClick={handleConnect}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] shadow-xl shadow-blue-100 transition-all active:scale-95 flex items-center justify-center gap-3"
                            >
                                <CheckCircle2 size={16} /> Establish Modbus Node
                            </button>
                            <button
                                onClick={() => setShowForm(false)}
                                className="px-8 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 py-3.5 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Active Connections Grid */}
            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8 flex flex-col ">
                <div className="mb-8">
                    <h3 className="text-lg font-black text-slate-900 leading-none">Registered Node Registry</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">Synchronized Modbus TCP slave instances</p>
                </div>

                {connections.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-20 text-center space-y-4">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                            <Cpu size={40} />
                        </div>
                        <div>
                            <p className="text-sm font-black text-slate-400 uppercase tracking-tighter">No Active Nodes</p>
                            <p className="text-[10px] font-bold text-slate-300 max-w-[200px] mt-1 mx-auto">Initialize a new Modbus node using the configuration panel above.</p>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {connections.map((conn) => {
                            const registers = typeof conn.registers === 'string' ? JSON.parse(conn.registers) : conn.registers;
                            return (
                                <div key={conn.id} className="relative bg-white border border-slate-100 rounded-[2rem] p-6 hover:shadow-xl hover:shadow-blue-500/5 transition-all group overflow-hidden">
                                    {/* Status Bar */}
                                    <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${conn.isActive ? 'bg-blue-500 shadow-[2px_0_10px_rgba(59,130,246,0.2)]' : 'bg-slate-200'}`} />

                                    <div className="flex justify-between items-start mb-6">
                                        <div className="flex-1 min-w-0 pr-4">
                                            <div className="flex items-center gap-3 mb-1">
                                                <h4 className="text-sm font-black text-slate-800 truncate uppercase tracking-tight">{conn.host}:{conn.port}</h4>
                                                <div className={`w-2 h-2 rounded-full ${conn.isActive ? 'bg-blue-500 animate-pulse' : 'bg-slate-300'}`} />
                                            </div>
                                            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest">
                                                <span className={conn.isActive ? 'text-blue-500' : 'text-slate-400'}>
                                                    {conn.isActive ? 'Stream Ready' : 'Node Offline'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {conn.isActive && (
                                                <button
                                                    onClick={() => navigate(`/modbus-detail/${conn.id}`)}
                                                    className="p-2.5 bg-slate-50 hover:bg-blue-600 text-slate-400 hover:text-white rounded-xl transition-all active:scale-90"
                                                    title="Channel Mapping"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDelete(conn.id)}
                                                className="p-2.5 bg-slate-50 hover:bg-rose-600 text-slate-400 hover:text-white rounded-xl transition-all active:scale-90"
                                                title="Deactivate Node"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="bg-slate-50 rounded-2xl p-4 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Unit Identity</span>
                                                <span className="text-[10px] font-black text-slate-600 truncate max-w-[150px]">{conn.unit_id}</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Channels</span>
                                                <span className="text-[10px] font-black text-slate-600 truncate max-w-[150px]">{registers.length}</span>
                                            </div>
                                        </div>

                                        {/* <div className="mt-4 space-y-2">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Channel Definitions</span>
                                            <div className="flex flex-wrap gap-2">
                                                {registers.slice(0, 4).map((reg, idx) => (
                                                    <div key={idx} className="bg-blue-50/50 border border-blue-100 text-[9px] font-black text-blue-600 px-3 py-1 rounded-lg uppercase tracking-wider">
                                                        {reg.name} ({reg.type[0]}@{reg.address})
                                                    </div>
                                                ))}
                                                {registers.length > 4 && (
                                                    <div className="bg-slate-50 border border-slate-100 text-[9px] font-black text-slate-400 px-3 py-1 rounded-lg">
                                                        +{registers.length - 4} MORE
                                                    </div>
                                                )}
                                            </div>
                                        </div> */}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
