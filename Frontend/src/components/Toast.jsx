import React, { useEffect, useState } from 'react';
import { X, Bell, AlertTriangle, CheckCircle } from 'lucide-react';

const EXIT_ANIMATION_MS = 300;
const AUTO_DISMISS_MS = 5000;

export default function Toast({ toast, onClose }) {
    const [isVisible, setIsVisible] = useState(true);

    const handleClose = () => {
        setIsVisible(false);
        setTimeout(onClose, EXIT_ANIMATION_MS);
    };

    useEffect(() => {
        const timer = setTimeout(handleClose, AUTO_DISMISS_MS);
        return () => clearTimeout(timer);
    }, []); // run only once

    const icons = {
        ALERT: <AlertTriangle className="text-amber-500" size={20} />,
        SUCCESS: <CheckCircle className="text-emerald-500" size={20} />,
        INFO: <Bell className="text-blue-500" size={20} />,
    };

    const borderColor =
        toast.type === 'ALERT'
            ? 'border-amber-500'
            : toast.type === 'SUCCESS'
                ? 'border-emerald-500'
                : 'border-blue-500';

    return (
        <div
            className={`animate-toastDrop flex items-start gap-3 bg-white shadow-2xl rounded-2xl p-4 border-l-4 min-w-[320px] max-w-md transition-all duration-300 ${isVisible ? 'opacity-100' : 'opacity-0 translate-y-2'} ${borderColor}`}
        >

            <div className="mt-1">{icons[toast.type] || icons.INFO}</div>

            <div className="flex-1">
                <h4 className="text-sm font-bold text-gray-800">
                    {toast.title || 'Notification'}
                </h4>
                <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                    {toast.message}
                </p>
            </div>

            <button
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
            >
                <X size={16} />
            </button>
        </div>
    );
}
