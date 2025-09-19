import React, { useState, useRef, useEffect } from "react";
import { MoreVertical, ZoomIn, X } from "lucide-react";
import ChartRenderer from "./ChartRenderer";
import { deleteChart } from "../api";

export default function ChartCard({ chart, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      <div className="relative bg-white shadow-lg rounded-2xl p-4 w-full overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center mb-2">
          <h3 className="font-semibold text-gray-700 truncate">
            {chart.config.title || "Chart"}
          </h3>
          <div className="flex items-center gap-2">
            {/* ✅ Zoom button */}
            <button
              onClick={() => setZoomOpen(true)}
              className="p-2 rounded-full hover:bg-gray-100"
            >
              <ZoomIn size={18} />
            </button>

            <div ref={menuRef} className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="p-2 rounded-full hover:bg-gray-100"
              >
                <MoreVertical size={18} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-32 bg-white border rounded-lg shadow-lg z-10">
                  <button
                    onClick={() => {
                      onDelete(chart.id);
                      setMenuOpen(false);
                    }}
                    className="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-gray-100"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="flex justify-center overflow-hidden">
          <ChartRenderer config={chart.config} data={chart.data} />
        </div>
      </div>

      {/* ✅ Zoomed Chart Popup */}
      {zoomOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setZoomOpen(false)} // close when clicking outside
        >
          <div
            className="bg-white rounded-2xl shadow-xl p-6 max-w-6xl w-full relative"
            onClick={(e) => e.stopPropagation()} // prevent close when clicking inside
          >
            {/* Close Button */}
            <button
              onClick={() => setZoomOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-200"
            >
              <X size={22} />
            </button>

            <h2 className="text-lg font-semibold mb-4">
              {chart.config.title || "Chart"}
            </h2>

            {/* ✅ Live Updating Zoomed Chart */}
            <div className="flex justify-center">
              <ChartRenderer
                config={{ ...chart.config, height: 500, maxWidth: 1000 }}
                data={chart.data} // live binding ensures updates reflect
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
