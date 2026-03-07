import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    Search,
    ChevronLeft,
    Save,
    CheckCircle2,
    AlertTriangle,
    Database,
    Code2,
    Activity,
    Play,
    BellRing,
    X,
    ShieldAlert,
    Type,
    Delete,
    Terminal,
    Hash,
    MousePointer2
} from 'lucide-react';
import { fetchTags, getAlertById, createAlert, updateAlert, getUserBrokers, getUserModbusBrokers } from '../api';
import { useAuth } from '../context/AuthContext';
import * as expressionEval from 'expression-eval';
import Toast from '../components/Toast';

export default function AlertBuilderPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [tagsData, setTagsData] = useState({});
    const [searchQuery, setSearchQuery] = useState('');
    const [tokens, setTokens] = useState([]);
    const [alertName, setAlertName] = useState('');
    const [customValue, setCustomValue] = useState('');
    const [notifyEmail, setNotifyEmail] = useState(false);
    const [isValidating, setIsValidating] = useState(false);
    const [isValidated, setIsValidated] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [toasts, setToasts] = useState([]);

    const builderRef = useRef(null);

    const [mqttMapping, setMqttMapping] = useState({}); // tag -> category name
    const [categorizedTags, setCategorizedTags] = useState({ default: [], mqtt: [], modbus: [] });

    useEffect(() => {
        const loadTags = async () => {
            if (!user?.id) return;
            try {
                const [allTags, mqttBrokers, modbusConns] = await Promise.all([
                    fetchTags(),
                    getUserBrokers(user.id),
                    getUserModbusBrokers(user.id)
                ]);

                const tagsMap = Array.isArray(allTags) ? allTags.reduce((acc, t) => ({ ...acc, [t]: 0 }), {}) : (allTags || {});
                setTagsData(tagsMap);

                const mapped = {};
                const mqttGrouped = {};
                const modbusList = [];

                const tagKeys = Object.keys(tagsMap);

                mqttBrokers.forEach(b => {
                    const brokerName = b.host || b.broker_name || `Broker ${b.id}`;
                    const topics = Array.isArray(b.topics) ? b.topics : [b.topics];
                    const presentTopics = topics.filter(t => tagKeys.includes(t));
                    if (presentTopics.length > 0) {
                        mqttGrouped[brokerName] = presentTopics;
                        presentTopics.forEach(t => { mapped[t] = brokerName; });
                    }
                });

                modbusConns.forEach(c => {
                    const regs = typeof c.registers === 'string' ? JSON.parse(c.registers) : c.registers;
                    regs.forEach(r => { mapped[r.name] = 'modbus'; modbusList.push(r.name); });
                });

                setMqttMapping(mapped);

                setCategorizedTags({
                    default: tagKeys.filter(t => !mapped[t]),
                    mqtt: mqttGrouped,
                    modbus: modbusList.filter(t => tagKeys.includes(t))
                });

            } catch (err) {
                console.error("Failed to load telemetry data:", err);
            }
        };

        const loadAlert = async () => {
            if (id) {
                try {
                    const alert = await getAlertById(id);
                    if (alert) {
                        setAlertName(alert.name);
                        setNotifyEmail(alert.notify_email);
                        const savedExpr = alert.condition_expression;
                        const reconstructed = savedExpr.trim().split(/\s+/).map(part => {
                            if (part.startsWith('"') && part.endsWith('"')) return { type: 'string_lit', value: part };
                            const ops = ['+', '-', '*', '/', '>', '<', '>=', '<=', '==', '!=', '&&', '||', '(', ')'];
                            if (ops.includes(part)) return { type: 'operator', value: part };
                            if (!isNaN(parseFloat(part)) && isFinite(part)) return { type: 'value', value: part };
                            return { type: 'tag', value: part };
                        });
                        setTokens(reconstructed);
                    }
                } catch (err) {
                    console.error("Failed to load alert:", err);
                }
            }
        };

        loadTags();
        loadAlert();
    }, [id, user?.id]);

    const showToast = (toast) => {
        const tid = Date.now();
        setToasts((prev) => [...prev, { ...toast, id: tid }]);
    };

    const removeToast = (tid) => {
        setToasts((prev) => prev.filter((t) => t.id !== tid));
    };

    const getTagCategory = (tag) => {
        return mqttMapping[tag] || 'default';
    };

    const handleAddToken = (val, type = 'operator') => {
        if (type === 'tag') {
            const currentTagTokens = tokens.filter(t => t.type === 'tag');
            if (currentTagTokens.length > 0) {
                const existingCategory = getTagCategory(currentTagTokens[0].value);
                const newCategory = getTagCategory(val);
                if (existingCategory !== newCategory) {
                    showToast({
                        type: 'ALERT',
                        title: 'Category Mismatch',
                        message: `Cannot mix ${existingCategory} tags with ${newCategory} tags.`
                    });
                    return;
                }
            }
        }
        setTokens(prev => [...prev, { type, value: val }]);
        setIsValidated(false);
    };

    const handleAddCustom = (e) => {
        e.preventDefault();
        if (!customValue.trim()) return;
        let type = 'value';
        let val = customValue.trim();
        if (isNaN(parseFloat(val))) {
            type = 'string_lit';
            val = `"${val}"`;
        }
        handleAddToken(val, type);
        setCustomValue('');
    };

    const removeLastToken = () => {
        setTokens(prev => prev.slice(0, -1));
        setIsValidated(false);
    };

    const clearTokens = () => {
        setTokens([]);
        setIsValidated(false);
    };

    const buildExpressionString = () => {
        return tokens.map(t => t.value).join(' ');
    };

    const validateFormula = () => {
        setIsValidating(true);
        const expression = buildExpressionString();

        setTimeout(() => {
            try {
                if (tokens.length === 0) throw new Error("Formula is empty.");
                if (tokens.length === 1 && tokens[0].type === 'tag') throw new Error("Add a comparison (e.g. > 50).");

                const pathRegex = /\b[a-zA-Z_]\w*(?:\/[a-zA-Z_]\w*)+\b/g;
                const rewritten = expression.replace(pathRegex, m => `get("${m}")`);

                const mockContext = {
                    get: (path) => {
                        const val = tagsData[path];
                        if (val === undefined) throw new Error(`Node "${path}" not found.`);
                        const num = parseFloat(val);
                        return isNaN(num) ? val : num;
                    }
                };

                Object.entries(tagsData).forEach(([tag, val]) => {
                    if (!tag.includes('/')) {
                        const num = parseFloat(val);
                        mockContext[tag] = isNaN(num) ? val : num;
                    }
                });

                const ast = expressionEval.parse(rewritten);
                const _evalResult = expressionEval.eval(ast, mockContext);

                for (let i = 0; i < tokens.length - 2; i++) {
                    const t1 = tokens[i];
                    const op = tokens[i + 1];
                    const t2 = tokens[i + 2];
                    if (op.type === 'operator' && ['==', '!=', '>', '<', '>=', '<='].includes(op.value)) {
                        let v1 = t1.type === 'tag' ? tagsData[t1.value] : t1.value;
                        let v2 = t2.type === 'tag' ? tagsData[t2.value] : t2.value;
                        if (typeof v1 === 'string' && v1.startsWith('"')) v1 = v1.slice(1, -1);
                        if (typeof v2 === 'string' && v2.startsWith('"')) v2 = v2.slice(1, -1);
                        const isNum1 = !isNaN(parseFloat(v1)) && isFinite(v1);
                        const isNum2 = !isNaN(parseFloat(v2)) && isFinite(v2);
                        if (isNum1 !== isNum2) throw new Error(`Type Mismatch: ${t1.value} vs ${t2.value}`);
                    }
                }

                setIsValidated(true);
                showToast({ type: 'SUCCESS', title: 'Validated', message: 'Logic protocol verified.' });
            } catch (err) {
                setIsValidated(false);
                showToast({ type: 'ALERT', title: 'Logic Error', message: err.message });
            } finally {
                setIsValidating(false);
            }
        }, 600);
    };

    const handleSave = async () => {
        if (!alertName.trim()) {
            showToast({ type: 'ALERT', title: 'Input Needed', message: 'Enter a monitor name.' });
            return;
        }
        if (!isValidated) {
            showToast({ type: 'ALERT', title: 'Locked', message: 'Validate logic before saving.' });
            return;
        }

        setIsSaving(true);
        try {
            const expression = buildExpressionString();
            const payload = { userId: user.id, name: alertName, condition: expression, notifyEmail, userName: user.name };
            if (id) {
                await updateAlert({ id, updates: { name: alertName, condition_expression: expression, notify_email: notifyEmail, modified_by: user.name } });
            } else {
                await createAlert(payload);
            }
            showToast({ type: 'SUCCESS', title: 'Deployed', message: 'Configuration saved successfully.' });
            setTimeout(() => navigate('/user-alerts'), 1000);
        } catch (err) {
            showToast({ type: 'ALERT', title: 'Error', message: err.message });
        } finally {
            setIsSaving(false);
        }
    };

    const filterNodes = (list) => list.filter(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const displayNodes = {
        default: filterNodes(categorizedTags.default),
        mqtt: Object.entries(categorizedTags.mqtt).reduce((acc, [broker, tags]) => {
            const filtered = filterNodes(tags);
            if (filtered.length > 0) acc[broker] = filtered;
            return acc;
        }, {}),
        modbus: filterNodes(categorizedTags.modbus)
    };

    const operators = [
        { label: '+', val: '+' }, { label: '-', val: '-' }, { label: '×', val: '*' }, { label: '÷', val: '/' },
        { label: '>', val: '>' }, { label: '<', val: '<' }, { label: '>=', val: '>=' }, { label: '<=', val: '<=' },
        { label: '==', val: '==' }, { label: '!=', val: '!=' }, { label: '&&', val: '&&' }, { label: '||', val: '||' },
        { label: '(', val: '(' }, { label: ')', val: ')' }
    ];

    const handleKeyDown = (e) => {
        if (e.key === 'Backspace' && e.target.tagName !== 'INPUT') removeLastToken();
    };

    return (
        <div className="h-full bg-white overflow-hidden flex flex-col p-4 gap-4 outline-none" onKeyDown={handleKeyDown} tabIndex={0}>
            {/* Top Bar: Fixed Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border border-gray-100 rounded-[1.5rem] shadow-sm">
                <div className="flex items-center gap-6">
                    <button onClick={() => navigate('/user-alerts')} className="p-2.5 bg-white border border-gray-100 rounded-xl text-gray-400 hover:text-indigo-600 transition-all shadow-sm active:scale-90">
                        <ChevronLeft size={18} />
                    </button>
                    <div className="flex flex-col">
                        <h1 className="text-xl font-black text-gray-900 tracking-tighter uppercase leading-none">{id ? 'Protocol Evolution' : 'Primary Directive'}</h1>
                        <span className="text-[9px] font-black text-indigo-400 tracking-[0.3em] uppercase mt-1">Industrial Intelligence Unit</span>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="flex items-center bg-white border border-gray-100 rounded-xl p-1 shadow-sm">
                        <button onClick={validateFormula} disabled={isValidating} className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all text-[9px] font-black uppercase tracking-widest active:scale-95 disabled:opacity-50 ${isValidated ? 'bg-emerald-600 text-white' : 'bg-transparent text-gray-400 hover:text-indigo-600'}`}>
                            {isValidating ? <Activity size={12} className="animate-spin" /> : <Play size={12} />} <span>{isValidated ? 'Logic Verified' : 'Verify Logic'}</span>
                        </button>
                        <div className="w-[1px] h-4 bg-gray-100 mx-1" />
                        <button onClick={handleSave} disabled={isSaving || !isValidated} className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all text-[9px] font-black uppercase tracking-widest disabled:opacity-20 active:scale-95 ${isValidated ? 'text-indigo-600 hover:bg-indigo-50' : 'text-gray-200 cursor-not-allowed'}`}>
                            <Save size={12} /> <span>Deploy</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content: Split into 3 columns to avoid scrolling */}
            <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
                {/* COLUMN 1: Telemetry Library + Identity */}
                <div className="w-60 flex flex-col gap-3 min-h-0">
                    <div className="bg-gray-50 border border-gray-100 rounded-[1.5rem] p-4 flex flex-col gap-3 shadow-sm">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[8px] font-black text-gray-400 uppercase tracking-widest ml-1">Identity</label>
                            <input type="text" value={alertName} onChange={(e) => setAlertName(e.target.value)} placeholder="MONITOR_ID" className="w-full bg-white border border-gray-100 rounded-lg px-3 py-1.5 text-[10px] font-bold text-gray-900 focus:border-indigo-500 focus:ring-0 shadow-sm" />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-[8px] font-black text-gray-400 uppercase tracking-widest ml-1">Relay</label>
                            <div className="bg-white border border-gray-100 rounded-lg p-2.5 flex flex-col gap-2 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <BellRing size={12} className={notifyEmail ? 'text-indigo-600' : 'text-gray-300'} />
                                        <span className={`text-[9px] font-black uppercase tracking-tighter ${notifyEmail ? 'text-gray-900' : 'text-gray-400'}`}>Email Relay</span>
                                    </div>
                                    <button
                                        onClick={() => setNotifyEmail(!notifyEmail)}
                                        className={`w-7 h-4 rounded-full relative transition-all duration-300 shadow-inner ${notifyEmail ? 'bg-indigo-600' : 'bg-gray-200'}`}
                                    >
                                        <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all duration-300 shadow-sm ${notifyEmail ? 'left-3.5' : 'left-0.5'}`} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 flex flex-col bg-gray-50 border border-gray-100 rounded-[1.5rem] overflow-hidden shadow-sm">
                        <div className="p-3 bg-white border-b border-gray-50 flex items-center gap-2">
                            <Activity size={12} className="text-indigo-600" />
                            <h2 className="text-[9px] font-black text-gray-900 uppercase tracking-widest">Library</h2>
                        </div>
                        <div className="p-2">
                            <div className="relative group">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-300" size={10} />
                                <input type="text" placeholder="Filter..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-white border border-gray-100 rounded-lg py-1 pl-7 pr-2 text-[9px] font-bold text-gray-700 placeholder:text-gray-200 focus:ring-0 shadow-sm" />
                            </div>
                        </div>
                        <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-3 scrollbar-none">
                            {/* Default Section */}
                            {displayNodes.default.length > 0 && (
                                <div className="space-y-1">
                                    <div className="px-2 py-1 text-[7px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-50/50 rounded-md">Default Protocol</div>
                                    {displayNodes.default.map(tag => (
                                        <button key={tag} onClick={() => handleAddToken(tag, 'tag')} className="w-full flex items-center gap-2 p-1.5 bg-white hover:border-indigo-600 border border-gray-100 rounded-lg transition-all active:scale-95 shadow-sm group">
                                            <div className="flex-1 text-left min-w-0">
                                                <div className="text-[9px] font-black text-gray-700 truncate leading-tight group-hover:text-indigo-600">{tag}</div>
                                                <div className="text-[7px] font-black text-gray-300 uppercase tracking-widest">{isNaN(parseFloat(tagsData[tag])) ? 'STR' : 'NUM'}</div>
                                            </div>
                                            <MousePointer2 size={8} className="text-gray-200 group-hover:text-indigo-400 flex-shrink-0" />
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* MQTT Sections (Grouped by Broker) */}
                            {Object.entries(displayNodes.mqtt).map(([broker, tags]) => (
                                <div key={broker} className="space-y-1">
                                    <div className="px-2 py-1 text-[7px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50/50 rounded-md truncate" title={broker}>
                                        MQTT: {broker}
                                    </div>
                                    {tags.map(tag => (
                                        <button key={tag} onClick={() => handleAddToken(tag, 'tag')} className="w-full flex items-center gap-2 p-1.5 bg-white hover:border-emerald-600 border border-gray-100 rounded-lg transition-all active:scale-95 shadow-sm group">
                                            <div className="flex-1 text-left min-w-0">
                                                <div className="text-[9px] font-black text-gray-700 truncate leading-tight group-hover:text-emerald-600">{tag}</div>
                                                <div className="text-[7px] font-black text-emerald-300 uppercase tracking-widest">{isNaN(parseFloat(tagsData[tag])) ? 'STR' : 'NUM'}</div>
                                            </div>
                                            <MousePointer2 size={8} className="text-emerald-100 group-hover:text-emerald-400 flex-shrink-0" />
                                        </button>
                                    ))}
                                </div>
                            ))}

                            {/* Modbus Section */}
                            {displayNodes.modbus.length > 0 && (
                                <div className="space-y-1">
                                    <div className="px-2 py-1 text-[7px] font-black text-amber-600 uppercase tracking-widest bg-amber-50/50 rounded-md">Modbus Protocol</div>
                                    {displayNodes.modbus.map(tag => (
                                        <button key={tag} onClick={() => handleAddToken(tag, 'tag')} className="w-full flex items-center gap-2 p-1.5 bg-white hover:border-amber-600 border border-gray-100 rounded-lg transition-all active:scale-95 shadow-sm group">
                                            <div className="flex-1 text-left min-w-0">
                                                <div className="text-[9px] font-black text-gray-700 truncate leading-tight group-hover:text-amber-600">{tag}</div>
                                                <div className="text-[7px] font-black text-amber-300 uppercase tracking-widest">{isNaN(parseFloat(tagsData[tag])) ? 'STR' : 'NUM'}</div>
                                            </div>
                                            <MousePointer2 size={8} className="text-amber-100 group-hover:text-amber-400 flex-shrink-0" />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* COLUMN 2: Logic Constructor Area */}
                <div className="flex-1 flex flex-col gap-3 min-h-0">
                    <div className="flex-1 bg-gray-100/30 border border-gray-100 rounded-[2rem] p-4 flex flex-col gap-4 shadow-inner relative overflow-hidden">
                        <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-[0.3em] text-gray-300 px-1 mt-1">
                            <div className="flex items-center gap-2">
                                <Terminal size={12} />
                                <span>Logic Stream</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <button onClick={removeLastToken} className="hover:text-indigo-600 transition-colors flex items-center gap-1">
                                    <Delete size={10} /> <span>POP</span>
                                </button>
                                <button onClick={clearTokens} className="hover:text-rose-500 transition-colors flex items-center gap-1">
                                    <X size={10} /> <span>PURGE</span>
                                </button>
                            </div>
                        </div>

                        <div
                            className="flex-1 w-full bg-white border border-gray-100 rounded-[2.5rem] p-8 flex flex-wrap content-start gap-2.5 overflow-y-auto focus-within:ring-4 focus-within:ring-indigo-50 shadow-sm scrollbar-thin scrollbar-thumb-gray-100"
                            onClick={() => builderRef.current?.focus()}
                        >
                            {tokens.map((token, idx) => (
                                token.type === 'tag' ? (
                                    <div key={idx} className="bg-indigo-600 text-white px-3.5 py-2 rounded-xl flex items-center gap-3 shadow-lg shadow-indigo-100 animate-in zoom-in-50 duration-200 transition-transform hover:scale-105 group/tag">
                                        <Activity size={10} />
                                        <span className="text-[10px] font-black uppercase tracking-tight">{token.value}</span>
                                        <button onClick={(e) => { e.stopPropagation(); setTokens(prev => prev.filter((_, i) => i !== idx)); setIsValidated(false); }} className="hover:bg-white/20 rounded-full p-0.5"><X size={10} /></button>
                                    </div>
                                ) : (
                                    <div key={idx} className={`px-3 py-2 rounded-xl flex items-center gap-2 group/t ${token.type === 'operator' ? 'text-indigo-600 font-extrabold text-lg' : 'bg-gray-50 border border-gray-200 text-gray-900 font-mono text-[11px] px-4'}`}>
                                        {token.value}
                                        <button onClick={(e) => { e.stopPropagation(); setTokens(prev => prev.filter((_, i) => i !== idx)); setIsValidated(false); }} className="opacity-0 group-hover/t:opacity-100 text-gray-300 hover:text-rose-500 transition-all ml-1"><X size={10} /></button>
                                    </div>
                                )
                            ))}
                            {tokens.length === 0 && (
                                <div className="flex flex-col gap-1 py-4 px-2">
                                    <span className="text-gray-200 font-black text-2xl uppercase tracking-tighter">Null Architecture.</span>
                                    <span className="text-gray-300 font-black text-[9px] uppercase tracking-[0.2em]">Add nodes from the library or use custom injectors.</span>
                                </div>
                            )}
                            <input ref={builderRef} className="w-1 h-10 opacity-0 pointer-events-none" />
                        </div>

                        {/* Constant Injector Card: Anchored Bottom */}
                        <div className="bg-white border border-gray-100 rounded-[1.5rem] p-4 flex flex-col gap-3 shadow-sm">
                            <div className="flex items-center gap-2 px-1">
                                <Code2 size={12} className="text-indigo-400" />
                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Custom Value Injection</span>
                            </div>
                            <form onSubmit={handleAddCustom} className="flex gap-2">
                                <div className="flex-1 flex items-center bg-gray-50 border border-gray-100 rounded-xl overflow-hidden shadow-inner px-4">
                                    <Type size={14} className="text-gray-300" />
                                    <input type="text" value={customValue} onChange={(e) => setCustomValue(e.target.value)} placeholder="Enter constant..." className="flex-1 border-none bg-transparent focus:ring-0 text-[11px] font-bold text-gray-700 py-3 px-3" />
                                </div>
                                <button type="submit" className="bg-gray-300 hover:bg-indigo-700 text-slate-900 px-8 rounded-xl text-[10px] font-black uppercase transition-all shadow-lg shadow-indigo-100">Inject</button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* COLUMN 3: Operator Console (Right Sidebar) */}
                <div className="w-48 flex flex-col bg-gray-50 border border-gray-100 rounded-[1.5rem] overflow-hidden shadow-sm min-h-0">
                    <div className="p-3 border-b border-gray-100 bg-white flex items-center gap-2">
                        <div className="w-6 h-6 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
                            <Terminal size={12} />
                        </div>
                        <h2 className="text-[8px] font-black text-gray-900 uppercase tracking-widest">Palette</h2>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-4 scrollbar-thin scrollbar-thumb-gray-200">
                        <section className="space-y-1.5">
                            <div className="flex items-center gap-2 px-1">
                                <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Operators</span>
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                                {operators.map(op => (
                                    <button key={op.val} onClick={() => handleAddToken(op.val, 'operator')} className="h-8 bg-white hover:bg-indigo-600 hover:text-white rounded-md text-[10px] font-black text-gray-700 transition-all border border-gray-100 shadow-sm active:scale-90">
                                        {op.label}
                                    </button>
                                ))}
                            </div>
                        </section>

                        <section className="space-y-1.5">
                            <div className="flex items-center gap-2 px-1">
                                <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">Numerics</span>
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0, '.'].map(num => (
                                    <button key={num} onClick={() => handleAddToken(num.toString(), 'value')} className={`h-8 bg-white hover:bg-gray-100 rounded-md text-[10px] font-black text-gray-900 transition-all border border-gray-100 shadow-sm active:scale-90 ${num === '.' ? 'bg-gray-50' : ''}`}>
                                        {num}
                                    </button>
                                ))}
                            </div>
                        </section>
                    </div>

                    <div className="p-2 bg-white border-t border-gray-100 hidden md:block">
                        <div className="flex items-center justify-center gap-2 text-[6px] font-black text-gray-200 uppercase tracking-[0.3em]">
                            <Play size={8} />
                            <span>System OK</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Notification Layer */}
            <div className="fixed top-8 left-1/2 z-[500] flex flex-col items-center gap-3 -translate-x-1/2 pointer-events-none w-full max-w-sm">
                {toasts.map((toast) => (
                    <div key={toast.id} className="pointer-events-auto w-full">
                        <Toast toast={toast} onClose={() => removeToast(toast.id)} />
                    </div>
                ))}
            </div>
        </div>
    );
}
