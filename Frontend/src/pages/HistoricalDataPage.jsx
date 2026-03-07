import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    fetchHistoricalData,
    fetchHistoricalDevices,
    fetchTags,
    getUserBrokers,
    getUserModbusBrokers
} from '../api';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import {
    Search,
    Filter,
    Download,
    RefreshCcw,
    Database,
    Calendar,
    Layers,
    ChevronLeft,
    ChevronRight,
    Clock,
    Tag as TagIcon,
    X,
    ChevronDown,
    Check
} from 'lucide-react';

const HistoricalDataPage = () => {
    const { user } = useAuth();
    const [data, setData] = useState([]);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loading, setLoading] = useState(true);
    const [devices, setDevices] = useState([]);

    // Tag Selection State
    const [allTags, setAllTags] = useState({}); // { name: value }
    const [categorizedTags, setCategorizedTags] = useState({ default: [], mqtt: {}, modbus: [] });
    const [selectedTags, setSelectedTags] = useState([]);
    const [tagSearchQuery, setTagSearchQuery] = useState('');
    const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);
    const tagDropdownRef = useRef(null);

    const [filters, setFilters] = useState({
        device: '',
        startDate: '',
        endDate: '',
        limit: 50,
        offset: 0
    });

    const [currentPage, setCurrentPage] = useState(1);

    // Load Metadata (Tags, Devices)
    const loadMetadata = useCallback(async () => {
        try {
            const [tagsData, mqttBrokers, modbusConns, uniqueDevices] = await Promise.all([
                fetchTags(),
                getUserBrokers(user.id),
                getUserModbusBrokers(user.id),
                fetchHistoricalDevices()
            ]);

            setDevices(Array.isArray(uniqueDevices) ? uniqueDevices : []);

            const tagsMap = Array.isArray(tagsData) ? tagsData.reduce((acc, t) => ({ ...acc, [t]: 0 }), {}) : (tagsData || {});
            setAllTags(tagsMap);

            const tagKeys = Object.keys(tagsMap);
            const mapped = {};
            const mqttGrouped = {};
            const modbusList = [];

            mqttBrokers.forEach(b => {
                const brokerName = b.host || b.broker_name || `Broker ${b.id}`;
                const topics = Array.isArray(b.topics) ? b.topics : [b.topics];
                const presentTopics = topics.filter(t => tagKeys.includes(t));
                if (presentTopics.length > 0) {
                    mqttGrouped[brokerName] = presentTopics;
                    presentTopics.forEach(t => { mapped[t] = true; });
                }
            });

            modbusConns.forEach(c => {
                const regs = typeof c.registers === 'string' ? JSON.parse(c.registers) : c.registers;
                regs.forEach(r => { mapped[r.name] = true; modbusList.push(r.name); });
            });

            setCategorizedTags({
                default: tagKeys.filter(t => !mapped[t]),
                mqtt: mqttGrouped,
                modbus: modbusList.filter(t => tagKeys.includes(t))
            });

        } catch (err) {
            console.error("Failed to load metadata:", err);
        }
    }, [user.id]);

    const loadData = useCallback(async (currentFilters = filters, page = currentPage) => {
        setLoading(true);
        try {
            const offset = (page - 1) * currentFilters.limit;
            const apiFilters = {
                ...currentFilters,
                tagNames: selectedTags.join(','),
                offset
            };
            const result = await fetchHistoricalData(apiFilters);
            setData(result.rows || []);
            setTotalRecords(result.total || 0);
        } catch (err) {
            console.error("Failed to fetch historical data:", err);
        } finally {
            setLoading(false);
        }
    }, [filters, selectedTags, currentPage]);

    useEffect(() => {
        loadMetadata().then(() => {
            loadData();
        });
    }, [loadMetadata]);

    // Handle outside click for tag dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (tagDropdownRef.current && !tagDropdownRef.current.contains(event.target)) {
                setIsTagDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        const newFilters = { ...filters, [name]: value };
        if (name === 'limit') {
            setCurrentPage(1); // Reset to page 1 on limit change
            setFilters({ ...newFilters, offset: 0 });
            loadData({ ...newFilters, offset: 0 }, 1);
        } else {
            setFilters(newFilters);
        }
    };

    const handlePageChange = (newPage) => {
        if (newPage < 1 || newPage > Math.ceil(totalRecords / filters.limit)) return;
        setCurrentPage(newPage);
        loadData(filters, newPage);
    };

    const toggleTagSelection = (tag) => {
        setSelectedTags(prev =>
            prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
        );
    };

    const removeTag = (tag) => {
        setSelectedTags(prev => prev.filter(t => t !== tag));
    };

    const filteredTags = {
        default: categorizedTags.default.filter(t => t.toLowerCase().includes(tagSearchQuery.toLowerCase())),
        mqtt: Object.entries(categorizedTags.mqtt).reduce((acc, [broker, topics]) => {
            const filtered = topics.filter(t => t.toLowerCase().includes(tagSearchQuery.toLowerCase()));
            if (filtered.length > 0) acc[broker] = filtered;
            return acc;
        }, {}),
        modbus: categorizedTags.modbus.filter(t => t.toLowerCase().includes(tagSearchQuery.toLowerCase()))
    };

    const resetFilters = async () => {
        const defaultFilters = {
            device: '',
            startDate: '',
            endDate: '',
            limit: 50,
            offset: 0
        };
        setSelectedTags([]);
        setFilters(defaultFilters);
        setCurrentPage(1);
        loadData(defaultFilters, 1);
    };

    const exportToCSV = () => {
        if (data.length === 0) return;

        const headers = ['Timestamp', 'Tag Name', 'Value', 'Device Source'];
        const rows = data.map(row => [
            `"${new Date(row.time).toLocaleString()}"`,
            `"${row.tag_name}"`,
            `"${typeof row.tag_value === 'object' ? row.tag_value.val : row.tag_value}"`,
            `"${row.device}"`
        ]);

        let csvContent = "sep=,\n" // Help Excel identify separator
            + headers.join(",") + "\n"
            + rows.map(e => e.join(",")).join("\n");

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `telemetry_export_${new Date().getTime()}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const totalPages = Math.ceil(totalRecords / filters.limit) || 1;

    if (loading && data.length === 0) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
                <Loader message="Fetching telemetry archives..." />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-h-full overflow-hidden">

            {/* Search & Meta Controls */}
            <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-200/10 flex flex-col gap-6">

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-100">
                            <Database size={20} strokeWidth={2.5} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-slate-900 leading-tight">Historical Archives</h2>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Time-series telemetry retrieval system</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => loadData()}
                            className="p-3 bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                            title="Refresh Data"
                        >
                            <RefreshCcw size={18} />
                        </button>
                        <button
                            onClick={exportToCSV}
                            disabled={data.length === 0}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest shadow-lg shadow-emerald-100 transition-all flex items-center gap-2 disabled:opacity-50 disabled:shadow-none"
                        >
                            <Download size={14} /> Export Logs
                        </button>
                    </div>
                </div>

                {/* Filter Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-2">

                    {/* Tag Multi-Select */}
                    <div className="xl:col-span-2 space-y-2 relative" ref={tagDropdownRef}>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Telemetry Tags</label>
                        <div
                            onClick={() => setIsTagDropdownOpen(!isTagDropdownOpen)}
                            className="min-h-[46px] w-full bg-slate-50 rounded-xl px-3 py-2 flex flex-wrap gap-2 items-center cursor-pointer border-2 border-transparent focus-within:border-indigo-100 hover:bg-slate-100/50 transition-all"
                        >
                            <TagIcon size={14} className="text-slate-400 flex-shrink-0" />
                            {selectedTags.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5 overflow-hidden max-h-[32px]">
                                    {selectedTags.slice(0, 2).map(tag => (
                                        <span key={tag} className="bg-white border border-slate-200 px-2 py-0.5 rounded-lg text-[10px] font-black text-indigo-600 flex items-center gap-1 shadow-sm whitespace-nowrap">
                                            {tag}
                                            <X size={10} className="hover:text-rose-500 transition-colors" onClick={(e) => { e.stopPropagation(); removeTag(tag); }} />
                                        </span>
                                    ))}
                                    {selectedTags.length > 2 && (
                                        <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-0.5 rounded-lg">
                                            +{selectedTags.length - 2} more
                                        </span>
                                    )}
                                </div>
                            ) : (
                                <span className="text-xs text-slate-400 font-bold">Select tags...</span>
                            )}
                            <ChevronDown size={14} className={`ml-auto text-slate-400 transition-transform flex-shrink-0 ${isTagDropdownOpen ? 'rotate-180' : ''}`} />
                        </div>

                        {isTagDropdownOpen && (
                            <div className="absolute top-[105%] left-0 w-full bg-white border border-slate-100 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                                <div className="p-3 border-b border-slate-50">
                                    <div className="relative">
                                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                        <input
                                            autoFocus
                                            type="text"
                                            placeholder="Fuzzy search tags..."
                                            className="w-full bg-slate-50 rounded-xl py-2.5 pl-9 pr-4 text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-100 transition-all"
                                            value={tagSearchQuery}
                                            onChange={(e) => setTagSearchQuery(e.target.value)}
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                    </div>
                                </div>
                                <div className="max-h-64 overflow-y-auto p-2 space-y-4">

                                    {/* Selected Items (Sticky Top Recommendation) */}
                                    {selectedTags.length > 0 && tagSearchQuery === '' && (
                                        <div className="space-y-1 pb-2 border-b border-slate-50">
                                            <p className="px-2 text-[9px] font-black text-indigo-600 uppercase tracking-widest">Active Selections</p>
                                            {selectedTags.map(tag => (
                                                <div
                                                    key={tag}
                                                    onClick={(e) => { e.stopPropagation(); toggleTagSelection(tag); }}
                                                    className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-xs font-bold transition-colors bg-indigo-50 text-indigo-700"
                                                >
                                                    {tag}
                                                    <Check size={14} />
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Categorized List (excluding already shown selected if not searching) */}
                                    {/* Default Section */}
                                    {filteredTags.default.filter(t => !selectedTags.includes(t) || tagSearchQuery !== '').length > 0 && (
                                        <div className="space-y-1">
                                            <p className="px-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">Default Tags</p>
                                            {filteredTags.default
                                                .filter(t => !selectedTags.includes(t) || tagSearchQuery !== '')
                                                .map(tag => (
                                                    <div
                                                        key={tag}
                                                        onClick={(e) => { e.stopPropagation(); toggleTagSelection(tag); }}
                                                        className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-xs font-bold transition-colors ${selectedTags.includes(tag) ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50 text-slate-600'}`}
                                                    >
                                                        {tag}
                                                        {selectedTags.includes(tag) && <Check size={14} />}
                                                    </div>
                                                ))}
                                        </div>
                                    )}

                                    {/* MQTT Section */}
                                    {Object.entries(filteredTags.mqtt).map(([broker, topics]) => {
                                        const visibleTopics = topics.filter(t => !selectedTags.includes(t) || tagSearchQuery !== '');
                                        if (visibleTopics.length === 0) return null;
                                        return (
                                            <div key={broker} className="space-y-1">
                                                <p className="px-2 text-[9px] font-black text-emerald-500 uppercase tracking-widest">{broker}</p>
                                                {visibleTopics.map(tag => (
                                                    <div
                                                        key={tag}
                                                        onClick={(e) => { e.stopPropagation(); toggleTagSelection(tag); }}
                                                        className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-xs font-bold transition-colors ${selectedTags.includes(tag) ? 'bg-emerald-50 text-emerald-700' : 'hover:bg-slate-50 text-slate-600'}`}
                                                    >
                                                        {tag}
                                                        {selectedTags.includes(tag) && <Check size={14} className="text-emerald-500" />}
                                                    </div>
                                                ))}
                                            </div>
                                        );
                                    })}

                                    {/* Modbus Section */}
                                    {filteredTags.modbus.filter(t => !selectedTags.includes(t) || tagSearchQuery !== '').length > 0 && (
                                        <div className="space-y-1">
                                            <p className="px-2 text-[9px] font-black text-amber-500 uppercase tracking-widest">Modbus Registers</p>
                                            {filteredTags.modbus
                                                .filter(t => !selectedTags.includes(t) || tagSearchQuery !== '')
                                                .map(tag => (
                                                    <div
                                                        key={tag}
                                                        onClick={(e) => { e.stopPropagation(); toggleTagSelection(tag); }}
                                                        className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-xs font-bold transition-colors ${selectedTags.includes(tag) ? 'bg-amber-50 text-amber-700' : 'hover:bg-slate-50 text-slate-600'}`}
                                                    >
                                                        {tag}
                                                        {selectedTags.includes(tag) && <Check size={14} className="text-amber-500" />}
                                                    </div>
                                                ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="space-y-2 xl:col-span-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Source</label>
                        <div className="relative group">
                            <Layers className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-600 transition-colors" size={14} />
                            <select
                                name="device"
                                value={filters.device}
                                onChange={handleFilterChange}
                                className="w-full bg-slate-50 border-none rounded-xl h-[40px] pl-10 pr-4 text-xs font-bold text-slate-700 focus:ring-4 focus:ring-indigo-50 transition-all outline-none appearance-none"
                            >
                                <option value="">All Sources</option>
                                {devices.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-2 xl:col-span-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Time Range</label>
                        <div className="flex items-center gap-2">
                            <input
                                type="datetime-local"
                                name="startDate"
                                value={filters.startDate}
                                onChange={handleFilterChange}
                                className="w-full bg-slate-50 border-none rounded-xl h-[40px] px-3 text-[10px] font-black text-slate-700 transition-all outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                            <span className="text-slate-300 font-bold">-</span>
                            <input
                                type="datetime-local"
                                name="endDate"
                                value={filters.endDate}
                                onChange={handleFilterChange}
                                className="w-full bg-slate-50 border-none rounded-xl h-[40px] px-3 text-[10px] font-black text-slate-700 transition-all outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Limit</label>
                        <select
                            name="limit"
                            value={filters.limit}
                            onChange={handleFilterChange}
                            className="w-full bg-slate-50 border-none rounded-xl h-[40px] px-4 text-xs font-bold text-slate-700 focus:ring-4 focus:ring-indigo-50 transition-all outline-none appearance-none"
                        >
                            <option value="50">50</option>
                            <option value="100">100</option>
                            <option value="500">500</option>
                            <option value="1000">1000</option>
                        </select>
                    </div>

                </div>

                <div className="flex items-center justify-between py-0.5 border-t border-slate-50">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 leading-none">
                        <Clock size={12} />
                        Showing <span className="text-indigo-600 font-black">{(currentPage - 1) * filters.limit + 1}-{Math.min(currentPage * filters.limit, totalRecords)}</span>
                        of <span className="text-slate-900 font-black">{totalRecords}</span>
                    </div>

                    <div className="flex items-center gap-4">
                        <button
                            onClick={resetFilters}
                            className="text-slate-400 hover:text-rose-500 text-[10px] font-black uppercase tracking-widest transition-colors"
                        >
                            Clear Filters
                        </button>

                        <button
                            onClick={() => { setCurrentPage(1); loadData(filters, 1); }}
                            className="bg-slate-900 text-white px-5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-md hover:bg-indigo-600 transition-all active:scale-95 flex items-center gap-1.5"
                        >
                            <Search size={14} /> Execute Search
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Table Container */}
            <div className="flex-1 bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-gray-200/10 flex flex-col min-h-0">
                <div className="flex-1 overflow-auto scrollbar-thin scrollbar-thumb-slate-200">
                    <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 bg-white z-10 shadow-sm">
                            <tr className="bg-slate-50/50">
                                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">Timestamp</th>
                                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">Telemetry Tag</th>
                                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 text-center">Value</th>
                                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">Device Source</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                            {loading ? (
                                Array.from({ length: 10 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td colSpan="4" className="px-8 py-4">
                                            <div className="h-6 bg-slate-50 rounded-lg w-full"></div>
                                        </td>
                                    </tr>
                                ))
                            ) : data.length > 0 ? (
                                data.map((row) => (
                                    <tr key={row.id + row.time} className="hover:bg-indigo-50/30 transition-all group">
                                        <td className="px-8 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-indigo-600 transition-all flex items-center justify-center text-slate-400 group-hover:text-white shadow-sm">
                                                    <Clock size={12} />
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-black text-slate-700 leading-none">
                                                        {new Date(row.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                    </p>
                                                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                                        {new Date(row.time).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-4">
                                            <div className="flex items-center gap-2">
                                                <div className={`w-1.5 h-1.5 rounded-full ${row.device.startsWith('SIM') ? 'bg-amber-400' : 'bg-emerald-400'}`}></div>
                                                <span className="text-[11px] font-black text-slate-600 tracking-tight">
                                                    {row.tag_name}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-4 text-center">
                                            <div className="inline-block px-5 py-2 bg-slate-50 rounded-xl border border-slate-100 min-w-[100px] shadow-sm group-hover:bg-white group-hover:border-indigo-100 transition-all">
                                                <span className="text-xs font-black text-indigo-600">
                                                    {typeof row.tag_value === 'object' ? row.tag_value.val : row.tag_value}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-4">
                                            <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border
                             ${row.device.startsWith('SIM') ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
                                                {row.device}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4" className="px-8 py-32 text-center">
                                        <div className="flex flex-col items-center gap-4 opacity-40">
                                            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                                                <Database size={40} />
                                            </div>
                                            <div className="space-y-1">
                                                <h3 className="text-lg font-black text-slate-900 tracking-tighter uppercase">No Archives Found</h3>
                                                <p className="text-xs font-bold text-slate-400">Try adjusting your filters or data source selection</p>
                                            </div>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Footer Pagination */}
                <div className="px-6 py-2 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-4 text-xs font-bold text-slate-400">
                        <span className="bg-white px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm">
                            Page <span className="text-slate-900 font-black">{currentPage}</span> of <span className="text-slate-900 font-black">{totalPages}</span>
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            disabled={currentPage === 1 || loading}
                            onClick={() => handlePageChange(currentPage - 1)}
                            className="p-2.5 rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
                        >
                            <ChevronLeft size={20} />
                        </button>

                        <div className="flex items-center gap-1 mx-2">
                            {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                                let pageNum;
                                if (totalPages <= 5) pageNum = i + 1;
                                else if (currentPage <= 3) pageNum = i + 1;
                                else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                                else pageNum = currentPage - 2 + i;

                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => handlePageChange(pageNum)}
                                        className={`w-8 h-8 rounded-lg text-[11px] font-black transition-all ${currentPage === pageNum ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-white border border-slate-100 text-slate-400 hover:bg-slate-50'}`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            disabled={currentPage === totalPages || loading}
                            onClick={() => handlePageChange(currentPage + 1)}
                            className="p-2 rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all disabled:opacity-30 disabled:cursor-not-allowed shadow-sm"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HistoricalDataPage;
