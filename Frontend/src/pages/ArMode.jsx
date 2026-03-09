import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    Camera,
    MapPin,
    Save,
    X,
    Navigation,
    AlertCircle,
    CheckCircle,
    RefreshCw,
    Info,
    Tag as TagIcon,
    Crosshair,
    Database,
    Settings2
} from 'lucide-react';
import { fetchTags, createArMapping, getArMappings } from '../api';
import wsClient from '../utils/wsClient';
import { useMemo } from 'react';

// Default constants
const DEFAULT_PROXIMITY_DETAIL = 0.5;
const DEFAULT_PROXIMITY_FAR = 15;

export default function ArMode() {
    const { user } = useAuth();
    const videoRef = useRef(null);

    // States
    const [location, setLocation] = useState(null);
    const [locationError, setLocationError] = useState(null);
    const [existingMappings, setExistingMappings] = useState([]);
    const [showMappingForm, setShowMappingForm] = useState(false);
    const [availableTags, setAvailableTags] = useState([]);
    const [liveTagValues, setLiveTagValues] = useState({});
    const [heading, setHeading] = useState(0);
    const [proximityDetail, setProximityDetail] = useState(DEFAULT_PROXIMITY_DETAIL);
    const [proximityFar, setProximityFar] = useState(DEFAULT_PROXIMITY_FAR);
    const [showControls, setShowControls] = useState(false);

    // Form States
    const [formData, setFormData] = useState({
        deviceName: '',
        locationName: '',
        description: '',
        selectedTags: []
    });

    // Tracking State (from URL params)
    const [trackingTargetId, setTrackingTargetId] = useState(null);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const tid = params.get('trackId');
        if (tid) setTrackingTargetId(tid);
    }, []);

    // Load existing mappings and available tags
    useEffect(() => {
        const initData = async () => {
            try {
                if (user?.id) {
                    const mappings = await getArMappings(user.id);
                    setExistingMappings(mappings);

                    // Subscribe to all tags in existing mappings
                    const tagsToSub = new Set();
                    mappings.forEach(m => m.tags.forEach(t => tagsToSub.add(t)));
                    tagsToSub.forEach(tag => {
                        wsClient.subscribe(tag, (val) => {
                            setLiveTagValues(prev => ({ ...prev, [tag]: val }));
                        });
                    });
                }

                const tags = await fetchTags();
                const tagsArray = Array.isArray(tags) ? tags : Object.keys(tags || {});
                setAvailableTags(tagsArray);
            } catch (err) {
                console.error("Failed to load AR data:", err);
            }
        };

        initData();
    }, [user]);

    // Start Camera
    useEffect(() => {
        let activeStream = null;

        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment' },
                    audio: false
                });

                activeStream = stream;
                window.localStream = stream; // Store globally for cross-page cleanup fallback

                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err) {
                console.error("Camera access denied:", err);
            }
        };

        startCamera();

        return () => {
            if (activeStream) {
                activeStream.getTracks().forEach(track => track.stop());
            }
            if (window.localStream === activeStream) {
                window.localStream = null;
            }
        };
    }, []);

    // Track Location and Orientation
    useEffect(() => {
        if (!navigator.geolocation) {
            setLocationError("Geolocation is not supported by your browser");
            return;
        }

        const watchId = navigator.geolocation.watchPosition(
            (pos) => {
                setLocation(pos.coords);
                setLocationError(null);

                // Auto-fetch location name if first time
                setFormData(prev => {
                    if (!prev.locationName) {
                        reverseGeocode(pos.coords.latitude, pos.coords.longitude);
                    }
                    return prev;
                });
            },
            (err) => {
                setLocationError(err.message === "User denied Geolocation"
                    ? "Location access is disabled. Please enable location services."
                    : err.message);
            },
            { enableHighAccuracy: true }
        );

        const handleOrientation = (e) => {
            // alpha is heading in degrees [0, 360]
            // On iOS we might need webkitCompassHeading
            const h = e.webkitCompassHeading || e.alpha;
            if (h !== null && h !== undefined) {
                setHeading(h);
            }
        };

        window.addEventListener('deviceorientationabsolute', handleOrientation, true);
        window.addEventListener('deviceorientation', handleOrientation, true);

        return () => {
            navigator.geolocation.clearWatch(watchId);
            window.removeEventListener('deviceorientationabsolute', handleOrientation);
            window.removeEventListener('deviceorientation', handleOrientation);
        };
    }, []);

    const reverseGeocode = async (lat, lng) => {
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const data = await res.json();
            const name = data.display_name.split(',')[0] || data.name || "My Site";
            setFormData(prev => ({ ...prev, locationName: name }));
        } catch (err) {
            console.error("Reverse geocoding failed:", err);
        }
    };

    const calculateDistance = (lat1, lon1, lat2, lon2) => {
        const R = 6371e3; // meters
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c; // in meters
    };

    const calculateBearing = (lat1, lon1, lat2, lon2) => {
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const y = Math.sin(Δλ) * Math.cos(φ2);
        const x = Math.cos(φ1) * Math.sin(φ2) -
            Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
        const θ = Math.atan2(y, x);
        return (θ * 180 / Math.PI + 360) % 360; // in degrees [0, 360]
    };

    const handlePlaceTag = () => {
        if (!location) {
            alert("Wait for location to be detected...");
            return;
        }
        setShowMappingForm(true);
    };

    const handleSaveMapping = async (e) => {
        e.preventDefault();
        if (!formData.deviceName || formData.selectedTags.length === 0) {
            alert("Please fill in device name and select at least one tag.");
            return;
        }

        const payload = {
            userId: user.id,
            device_name: formData.deviceName,
            location_name: formData.locationName,
            latitude: location.latitude,
            longitude: location.longitude,
            altitude: location.altitude,
            accuracy: location.accuracy,
            tags: formData.selectedTags,
            description: formData.description,
            inserted_by: user.name
        };

        try {
            const saved = await createArMapping(payload);
            setExistingMappings(prev => [saved, ...prev]);

            // Subscribe to new tags
            saved.tags.forEach(tag => {
                wsClient.subscribe(tag, (val) => {
                    setLiveTagValues(prev => ({ ...prev, [tag]: val }));
                });
            });

            setShowMappingForm(false);
            setFormData({
                deviceName: '',
                locationName: formData.locationName, // keep it for next one maybe
                description: '',
                selectedTags: []
            });
        } catch (err) {
            alert("Failed to save AR mapping: " + err.message);
        }
    };

    // Logic to separate sidebar content and floating content
    const nearbyMappings = useMemo(() => {
        return location ? existingMappings.map(m => {
            const dist = calculateDistance(location.latitude, location.longitude, m.latitude, m.longitude);
            const bearing = calculateBearing(location.latitude, location.longitude, m.latitude, m.longitude);
            // Relative angle: target bearing vs user heading
            let relativeAngle = (bearing - heading + 540) % 360 - 180; // [-180, 180]

            return { ...m, dist, bearing, relativeAngle };
        }).filter(m => m.dist < proximityFar) : [];
    }, [location, existingMappings, heading, proximityFar]);

    const sidebarMapping = useMemo(() =>
        nearbyMappings.find(m => m.dist < proximityDetail)
        , [nearbyMappings, proximityDetail]);

    const floatingMappings = useMemo(() =>
        nearbyMappings.filter(m => m.dist >= proximityDetail)
        , [nearbyMappings, proximityDetail]);

    return (
        <div className="relative h-full w-full bg-black overflow-hidden rounded-3xl shadow-2xl flex">
            {/* 📸 Viewfinder / Camera Feed */}
            <div className="relative flex-1">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 w-full h-full object-cover opacity-80"
                />

                {/* 🧭 Info Bar */}
                <div className="absolute top-6 left-6 right-6 flex flex-col gap-4 pointer-events-none z-20">
                    <div className="flex items-start justify-between">
                        <div className="flex flex-col gap-2">
                            {locationError && (
                                <div className="bg-rose-500/90 text-white px-4 py-2 rounded-xl flex items-center gap-2 shadow-lg backdrop-blur-md animate-bounce">
                                    <AlertCircle size={18} />
                                    <span className="text-sm font-bold">{locationError}</span>
                                </div>
                            )}
                            <div className="bg-black/40 backdrop-blur-xl border border-white/20 p-4 rounded-2xl flex flex-col gap-2 shadow-2xl w-fit pointer-events-auto">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-inner">
                                        <Navigation className="text-white" size={20} />
                                    </div>
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className="text-white/60 text-[10px] uppercase font-black tracking-widest leading-none">GPS Location</span>
                                            <div className={`w-2 h-2 rounded-full ${location ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
                                        </div>
                                        {location ? (
                                            <span className="text-white font-mono text-xs font-bold mt-1">
                                                {location.latitude.toFixed(6)}°, {location.longitude.toFixed(6)}° ±{location.accuracy.toFixed(1)}m
                                            </span>
                                        ) : (
                                            <span className="text-white/40 text-xs italic">Searching...</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                            <div className="bg-black/40 backdrop-blur-xl border border-white/20 px-6 py-3 rounded-full flex items-center gap-4 shadow-2xl pointer-events-auto">
                                <div className="flex flex-col items-center">
                                    <span className="text-white/40 text-[10px] font-black uppercase tracking-widest">Nearby</span>
                                    <span className="text-white font-mono text-xs font-bold">{nearbyMappings.length}</span>
                                </div>
                                <div className="w-[1px] h-4 bg-white/20" />
                                <button
                                    onClick={() => setShowControls(!showControls)}
                                    className="p-1 hover:text-indigo-400 transition-colors text-white/60"
                                >
                                    <Settings2 size={16} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Proximity Controls Slider */}
                    {showControls && (
                        <div className="bg-black/60 backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-2xl pointer-events-auto w-full max-w-sm animate-in slide-in-from-top duration-300">
                            <div className="space-y-6">
                                <div>
                                    <div className="flex justify-between items-center mb-3">
                                        <label className="text-white/60 text-[10px] uppercase font-black tracking-widest">Detail Threshold (Sidebar)</label>
                                        <span className="text-indigo-400 font-mono text-xs font-bold">{proximityDetail.toFixed(1)}m</span>
                                    </div>
                                    <input
                                        type="range" min="0.1" max="5" step="0.1"
                                        value={proximityDetail}
                                        onChange={(e) => setProximityDetail(parseFloat(e.target.value))}
                                        className="w-full accent-indigo-500"
                                    />
                                </div>
                                <div>
                                    <div className="flex justify-between items-center mb-3">
                                        <label className="text-white/60 text-[10px] uppercase font-black tracking-widest">Far Threshold (Floating)</label>
                                        <span className="text-indigo-400 font-mono text-xs font-bold">{proximityFar.toFixed(0)}m</span>
                                    </div>
                                    <input
                                        type="range" min="5" max="50" step="1"
                                        value={proximityFar}
                                        onChange={(e) => setProximityFar(parseFloat(e.target.value))}
                                        className="w-full accent-indigo-500"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* 🚀 AR Floating Panels (At a distance) */}
                {floatingMappings.map((mapping, idx) => {
                    // Logic to position panels horizontally based on relative angle
                    // FOV is roughly 60 degrees. 
                    // If angle is within [-30, 30], it's in front.
                    const inFOV = Math.abs(mapping.relativeAngle) < 30;

                    // Scale increases dramatically as we approach
                    const scale = 0.5 + (1 - mapping.dist / proximityFar) * 1.5;
                    const opacity = inFOV ? 1 : 0.3;

                    // Horizontal offset: -50% (left) to 50% (right)
                    const xOffset = (mapping.relativeAngle / 30) * 50;
                    // Vertical jitter to avoid overlap
                    const yOffset = (idx % 3 - 1) * 20;

                    return (
                        <div
                            key={mapping.id}
                            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none transition-all duration-300 ease-out
                                ${inFOV ? 'scale-100' : 'grayscale blur-[1px]'}`}
                            style={{
                                transform: `translate(calc(-50% + ${xOffset}vw), calc(-50% + ${yOffset}px)) scale(${scale})`,
                                opacity: opacity,
                            }}
                        >
                            <div className={`bg-black/60 backdrop-blur-xl p-4 rounded-3xl border ${inFOV ? 'border-indigo-400/50 shadow-[0_0_30px_rgba(99,102,241,0.3)]' : 'border-white/10'} min-w-[200px]`}>
                                <div className="flex items-center gap-3 mb-2">
                                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white ${inFOV ? 'bg-indigo-500' : 'bg-gray-600'}`}>
                                        <TagIcon size={16} />
                                    </div>
                                    <div className="flex flex-col overflow-hidden">
                                        <h3 className="font-bold text-white text-sm truncate">{mapping.device_name}</h3>
                                        <span className="text-indigo-300 text-[8px] font-black uppercase tracking-widest">{mapping.dist.toFixed(1)}m away</span>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    {mapping.tags.slice(0, 2).map(tag => (
                                        <div key={tag} className="flex items-center justify-between text-[10px]">
                                            <span className="text-white/60 truncate mr-2">{tag}</span>
                                            <span className="font-black text-indigo-300">
                                                {liveTagValues[tag] !== undefined ? liveTagValues[tag] : '---'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    );
                })}

                {/* 🧭 Navigation Guide (Arrow) */}
                {!sidebarMapping && (nearbyMappings.length > 0 || trackingTargetId) && (
                    <div className="absolute bottom-40 left-0 right-0 flex flex-col items-center pointer-events-none z-30">
                        {(() => {
                            // Determine which mapping to follow
                            let target = null;
                            if (trackingTargetId) {
                                // Try to find the specific target even if it's slightly beyond proximityFar
                                // But for now, we'll check if it's in nearbyMappings first
                                target = nearbyMappings.find(m => String(m.id) === String(trackingTargetId));

                                // If not in nearby (too far), look in existingMappings but we need to calculate dist/bearing manually here
                                if (!target && location) {
                                    const m = existingMappings.find(m => String(m.id) === String(trackingTargetId));
                                    if (m) {
                                        const dist = calculateDistance(location.latitude, location.longitude, m.latitude, m.longitude);
                                        const bearing = calculateBearing(location.latitude, location.longitude, m.latitude, m.longitude);
                                        let relativeAngle = (bearing - heading + 540) % 360 - 180;
                                        target = { ...m, dist, bearing, relativeAngle, isExplicitTarget: true };
                                    }
                                }
                            } else {
                                target = [...nearbyMappings].sort((a, b) => a.dist - b.dist)[0];
                            }

                            if (!target) return null;

                            const needsRotate = Math.abs(target.relativeAngle) > 20;

                            return (
                                <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom duration-500">
                                    {trackingTargetId && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setTrackingTargetId(null);
                                            }}
                                            className="pointer-events-auto bg-rose-500/20 hover:bg-rose-500/40 text-rose-400 px-3 py-1 rounded-full text-[8px] font-black uppercase mb-4 border border-rose-500/30 flex items-center gap-2 group transition-all"
                                        >
                                            <X size={10} /> Cancel Targeted Track
                                        </button>
                                    )}
                                    <div
                                        className={`transition-transform duration-300 p-3 rounded-full text-white shadow-2xl backdrop-blur-md border border-white/20 
                                            ${trackingTargetId ? 'bg-amber-600/80' : 'bg-indigo-600/80'}`}
                                        style={{ transform: `rotate(${target.relativeAngle}deg)` }}
                                    >
                                        <Navigation size={24} fill="currentColor" />
                                    </div>
                                    <span className="text-white bg-black/40 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] mt-3 backdrop-blur-sm border border-white/10">
                                        {needsRotate ? `Turn ${target.relativeAngle > 0 ? 'Right' : 'Left'}` : 'Target Ahead'}
                                    </span>
                                    <span className={`text-[8px] font-bold uppercase mt-1 ${trackingTargetId ? 'text-amber-400' : 'text-indigo-300'}`}>
                                        {trackingTargetId ? '📌 Tracking:' : 'Following:'} {target.device_name} ({target.dist.toFixed(1)}m)
                                    </span>
                                </div>
                            );
                        })()}
                    </div>
                )}

                {/* 🎯 Crosshair and Capture Button */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-48 border border-white/10 rounded-full flex items-center justify-center">
                        <div className="w-24 h-24 border border-white/20 rounded-full animate-pulse flex items-center justify-center">
                            <div className="w-1 h-1 bg-white rounded-full" />
                        </div>
                    </div>
                </div>

                <div className="absolute bottom-12 left-0 right-0 flex justify-center items-center gap-6 z-20">
                    <button
                        className="group relative flex items-center justify-center w-20 h-20"
                        onClick={handlePlaceTag}
                    >
                        <div className="absolute inset-0 bg-indigo-500 rounded-full animate-ping opacity-25" />
                        <div className="absolute inset-0 bg-indigo-600 rounded-full flex items-center justify-center text-white shadow-xl group-hover:scale-110 transition-transform">
                            <Crosshair size={32} />
                        </div>
                    </button>

                    <button
                        className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-all shadow-xl"
                        onClick={() => setShowMappingForm(true)}
                    >
                        <MapPin size={24} />
                    </button>
                </div>
            </div>

            {/* 📋 Proximity Sidebar (Appears when <0.3m) */}
            <div className={`h-full bg-white/95 backdrop-blur-3xl shadow-[-20px_0_50px_rgba(0,0,0,0.2)] border-l border-white transition-all duration-500 ease-out z-30
        ${sidebarMapping ? 'w-80 opacity-100' : 'w-0 opacity-0 overflow-hidden'}`}>
                {sidebarMapping && (
                    <div className="p-8 h-full flex flex-col pt-24">
                        <div className="mb-8">
                            <div className="w-16 h-16 bg-indigo-600 rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-indigo-200 mb-6 rotate-3">
                                <Database size={32} />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">Direct Proximity Detected</span>
                                <h2 className="text-3xl font-black text-gray-900 tracking-tighter leading-none">{sidebarMapping.device_name}</h2>
                                <div className="flex items-center gap-4 mt-3">
                                    <p className="text-indigo-600 font-bold text-xs uppercase tracking-widest flex items-center gap-1">
                                        <MapPin size={10} /> {sidebarMapping.location_name}
                                    </p>
                                    <span className="w-1 h-1 bg-gray-200 rounded-full" />
                                    <p className="text-gray-900 font-black text-xs uppercase tracking-widest">
                                        {sidebarMapping.dist.toFixed(2)}m
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto pr-2 space-y-4 scrollbar-thin scrollbar-thumb-gray-200">
                            <div className="bg-gray-50 rounded-3xl p-4 border border-gray-100">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block">Live Telemetry</span>
                                <div className="space-y-3">
                                    {sidebarMapping.tags.map(tag => (
                                        <div key={tag} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 shadow-sm group">
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-black text-gray-400 uppercase leading-none mb-1">{tag}</span>
                                                <span className="text-xs font-bold text-gray-600 truncate max-w-[120px]">Real-time Link</span>
                                            </div>
                                            <div className="flex flex-col items-end">
                                                <span className="text-xl font-black text-indigo-700 leading-none">
                                                    {liveTagValues[tag] !== undefined ? liveTagValues[tag] : '---'}
                                                </span>
                                                <div className="flex items-center gap-1 mt-1">
                                                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                                    <span className="text-[8px] font-black text-emerald-500 uppercase">Active</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 pt-6 border-t border-gray-100">
                            <button
                                onClick={() => window.location.href = '/ar-management'}
                                className="w-full bg-indigo-50 text-indigo-600 font-black py-4 rounded-2xl hover:bg-indigo-100 transition-colors uppercase tracking-widest text-[10px] flex items-center justify-center gap-2"
                            >
                                <Settings2 size={14} /> Open Management
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* 📝 New Mapping Modal */}
            {showMappingForm && (
                <div className="absolute inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in slide-in-from-bottom duration-300">
                    <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden p-8 border border-gray-100">
                        <div className="flex justify-between items-center mb-8">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
                                    <MapPin size={24} />
                                </div>
                                <h2 className="text-2xl font-black text-gray-900 tracking-tight">Geo-Tag Registration</h2>
                            </div>
                            <button
                                onClick={() => setShowMappingForm(false)}
                                className="p-3 bg-gray-50 rounded-2xl text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveMapping} className="space-y-6">
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Device Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.deviceName}
                                    onChange={e => setFormData(prev => ({ ...prev, deviceName: e.target.value }))}
                                    placeholder="e.g. Pump Station A"
                                    className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold placeholder:text-gray-300 focus:ring-2 focus:ring-indigo-500 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Location / Site Name</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.locationName}
                                    onChange={e => setFormData(prev => ({ ...prev, locationName: e.target.value }))}
                                    placeholder="Site Address"
                                    className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold placeholder:text-gray-300 focus:ring-2 focus:ring-indigo-500 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Assign Live Tags</label>
                                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-2 pb-2">
                                    {availableTags.map(tag => {
                                        const selected = formData.selectedTags.includes(tag);
                                        return (
                                            <button
                                                key={tag}
                                                type="button"
                                                onClick={() => setFormData(prev => ({
                                                    ...prev,
                                                    selectedTags: selected
                                                        ? prev.selectedTags.filter(t => t !== tag)
                                                        : [...prev.selectedTags, tag]
                                                }))}
                                                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all
                                        ${selected
                                                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md scale-95'
                                                        : 'bg-gray-50 text-gray-500 border-gray-100 hover:border-indigo-200'}`}
                                            >
                                                {tag}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowMappingForm(false)}
                                    className="flex-1 bg-gray-50 text-gray-500 font-black py-4 rounded-3xl hover:bg-gray-100 uppercase tracking-widest text-[10px]"
                                >
                                    Discard
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 bg-indigo-600 text-white font-black py-4 rounded-3xl hover:bg-indigo-700 shadow-xl shadow-indigo-200 uppercase tracking-widest text-[10px] flex items-center justify-center gap-2"
                                >
                                    <Save size={14} /> Commit & Deploy
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
