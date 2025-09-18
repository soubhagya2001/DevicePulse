import React from "react";

export default function TagSelector({ tags, selectedTags, toggleTag, clearAll }) {
  return (
    <div className="w-[20%] bg-white shadow-md p-4 flex flex-col">
      <h2 className="text-lg font-semibold mb-4">Available Tags</h2>
      <div className="flex-1 overflow-y-auto pr-1">
        <div className="flex flex-col gap-3">
          {tags.map((tag, idx) => {
            const isSelected = selectedTags.includes(tag);
            return (
              <div
                key={idx}
                onClick={() => toggleTag(tag)}
                className={`p-3 rounded-lg shadow-sm text-sm font-medium text-center cursor-pointer 
                  ${isSelected ? "bg-blue-500 text-white" : "bg-blue-100 text-blue-800 hover:bg-blue-200"}`}
              >
                {tag}
              </div>
            );
          })}
        </div>
      </div>

      {/* ✅ Show button only if tags are selected */}
      {selectedTags.length > 0 && (
        <button
          onClick={clearAll}
          className="mt-4 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg shadow font-medium"
        >
          Clear Selection
        </button>
      )}
    </div>
  );
}
