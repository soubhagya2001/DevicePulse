import React from 'react';

const Loader = ({ message = "Processing..." }) => {
    return (
        <div className="flex flex-col items-center justify-center p-10 space-y-6">
            <div className="relative group">
                {/* Background Ambient Glow */}
                <div className="absolute -inset-4 bg-blue-500/20 rounded-full blur-xl group-hover:bg-blue-500/30 transition-all duration-1000"></div>

                <div className="relative">
                    {/* Outer stylized ring */}
                    <div className="w-20 h-20 border-[3px] border-blue-100/50 rounded-full"></div>

                    {/* Main spinning gradient ring */}
                    <div className="absolute top-0 left-0 w-20 h-20 border-[3px] border-transparent border-t-blue-600 border-r-indigo-500 rounded-full animate-spin"></div>

                    {/* Inner counter-spinning ring */}
                    <div className="absolute top-2 left-2 w-16 h-16 border-[2px] border-transparent border-b-cyan-400 border-l-blue-400 rounded-full animate-[spin_1.5s_linear_infinite_reverse]"></div>

                    {/* Core pulsing glass element */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-full shadow-lg shadow-blue-500/50 flex items-center justify-center">
                        <div className="w-3 h-3 bg-white/40 rounded-full animate-ping"></div>
                    </div>
                </div>
            </div>

            <div className="flex flex-col items-center space-y-2">
                <span className="text-gray-800 font-semibold text-lg tracking-tight bg-gradient-to-r from-blue-700 to-indigo-800 bg-clip-text text-transparent">
                    {message}
                </span>

                <div className="flex items-center space-x-2">
                    <div className="flex space-x-1.5 px-3 py-1 bg-gray-100/80 backdrop-blur-md rounded-full border border-gray-200/50 shadow-sm">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                        <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce"></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Loader;
