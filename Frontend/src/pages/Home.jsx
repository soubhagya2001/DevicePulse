import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchHistoricalData
} from '../api';
import Loader from '../components/Loader';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
  ComposedChart
} from 'recharts';
import {
  TrendingUp,
  Activity,
  Zap,
  Settings,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  ZapOff,
  RefreshCcw,
  LayoutDashboard,
  Factory
} from 'lucide-react';
import { format, startOfDay } from 'date-fns';

const Home = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('production');
  const [dateRange, setDateRange] = useState({
    start: format(startOfDay(new Date()), "yyyy-MM-dd'T'HH:mm"),
    end: format(new Date(), "yyyy-MM-dd'T'HH:mm")
  });
  const [historicalData, setHistoricalData] = useState([]);

  // Stop camera on mount (ensures cleanup after login/signup)
  useEffect(() => {
    const stopAllCameras = async () => {
      try {
        const mediaStreams = await navigator.mediaDevices.getUserMedia({ video: true }).catch(() => null);
        if (mediaStreams) {
          mediaStreams.getTracks().forEach(track => track.stop());
        }
        if (window.localStream) {
          window.localStream.getTracks().forEach(track => track.stop());
          window.localStream = null;
        }
      } catch {
        console.log("Camera cleanup handled");
      }
    };
    stopAllCameras();
  }, []);

  // Configuration for tags based on the provided image and structure
  const lines = useMemo(() => ['line1', 'line2'], []);
  const sensors = useMemo(() => [
    'production_rate', 'product_count', 'operational_efficiency',
    'power_consumption', 'energy_efficiency', 'load_percentage',
    'temperature', 'humidity', 'pressure'
  ], []);

  const selectedPlant = 'plant1';

  const allRequiredTags = useMemo(() => {
    const tags = [];
    lines.forEach(line => {
      sensors.forEach(sensor => {
        tags.push(`${selectedPlant}/${line}/${sensor}`);
      });
    });
    return tags;
  }, [selectedPlant, lines, sensors]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchHistoricalData({
        tagNames: allRequiredTags.join(','),
        startDate: dateRange.start,
        endDate: dateRange.end,
        limit: 5000
      });
      console.log(`[Dashboard] Fetched ${result.rows?.length || 0} telemetry rows`);
      setHistoricalData(result.rows || []);
    } catch (err) {
      console.error("Dashboard data fetch failed:", err);
    } finally {
      setLoading(false);
    }
  }, [allRequiredTags, dateRange]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange(prev => ({ ...prev, [name]: value }));
  };

  const processedData = useMemo(() => {
    if (!historicalData.length) return { chartData: [], kpis: {} };

    const intervalMs = 15 * 60 * 1000;
    const buckets = {};

    historicalData.forEach(row => {
      const timestamp = new Date(row.time).getTime();
      const bucketKey = Math.floor(timestamp / intervalMs) * intervalMs;

      if (!buckets[bucketKey]) buckets[bucketKey] = { time: format(bucketKey, 'HH:mm'), timestamp: bucketKey };

      const value = typeof row.tag_value === 'object' ? row.tag_value.val : row.tag_value;
      const parts = row.tag_name.split('/');
      const line = parts[1];
      const sensor = parts[parts.length - 1];
      const key = `${line}_${sensor}`;

      if (!buckets[bucketKey][key]) {
        buckets[bucketKey][key] = [];
      }
      buckets[bucketKey][key].push(parseFloat(value));
    });

    const chartData = Object.values(buckets).sort((a, b) => a.timestamp - b.timestamp).map(b => {
      const point = { ...b };
      Object.keys(b).forEach(key => {
        if (Array.isArray(b[key])) {
          point[key] = b[key].reduce((sum, v) => sum + v, 0) / b[key].length;
        }
      });
      return point;
    });

    const kpis = {
      total_production: 0,
      avg_rate: 0,
      efficiency: 0,
      best_line: 'N/A',
      avg_power: 0,
      peak_power: 0,
      peak_time: 'N/A'
    };

    const lineStats = { line1: { prod: 0, rate: [], eff: [] }, line2: { prod: 0, rate: [], eff: [] } };
    let powerValues = [];

    historicalData.forEach(row => {
      const val = typeof row.tag_value === 'object' ? row.tag_value.val : row.tag_value;
      const floatVal = parseFloat(val);
      const parts = row.tag_name.split('/');
      const line = parts[1];
      const sensor = parts[parts.length - 1];

      if (lineStats[line]) {
        if (sensor === 'product_count') lineStats[line].prod = Math.max(lineStats[line].prod, floatVal);
        if (sensor === 'production_rate') lineStats[line].rate.push(floatVal);
        if (sensor === 'operational_efficiency') lineStats[line].eff.push(floatVal);
        if (sensor === 'power_consumption') powerValues.push({ val: floatVal, time: row.time });
      }
    });

    kpis.total_production = lineStats.line1.prod + lineStats.line2.prod;

    const allRates = [...lineStats.line1.rate, ...lineStats.line2.rate];
    kpis.avg_rate = allRates.length ? (allRates.reduce((a, b) => a + b, 0) / allRates.length).toFixed(1) : 0;

    const allEff = [...lineStats.line1.eff, ...lineStats.line2.eff];
    kpis.efficiency = allEff.length ? (allEff.reduce((a, b) => a + b, 0) / allEff.length).toFixed(1) : 0;

    kpis.best_line = lineStats.line1.prod >= lineStats.line2.prod ? 'Line 1' : 'Line 2';
    kpis.avg_power = powerValues.length ? (powerValues.reduce((a, b) => a + b.val, 0) / powerValues.length).toFixed(2) : 0;

    if (powerValues.length) {
      const peak = powerValues.reduce((p, c) => c.val > p.val ? c : p, powerValues[0]);
      kpis.peak_power = peak.val.toFixed(2);
      kpis.peak_time = format(new Date(peak.time), 'HH:mm');
    }

    return { chartData, kpis };
  }, [historicalData]);

  const KPICard = ({ title, value, unit, icon: Icon, color, trend }) => (
    <div className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-md transition-all group">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-2xl ${color} bg-opacity-10`}>
          <Icon size={20} className={color.replace('bg-', 'text-')} />
        </div>
        {trend && (
          <div className={`flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-full ${trend > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            {trend > 0 ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{title}</p>
      <h3 className="text-2xl font-black text-gray-900 mt-1">
        {value} <span className="text-sm font-bold text-gray-400">{unit}</span>
      </h3>
    </div>
  );

  const ChartWrapper = ({ title, subtitle, children }) => (
    <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl shadow-gray-200/5 flex flex-col h-[400px]">
      <div className="mb-6">
        <h3 className="text-lg font-black text-slate-900 leading-none">{title}</h3>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">{subtitle}</p>
      </div>
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );

  if (loading && !historicalData.length) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader message="Synchronizing Industrial Metrics..." />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-6 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-xl shadow-gray-200/5">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-100">
            <LayoutDashboard size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 leading-tight">Operation Analytics</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Real-time industrial surveillance dashboard</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
            {['production', 'energy', 'comparison'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="h-8 w-px bg-slate-100 mx-2 hidden lg:block" />

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
              <Calendar size={14} className="text-slate-400" />
              <input type="datetime-local" name="start" value={dateRange.start} onChange={handleDateChange} className="bg-transparent border-none text-[10px] font-black text-slate-700 outline-none focus:ring-0" />
              <span className="text-slate-300 font-bold">-</span>
              <input type="datetime-local" name="end" value={dateRange.end} onChange={handleDateChange} className="bg-transparent border-none text-[10px] font-black text-slate-700 outline-none focus:ring-0" />
            </div>
            <button onClick={fetchData} className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-100 hover:scale-105 active:scale-95 transition-all">
              <RefreshCcw size={18} />
            </button>
          </div>
        </div>
      </div>

      {!historicalData.length ? (
        <div className="bg-white rounded-[2.5rem] p-24 text-center border border-gray-100 border-dashed">
          <div className="max-w-xs mx-auto space-y-4 opacity-50">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-300">
              <ZapOff size={40} />
            </div>
            <div>
              <h3 className="text-lg font-black uppercase tracking-tighter">No Active Telemetry</h3>
              <p className="text-xs font-bold text-slate-400">We couldn't find any historical records for the selected time range.</p>
            </div>
            <button onClick={fetchData} className="text-indigo-600 text-[10px] font-black uppercase tracking-widest hover:underline">Retry Connection</button>
          </div>
        </div>
      ) : (
        <>
          {activeTab === 'production' && (
            <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <KPICard title="Total Production" value={processedData.kpis.total_production} unit="Units" icon={Factory} color="bg-indigo-500" trend={12} />
                <KPICard title="Avg Production Rate" value={processedData.kpis.avg_rate} unit="Units/Hr" icon={TrendingUp} color="bg-emerald-500" trend={5} />
                <KPICard title="Operating Efficiency" value={processedData.kpis.efficiency} unit="%" icon={Activity} color="bg-amber-500" trend={-2} />
                <KPICard title="Top Performing" value={processedData.kpis.best_line} unit="" icon={Settings} color="bg-purple-500" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <ChartWrapper title="Production Rate Trend" subtitle="Output rate frequency (Units/Hr)">
                  <AreaChart data={processedData.chartData}>
                    <defs>
                      <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }} />
                    <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} labelStyle={{ fontWeight: 'black', color: '#1e293b' }} />
                    <Area type="monotone" dataKey="line1_production_rate" name="Line 1" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorRate)" />
                    <Area type="monotone" dataKey="line2_production_rate" name="Line 2" stroke="#ec4899" strokeWidth={3} fillOpacity={1} fill="url(#colorRate)" opacity={0.5} />
                  </AreaChart>
                </ChartWrapper>

                <ChartWrapper title="Accumulated Product Count" subtitle="Total units produced over selected period">
                  <BarChart data={processedData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }} />
                    <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} labelStyle={{ fontWeight: 'black', color: '#1e293b' }} />
                    <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '20px' }} />
                    <Bar dataKey="line1_product_count" name="Line 1" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="line2_product_count" name="Line 2" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartWrapper>
              </div>
            </div>
          )}

          {activeTab === 'energy' && (
            <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <KPICard title="Average Power" value={processedData.kpis.avg_power} unit="kW" icon={Zap} color="bg-emerald-500" />
                <KPICard title="Peak Consumption" value={processedData.kpis.peak_power} unit="kW" icon={ZapOff} color="bg-rose-500" />
                <KPICard title="Peak Load Time" value={processedData.kpis.peak_time} unit="" icon={Clock} color="bg-indigo-500" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <ChartWrapper title="Power Consumption Trend" subtitle="Total energy draw across all active lines (kW)">
                  <AreaChart data={processedData.chartData}>
                    <defs>
                      <linearGradient id="colorPower" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontStyle: 'italic', fill: '#94a3b8' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <Tooltip />
                    <Area type="stepAfter" dataKey="line1_power_consumption" name="Line 1" stroke="#10b981" fill="url(#colorPower)" strokeWidth={2} />
                    <Area type="stepAfter" dataKey="line2_power_consumption" name="Line 2" stroke="#059669" fill="url(#colorPower)" strokeDasharray="5 5" fillOpacity={0} />
                  </AreaChart>
                </ChartWrapper>

                <ChartWrapper title="Efficiency Correlation" subtitle="Load Percentage vs Energy Efficiency %">
                  <LineChart data={processedData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="line1_load_percentage" name="Load %" stroke="#4f46e5" dot={false} strokeWidth={3} />
                    <Line type="monotone" dataKey="line1_energy_efficiency" name="Efficiency %" stroke="#10b981" dot={false} strokeWidth={3} />
                  </LineChart>
                </ChartWrapper>
              </div>
            </div>
          )}

          {activeTab === 'comparison' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in zoom-in-95 duration-500">
              <ChartWrapper title="Production Rate Comparison" subtitle="Direct synchronized output comparison">
                <LineChart data={processedData.chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="line1_production_rate" name="Line 1 Rate" stroke="#4f46e5" strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="line2_production_rate" name="Line 2 Rate" stroke="#ec4899" strokeWidth={3} dot={false} />
                </LineChart>
              </ChartWrapper>

              <ChartWrapper title="Efficiency Profile Comparison" subtitle="Operational stability comparison">
                <AreaChart data={processedData.chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="time" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="line1_operational_efficiency" name="L1 Efficiency" fill="#f59e0b" stroke="#d97706" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="line2_operational_efficiency" name="L2 Efficiency" fill="#10b981" stroke="#059669" fillOpacity={0.2} />
                </AreaChart>
              </ChartWrapper>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const Clock = ({ size, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
  </svg>
);

export default Home;
