import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    getArMappings,
    deleteArMapping,
    updateArMapping,
    fetchTags
} from '../api';
import DynamicTable from '../components/DynamicTable';
import {
    Plus,
    MapPin,
    Edit2,
    Trash2,
    Search,
    Settings2,
    ExternalLink,
    Database,
    X
} from 'lucide-react';
import Toast from '../components/Toast';

export default function ArManagement() {
    const { user } = useAuth();
    const [mappings, setMappings] = useState([]);
    const [availableTags, setAvailableTags] = useState([]);
    const [toasts, setToasts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // Edit State
    const [editingMapping, setEditingMapping] = useState(null);
    const [editFormData, setEditFormData] = useState({
        deviceName: '',
        locationName: '',
        tags: [],
        description: ''
    });

    const addToast = useCallback((toast) => {
        const id = Date.now();
        setToasts(prev => [...prev, { ...toast, id }]);
    }, []);

    const fetchAllData = useCallback(async () => {
        if (!user?.id) return;
        setIsLoading(true);
        try {
            const data = await getArMappings(user.id);
            setMappings(data);
            const tags = await fetchTags();
            const tagsArray = Array.isArray(tags) ? tags : Object.keys(tags || {});
            setAvailableTags(tagsArray);
        } catch (err) {
            console.error(err);
            addToast({
                type: 'ALERT',
                title: 'Error',
                message: 'Failed to fetch AR mappings.'
            });
        } finally {
            setIsLoading(false);
        }
    }, [user?.id, addToast]);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    const removeToast = (id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    const handleDelete = async (mapping) => {
        if (!window.confirm(`Are you sure you want to delete the mapping for "${mapping.device_name}"?`)) return;

        try {
            await deleteArMapping(mapping.id);
            setMappings(prev => prev.filter(m => m.id !== mapping.id));
            addToast({
                type: 'SUCCESS',
                title: 'Deleted',
                message: 'Mapping removed successfully.'
            });
        } catch (err) {
            console.error(err);
            addToast({
                type: 'ALERT',
                title: 'Error',
                message: 'Could not delete mapping.'
            });
        }
    };

    const openEditModal = (mapping) => {
        setEditingMapping(mapping);
        setEditFormData({
            deviceName: mapping.device_name,
            locationName: mapping.location_name,
            tags: mapping.tags,
            description: mapping.description || ''
        });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        try {
            const updated = await updateArMapping(editingMapping.id, {
                device_name: editFormData.deviceName,
                location_name: editFormData.locationName,
                tags: editFormData.tags,
                description: editFormData.description,
                modified_by: user.name
            });

            setMappings(prev => prev.map(m => m.id === updated.id ? updated : m));
            setEditingMapping(null);
            addToast({
                type: 'SUCCESS',
                title: 'Updated',
                message: 'AR mapping updated successfully.'
            });
        } catch (err) {
            console.error(err);
            addToast({
                type: 'ALERT',
                title: 'Error',
                message: 'Update failed.'
            });
        }
    };

    const handleTrack = (mapping) => {
        // Redirect to AR mode with tracking parameters
        window.location.href = `/ar-mode?trackId=${mapping.id}&lat=${mapping.latitude}&lng=${mapping.longitude}`;
    };

    const columns = [
        {
            label: 'Device & Location',
            key: 'device_name',
            render: (val, row) => (
                <div className="flex items-center gap-4 py-2">
                    <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm">
                        <Settings2 size={24} />
                    </div>
                    <div className="flex flex-col">
                        <span className="font-black text-gray-900 leading-tight">{val}</span>
                        <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 mt-1 flex items-center gap-1">
                            <MapPin size={10} /> {row.location_name}
                        </span>
                    </div>
                </div>
            )
        },
        {
            label: 'Coordinates',
            key: 'latitude',
            render: (val, row) => (
                <div className="flex flex-col font-mono text-[10px] text-gray-500 bg-gray-50 px-3 py-2 rounded-xl border border-gray-100 italic min-w-[120px]">
                    <div className="flex justify-between gap-2">
                        <span className="text-indigo-400 font-bold">LAT</span>
                        <span>{typeof val === 'number' ? val.toFixed(6) : 'N/A'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-indigo-400 font-bold">LNG</span>
                        <span>{typeof row.longitude === 'number' ? row.longitude.toFixed(6) : 'N/A'}</span>
                    </div>
                </div>
            )
        },
        {
            label: 'Assigned Tags',
            key: 'tags',
            render: (tags) => (
                <div className="flex flex-wrap gap-1 max-w-xs">
                    {(tags || []).map(tag => (
                        <span key={tag} className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-md text-[10px] font-black uppercase tracking-tighter border border-indigo-200">
                            {tag}
                        </span>
                    ))}
                </div>
            )
        },
        {
            label: 'Registration',
            key: 'date_of_insertion',
            render: (val) => (
                <div className="flex flex-col">
                    <span className="text-xs font-bold text-gray-700">{val ? new Date(val).toLocaleDateString() : '---'}</span>
                    <span className="text-[9px] text-gray-400 uppercase font-black">{val ? new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                </div>
            )
        }
    ];

    return (
        <div className="space-y-8 h-full flex flex-col">
            {/* Header Card - Compact Version */}
            <div className="bg-white rounded-[2rem] py-4 px-8 shadow-sm border border-gray-100 relative overflow-hidden group">
                <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110 duration-700 opacity-50" />

                <div className="relative flex justify-between items-center gap-6">
                    <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-100 rotate-2 group-hover:rotate-0 transition-transform flex-shrink-0">
                            <Database size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-gray-900 tracking-tighter leading-none mb-1 uppercase italic">AR Tag Registry</h2>
                            <p className="text-gray-400 font-bold max-w-md leading-tight text-[9px] uppercase tracking-widest">
                                Geo-spatial mapping of industrial telemetry signals.
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            onClick={() => window.location.href = '/ar-mode'}
                            className="bg-gray-50 text-gray-700 px-6 py-2.5 rounded-2xl font-black uppercase tracking-widest text-[9px] hover:bg-gray-100 transition-all flex items-center gap-2 border border-gray-100"
                        >
                            <ExternalLink size={12} /> AR
                        </button>
                        <button
                            onClick={() => window.location.href = '/ar-mode'}
                            className="bg-indigo-600 text-white px-6 py-2.5 rounded-2xl font-black uppercase tracking-widest text-[9px] hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all flex items-center gap-2"
                        >
                            <Plus size={12} /> Deployment
                        </button>
                    </div>
                </div>
            </div>

            {/* Table Section */}
            <div className="flex-1 bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden flex flex-col p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-4 bg-gray-50 border border-gray-100 px-6 py-3 rounded-2xl w-full max-w-md focus-within:ring-2 focus-within:ring-indigo-200 transition-all">
                        <Search size={18} className="text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search by device or site..."
                            className="bg-transparent border-none focus:ring-0 text-sm font-bold text-gray-900 placeholder:text-gray-300 w-full"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-gray-200 pr-2">
                    {isLoading ? (
                        <div className="h-full flex flex-col items-center justify-center gap-4">
                            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-gray-400 font-black uppercase tracking-widest text-xs">Fetching Registry...</span>
                        </div>
                    ) : mappings.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-gray-50/50 rounded-[2rem] border-2 border-dashed border-gray-100">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-300 mb-6">
                                <MapPin size={40} />
                            </div>
                            <h3 className="text-xl font-black text-gray-900 mb-2">No AR Mappings Found</h3>
                            <p className="text-gray-400 text-sm font-medium mb-8 max-w-xs">You haven't mapped any tags to physical locations yet.</p>
                            <button
                                onClick={() => window.location.href = '/ar-mode'}
                                className="bg-indigo-600 text-white px-10 py-4 rounded-3xl font-black uppercase tracking-widest text-[10px] hover:bg-indigo-700 shadow-lg"
                            >
                                Create Your First Mapping
                            </button>
                        </div>
                    ) : (
                        <DynamicTable
                            data={mappings}
                            columns={columns}
                            showActions
                            onEdit={openEditModal}
                            onTrack={handleTrack}
                            onDelete={handleDelete}
                            pageSize={8}
                        />
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            {editingMapping && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-xl rounded-[3rem] shadow-2xl p-10">
                        <div className="flex justify-between items-center mb-10">
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
                                    <Edit2 size={24} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-gray-900 tracking-tighter">Edit AR Mapping</h2>
                                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">Updating Configuration</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setEditingMapping(null)}
                                className="p-4 bg-gray-50 rounded-2xl text-gray-400 hover:text-gray-900 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-6">
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Device Name</label>
                                <input
                                    type="text"
                                    required
                                    value={editFormData.deviceName}
                                    onChange={e => setEditFormData(prev => ({ ...prev, deviceName: e.target.value }))}
                                    className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Location Name</label>
                                <input
                                    type="text"
                                    required
                                    value={editFormData.locationName}
                                    onChange={e => setEditFormData(prev => ({ ...prev, locationName: e.target.value }))}
                                    className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Modify Tags</label>
                                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-4 bg-gray-50 rounded-2xl">
                                    {availableTags.map(tag => {
                                        const selected = editFormData.tags.includes(tag);
                                        return (
                                            <button
                                                key={tag}
                                                type="button"
                                                onClick={() => setEditFormData(prev => ({
                                                    ...prev,
                                                    tags: selected
                                                        ? prev.tags.filter(t => t !== tag)
                                                        : [...prev.tags, tag]
                                                }))}
                                                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all
                                            ${selected
                                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                                                        : 'bg-white text-gray-500 border-gray-100 hover:border-indigo-200'}`}
                                            >
                                                {tag}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex gap-4 pt-6">
                                <button
                                    type="button"
                                    onClick={() => setEditingMapping(null)}
                                    className="flex-1 bg-gray-50 text-gray-500 font-black py-5 rounded-3xl hover:bg-gray-100 uppercase tracking-widest text-[10px]"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 bg-indigo-600 text-white font-black py-5 rounded-3xl hover:bg-indigo-700 shadow-xl shadow-indigo-100 uppercase tracking-widest text-[10px]"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Notifications */}
            <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-3">
                {toasts.map(toast => (
                    <Toast
                        key={toast.id}
                        toast={toast}
                        onClose={() => removeToast(toast.id)}
                    />
                ))}
            </div>
        </div>
    );
}
