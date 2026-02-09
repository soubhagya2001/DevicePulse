import React, { useState, useEffect } from 'react';
import { connectToModbus, getUserModbusBrokers, deleteModbusConnection } from '../api';
import { useAuth } from '../context/AuthContext';
import { Trash2, Plus, Server } from 'lucide-react';

export default function ModbusConnection() {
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
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-6xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <Server className="text-blue-600" size={32} />
                        Modbus TCP Connections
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
                    <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
                        <h2 className="text-xl font-semibold mb-4 text-gray-700">New Modbus Connection</h2>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Host/IP</label>
                                <input
                                    type="text"
                                    value={formData.host}
                                    onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                                    placeholder="192.168.1.100"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Port</label>
                                <input
                                    type="number"
                                    value={formData.port}
                                    onChange={(e) => setFormData({ ...formData, port: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Unit ID</label>
                                <input
                                    type="number"
                                    value={formData.unitId}
                                    onChange={(e) => setFormData({ ...formData, unitId: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>
                        </div>

                        <div className="mb-4">
                            <div className="flex justify-between items-center mb-2">
                                <label className="block text-sm font-medium text-gray-700">Registers</label>
                                <button
                                    onClick={addRegister}
                                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                                >
                                    + Add Register
                                </button>
                            </div>

                            {formData.registers.map((reg, idx) => (
                                <div key={idx} className="grid grid-cols-5 gap-2 mb-2 items-end">
                                    <input
                                        type="text"
                                        placeholder="Tag name"
                                        value={reg.name}
                                        onChange={(e) => updateRegister(idx, 'name', e.target.value)}
                                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                    />
                                    <input
                                        type="number"
                                        placeholder="Address"
                                        value={reg.address}
                                        onChange={(e) => updateRegister(idx, 'address', parseInt(e.target.value))}
                                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                    />
                                    <select
                                        value={reg.type}
                                        onChange={(e) => updateRegister(idx, 'type', e.target.value)}
                                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                    >
                                        <option value="holding">Holding</option>
                                        <option value="input">Input</option>
                                        <option value="coil">Coil</option>
                                        <option value="discrete">Discrete</option>
                                    </select>
                                    <input
                                        type="number"
                                        placeholder="Qty"
                                        value={reg.quantity}
                                        onChange={(e) => updateRegister(idx, 'quantity', parseInt(e.target.value))}
                                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                                    />
                                    <button
                                        onClick={() => removeRegister(idx)}
                                        className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="flex gap-3">
                            <button
                                onClick={handleConnect}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-medium transition-colors"
                            >
                                Connect
                            </button>
                            <button
                                onClick={() => setShowForm(false)}
                                className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 rounded-lg font-medium transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {/* Active Connections */}
                <div className="bg-white rounded-xl shadow-lg p-6">
                    <h2 className="text-xl font-semibold mb-4 text-gray-700">Active Connections</h2>
                    {connections.length === 0 ? (
                        <p className="text-gray-400 text-center py-8">No active connections</p>
                    ) : (
                        <div className="space-y-3">
                            {connections.map((conn) => (
                                <div key={conn.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-semibold text-gray-800">{conn.host}:{conn.port}</h3>
                                            <p className="text-sm text-gray-500">Unit ID: {conn.unit_id}</p>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {(typeof conn.registers === 'string' ? JSON.parse(conn.registers) : conn.registers).map((reg, idx) => (
                                                    <span key={idx} className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
                                                        {reg.name} ({reg.type}@{reg.address})
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleDelete(conn.id)}
                                            className="text-red-500 hover:text-red-700 p-2"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
