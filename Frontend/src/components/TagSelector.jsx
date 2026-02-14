import React, { useState } from "react";

export default function TagSelector({ tags, selectedTags, toggleTag, clearAll }) {
  const [collapsed, setCollapsed] = useState({ default: false, mqtt: false });

  const toggleSection = (section) => {
    setCollapsed(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <div className="w-[20%] bg-white shadow-md p-4 flex flex-col select-none">
      <h2 className="text-lg font-semibold mb-4 text-gray-800">Available Tags</h2>
      <div className="flex-1 overflow-y-auto pr-1">
        <div className="flex flex-col gap-6">
          {/* Default Tags Section */}
          <div>
            <div
              onClick={() => toggleSection('default')}
              className="flex items-center justify-between cursor-pointer group mb-2"
            >
              <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider group-hover:text-gray-700 transition-colors">
                Default Tags
              </h3>
              <span className="text-gray-400 text-xs">
                {collapsed.default ? '▲' : '▼'}
              </span>
            </div>
            {!collapsed.default && (
              <div className="flex flex-col gap-2">
                {tags.default?.map((tag, idx) => {
                  const isSelected = selectedTags.includes(tag);
                  return (
                    <div
                      key={`default-${idx}`}
                      onClick={() => toggleTag(tag, 'default')}
                      className={`p-3 rounded-lg shadow-sm text-sm font-medium text-center cursor-pointer transition-colors
                        ${isSelected ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-700 hover:bg-blue-100"}`}
                    >
                      {tag}
                    </div>
                  );
                })}
                {tags.default?.length === 0 && <p className="text-xs text-gray-400 italic">No default tags available</p>}
              </div>
            )}
          </div>

          {/* MQTT Tags Section */}
          {Object.keys(tags.mqtt || {}).length !== 0 && Object.entries(tags.mqtt).map(([brokerName, brokerTopics]) => (
            <div key={brokerName}>
              <div
                onClick={() => toggleSection(brokerName)}
                className="flex items-center justify-between cursor-pointer group mb-2"
              >
                <h3 className="text-sm font-bold text-emerald-600 uppercase tracking-wider group-hover:text-emerald-700 transition-colors">
                  {brokerName}
                </h3>
                <span className="text-emerald-400 text-xs">
                  {collapsed[brokerName] ? '▲' : '▼'}
                </span>
              </div>
              {!collapsed[brokerName] && (
                <div className="flex flex-col gap-2">
                  {brokerTopics?.map((tag, idx) => {
                    const isSelected = selectedTags.includes(tag);
                    return (
                      <div
                        key={`${brokerName}-${idx}`}
                        onClick={() => toggleTag(tag, brokerName)}
                        className={`p-3 rounded-lg shadow-sm text-sm font-medium text-center cursor-pointer transition-colors
                          ${isSelected ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}
                      >
                        {tag}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}



        </div>
      </div>

      {/* ✅ Show button only if tags are selected */}
      {selectedTags.length > 0 && (
        <button
          onClick={clearAll}
          className="mt-4 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg shadow font-medium transition-all transform active:scale-95"
        >
          Clear Selection
        </button>
      )}
    </div>
  );
}
