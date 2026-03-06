import React, { useState, useRef, useEffect } from "react";

export default function DynamicTable({
    data = [],
    columns = [],
    showSerialNumber = true,
    showActions = false,
    onDelete,
    onEdit,
    onTrack,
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
        <div className="w-full border border-gray-100 rounded-[2rem] shadow-sm bg-white overflow-hidden">
            {/* Table */}
            <div className={`${tableHeight} overflow-y-auto scrollbar-thin scrollbar-thumb-gray-100`}>
                <table className="min-w-full border-collapse">
                    <thead className="sticky top-0 bg-gray-50/80 backdrop-blur-md z-10 border-b border-gray-100">
                        <tr className="text-left text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">
                            {showSerialNumber && (
                                <th className="px-8 py-5">
                                    #
                                </th>
                            )}
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    className="px-8 py-5"
                                >
                                    {col.label}
                                </th>
                            ))}
                            {showActions && (
                                <th className="px-8 py-5 text-right">
                                    Options
                                </th>
                            )}
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-50 text-sm font-bold text-gray-700">
                        {paginatedData.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={columns.length + 2}
                                    className="px-8 py-20 text-center text-gray-300 italic font-medium"
                                >
                                    No records found in this view
                                </td>
                            </tr>
                        ) : (
                            paginatedData.map((row, index) => (
                                <tr
                                    key={row.id || index}
                                    className="hover:bg-indigo-50/30 transition-colors group"
                                >
                                    {showSerialNumber && (
                                        <td className="px-8 py-5 text-gray-400 font-mono text-xs">
                                            {(startIndex + index + 1).toString().padStart(2, '0')}
                                        </td>
                                    )}

                                    {columns.map((col) => (
                                        <td key={col.key} className="px-8 py-5">
                                            {col.render
                                                ? col.render(row[col.key], row)
                                                : row[col.key]}
                                        </td>
                                    ))}

                                    {showActions && (
                                        <td className="px-8 py-5 relative text-right">
                                            <button
                                                onClick={() => toggleMenu(index)}
                                                className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 text-gray-400 hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                                            >
                                                <span className="text-xl leading-none -mt-1">⋮</span>
                                            </button>

                                            {openMenuRow === index && (
                                                <div
                                                    ref={menuRef}
                                                    className="absolute right-8 mt-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-2xl z-[100] p-2 animate-in fade-in zoom-in duration-200"
                                                >
                                                    <div className="flex flex-col gap-1">
                                                        {onTrack && (
                                                            <button
                                                                onClick={() => {
                                                                    onTrack(row);
                                                                    setOpenMenuRow(null);
                                                                }}
                                                                className="w-full text-left px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-900 hover:bg-gray-50 rounded-xl transition-colors"
                                                            >
                                                                Track Tag
                                                            </button>
                                                        )}
                                                        {onEdit && (
                                                            <button
                                                                onClick={() => {
                                                                    onEdit(row);
                                                                    setOpenMenuRow(null);
                                                                }}
                                                                className="w-full text-left px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-900 hover:bg-gray-50 rounded-xl transition-colors"
                                                            >
                                                                Edit Specs
                                                            </button>
                                                        )}
                                                        {onDelete && (
                                                            <button
                                                                onClick={() => {
                                                                    onDelete(row);
                                                                    setOpenMenuRow(null);
                                                                }}
                                                                className="w-full text-left px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-900 hover:bg-gray-50 rounded-xl transition-colors"
                                                            >
                                                                Delete
                                                            </button>
                                                        )}
                                                    </div>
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
