import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import DynamicTable from "../components/DynamicTable";
import { getUserAlerts, deleteAlert, updateAlert } from "../api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";
import { Plus, Bell, Settings2, ShieldAlert } from "lucide-react";

export default function UserAlertsPage() {
    const [alerts, setAlerts] = useState([]);
    const [toasts, setToasts] = useState([]);
    const { user } = useAuth();
    const navigate = useNavigate();

    const fetchAlerts = useCallback(async () => {
        if (!user?.id) return;
        const data = await getUserAlerts(user.id);
        setAlerts(data);
    }, [user?.id]);

    useEffect(() => {
        fetchAlerts();
    }, [fetchAlerts]);

    const showToast = (toast) => {
        const id = Date.now();
        setToasts((prev) => [...prev, { ...toast, id }]);
    };

    const removeToast = (id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    const handleDelete = async (row) => {
        if (!window.confirm("Delete this alert?")) return;
        try {
            await deleteAlert(row.id);
            fetchAlerts();
            showToast({
                type: "SUCCESS",
                title: "Deleted",
                message: "Alert removed successfully."
            });
        } catch (err) {
            console.error("Delete alert error:", err);
            showToast({
                type: "ALERT",
                title: "Error",
                message: "Failed to delete alert."
            });
        }
    };

    const handleEdit = (row) => {
        navigate(`/alert-builder/${row.id}`);
    };

    const handleNewAlert = () => {
        navigate("/alert-builder");
    };

    const handleToggleChange = async (row, field) => {
        const updatedValue = !row[field];

        // optimistic UI update
        setAlerts((prev) =>
            prev.map((a) =>
                a.id === row.id ? { ...a, [field]: updatedValue } : a
            )
        );

        const payload = {
            id: row.id,
            updates: {
                ...row,
                [field]: updatedValue,
                modified_by: user.name,
            },
        };

        try {
            const res = await updateAlert(payload);

            if (res?.success) {
                showToast({
                    type: "SUCCESS",
                    title: "Alert Updated",
                    message: `"${row.name}" updated successfully.`,
                });
            } else {
                throw new Error("Update failed");
            }
        } catch (err) {
            console.error(err);

            // rollback UI
            setAlerts((prev) =>
                prev.map((a) => (a.id === row.id ? row : a))
            );

            showToast({
                type: "ALERT",
                title: "Update Failed",
                message: `Could not update "${row.name}". Please try again.`,
            });
        }
    };

    const columns = [
        {
            label: "Alert Identifier",
            key: "name",
            render: (val) => (
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600 shadow-sm border border-rose-100">
                        <ShieldAlert size={20} />
                    </div>
                    <span className="font-black text-gray-900 tracking-tight">{val}</span>
                </div>
            )
        },
        {
            label: "Logic Statement",
            key: "condition_expression",
            render: (value) => (
                <code className="bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 text-[10px] font-black text-indigo-600 uppercase tracking-wider block max-w-xs truncate">
                    {value}
                </code>
            ),
        },
        {
            label: "Status",
            key: "is_active",
            render: (value, row) => (
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => handleToggleChange(row, "is_active")}
                        className={`w-12 h-6 rounded-full transition-all duration-300 relative ${value ? 'bg-indigo-600' : 'bg-gray-200'}`}
                    >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${value ? 'left-7' : 'left-1'}`} />
                    </button>
                    <span className={`text-[10px] font-black uppercase tracking-widest ${value ? 'text-indigo-600' : 'text-gray-400'}`}>
                        {value ? 'Active' : 'Disabled'}
                    </span>
                </div>
            ),
        },
        {
            label: "Notifications",
            key: "notify_email",
            render: (value, row) => (
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => handleToggleChange(row, "notify_email")}
                        className={`w-12 h-6 rounded-full transition-all duration-300 relative ${value ? 'bg-emerald-600' : 'bg-gray-200'}`}
                    >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all duration-300 ${value ? 'left-7' : 'left-1'}`} />
                    </button>
                    <span className={`text-[10px] font-black uppercase tracking-widest ${value ? 'text-emerald-600' : 'text-gray-400'}`}>
                        {value ? 'Email On' : 'Email Off'}
                    </span>
                </div>
            ),
        },
        {
            label: "Registration",
            key: "date_of_insertion",
            render: (value) => (
                <div className="flex flex-col">
                    <span className="text-xs font-bold text-gray-700">{new Date(value).toLocaleDateString()}</span>
                    <span className="text-[9px] text-gray-400 font-black uppercase tracking-tighter">{new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
            )
        },
    ];


    return (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header Section */}
            <div className="flex items-center justify-between">
                <div className="flex flex-col">
                    <div className="flex items-center gap-3 mb-1">
                        <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                            <Bell size={20} />
                        </div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Active Monitors</h1>
                    </div>
                    <p className="text-gray-400 text-xs font-bold ml-1">Configure intelligent response triggers for your industrial telemetry.</p>
                </div>

                <button
                    onClick={handleNewAlert}
                    className="group bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl flex items-center gap-3 transition-all shadow-xl shadow-indigo-100 active:scale-95"
                >
                    <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                    <span className="text-xs font-black uppercase tracking-widest">Construct New Alert</span>
                </button>
            </div>

            <div className="flex-1">
                <DynamicTable
                    data={alerts}
                    columns={columns}
                    showSerialNumber={false}
                    showActions
                    pageSize={8}
                    tableHeight="h-[32rem]"
                    onDelete={handleDelete}
                    onEdit={handleEdit}
                />
            </div>

            <div className="fixed top-8 left-1/2 z-[100] flex flex-col items-center gap-3 -translate-x-1/2 pointer-events-none w-full max-w-sm">
                {toasts.map((toast) => (
                    <div key={toast.id} className="pointer-events-auto w-full">
                        <Toast
                            toast={toast}
                            onClose={() => removeToast(toast.id)}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}
