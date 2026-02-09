import React, { useState, useRef, useEffect } from "react";

export default function DynamicTable({
    data = [],
    columns = [],
    showSerialNumber = true,
    showActions = false,
    onDelete,
    pageSize = 5,
    tableHeight = "h-[52rem]", // increased height
}) {
    const [openMenuRow, setOpenMenuRow] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);

    const totalPages = Math.ceil(data.length / pageSize);
    const startIndex = (currentPage - 1) * pageSize;
    const paginatedData = data.slice(startIndex, startIndex + pageSize);

    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setOpenMenuRow(null);
            }
        };

        if (openMenuRow !== null) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [openMenuRow]);


    const toggleMenu = (rowIndex) => {
        setOpenMenuRow(openMenuRow === rowIndex ? null : rowIndex);
    };

    return (
        <div className="w-full border border-gray-300 rounded-lg shadow bg-white">
            {/* Table */}
            <div className={`${tableHeight} overflow-y-auto`}>
                <table className="min-w-full border-collapse">
                    <thead className="sticky top-0 bg-gray-200 z-10">
                        <tr className="text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            {showSerialNumber && (
                                <th className="px-6 py-4 border-b border-gray-300">
                                    Sl No
                                </th>
                            )}
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    className="px-6 py-4 border-b border-gray-300"
                                >
                                    {col.label}
                                </th>
                            ))}
                            {showActions && (
                                <th className="px-6 py-4 border-b border-gray-300">
                                    Actions
                                </th>
                            )}
                        </tr>
                    </thead>

                    <tbody className="text-base text-gray-800">
                        {paginatedData.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={columns.length + 2}
                                    className="px-6 py-10 text-center text-gray-500"
                                >
                                    No data available
                                </td>
                            </tr>
                        ) : (
                            paginatedData.map((row, index) => (
                                <tr
                                    key={row.id || index}
                                    className="border-b border-gray-200 hover:bg-gray-50 transition"
                                >
                                    {showSerialNumber && (
                                        <td className="px-6 py-4">
                                            {startIndex + index + 1}
                                        </td>
                                    )}

                                    {columns.map((col) => (
                                        <td key={col.key} className="px-6 py-4">
                                            {col.render
                                                ? col.render(row[col.key], row)
                                                : row[col.key]}
                                        </td>
                                    ))}

                                    {showActions && (
                                        <td className="px-6 py-4 relative">
                                            <button
                                                onClick={() => toggleMenu(index)}
                                                className="text-2xl px-2 text-gray-600 hover:text-gray-900"
                                            >
                                                ⋮
                                            </button>

                                            {openMenuRow === index && (
                                                <div
                                                    ref={menuRef}
                                                    className="absolute right-6 mt-2 w-32 bg-white border border-gray-200 rounded-md shadow-lg z-20"
                                                >
                                                    <button
                                                        onClick={() => {
                                                            onDelete(row);
                                                            setOpenMenuRow(null);
                                                        }}
                                                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    )}

                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t bg-gray-100">
                    <span className="text-sm text-gray-700 font-medium">
                        Page {currentPage} of {totalPages}
                    </span>

                    <div className="flex gap-3">
                        <button
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage((p) => p - 1)}
                            className="px-4 py-2 text-sm border rounded-md bg-white hover:bg-gray-50 disabled:opacity-40"
                        >
                            Prev
                        </button>

                        <button
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage((p) => p + 1)}
                            className="px-4 py-2 text-sm border rounded-md bg-white hover:bg-gray-50 disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
