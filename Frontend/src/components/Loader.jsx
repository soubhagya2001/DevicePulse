import React from 'react';

const Loader = ({ message = "Processing..." }) => {
    return (
        <div className="flex flex-col items-center justify-center p-8 space-y-4">
            <div className="relative">
                {/* Outer Ring */}
                <div className="w-16 h-16 border-4 border-blue-100 rounded-full"></div>
                {/* Spinning Ring */}
                <div className="absolute top-0 left-0 w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                {/* Center Pulse */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-blue-600 rounded-full animate-pulse"></div>
            </div>
            <div className="flex flex-col items-center">
                <p className="text-gray-700 font-bold tracking-wide animate-pulse">{message}</p>
                <div className="flex space-x-1 mt-1">
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
            </div>
        </div>
    );
};

export default Loader;
