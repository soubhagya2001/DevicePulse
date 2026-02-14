import React, { useEffect, useState } from "react";
import DynamicTable from "../components/DynamicTable";
import { getUserAlerts, deleteAlert, updateAlert } from "../api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

export default function UserAlertsPage() {
    const [alerts, setAlerts] = useState([]);
    const [toasts, setToasts] = useState([]);
    const { user } = useAuth();

    useEffect(() => {
        fetchAlerts();
    }, [user]);

    const fetchAlerts = async () => {
        const data = await getUserAlerts(user.id);
        setAlerts(data);
    };

    const showToast = (toast) => {
        const id = Date.now();
        setToasts((prev) => [...prev, { ...toast, id }]);
    };

    const removeToast = (id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    const handleDelete = async (row) => {
        if (!window.confirm("Delete this alert?")) return;
        await deleteAlert(row.id);
        fetchAlerts();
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
            label: "Alert Name",
            key: "name",
        },
        {
            label: "Condition",
            key: "condition_expression",
            render: (value) => (
                <span
                    title={value}
                    className="block max-w-xs truncate text-gray-700"
                >
                    {value}
                </span>
            ),
        },
        {
            label: "Active",
            key: "is_active",
            render: (value, row) => (
                <input
                    type="checkbox"
                    checked={value}
                    onChange={() => handleToggleChange(row, "is_active")}
                    className="h-5 w-5 accent-blue-600 cursor-pointer"
                />
            ),
        },
        {
            label: "Email",
            key: "notify_email",
            render: (value, row) => (
                <input
                    type="checkbox"
                    checked={value}
                    onChange={() => handleToggleChange(row, "notify_email")}
                    className="h-5 w-5 accent-green-600 cursor-pointer"
                />
            ),
        },
        {
            label: "Inserted On",
            key: "date_of_insertion",
            render: (value) =>
                new Date(value).toLocaleString(),
        },
    ];


    return (
        <div className="p-6">
            <DynamicTable
                data={alerts}
                columns={columns}
                showSerialNumber
                showActions
                pageSize={6}
                tableHeight="h-[52rem]"
                onDelete={handleDelete}
            />

            <div className="fixed top-4 left-1/2 z-50 flex flex-col items-center gap-3 -translate-x-1/2">
                {toasts.map((toast) => (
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
