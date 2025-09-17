import React from "react";

export default function ChatPanel({ messages, input, setInput, sendMessage }) {
  return (
    <div className="w-[20%] flex flex-col p-4 bg-white shadow-md">
      <h2 className="text-lg font-semibold mb-4">Chat with AI</h2>
      <div className="flex-1 bg-gray-50 rounded-lg p-4 shadow-inner overflow-y-auto mb-4">
        {messages.length === 0 ? (
          <p className="text-gray-400 text-sm">No messages yet...</p>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`mb-2 p-2 rounded-lg max-w-xs ${
                msg.sender === "user"
                  ? "bg-blue-500 text-white self-end ml-auto"
                  : "bg-gray-200 text-gray-800 self-start"
              }`}
            >
              {msg.text}
            </div>
          ))
        )}
      </div>

      <div className="flex items-end gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 p-2 rounded-lg border border-gray-300 resize-none focus:ring-2 focus:ring-blue-400 focus:outline-none"
          rows={1}
          style={{ maxHeight: "150px" }}
        />
        <button
          onClick={sendMessage}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          Send
        </button>
      </div>
    </div>
  );
}
