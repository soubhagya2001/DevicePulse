// ChatMessage.jsx
import React from 'react';
import ReactMarkdown from 'react-markdown';

export default function ChatMessage({ message }) {
  const isUser = message.sender === 'user';

  return (
    <div className={`flex mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {/* AI icon on left */}
      {!isUser && (
        <div className="flex items-end mr-2">
          <span className="text-2xl">🤖</span>
        </div>
      )}

      {/* Message box */}
      <div
        className={`max-w-md p-3 rounded-lg shadow-sm transition-all duration-300
          ${
            isUser
              ? 'bg-blue-500 text-white rounded-tr-none'
              : 'bg-gray-200 text-black rounded-tl-none'
          }
        `}
      >
        <div className="break-words">
          <ReactMarkdown>{message.text}</ReactMarkdown>
        </div>
        <div className={`text-xs mt-2 ${isUser ? 'text-blue-100' : 'text-gray-500'} text-right`}>
          {message.time}
        </div>
      </div>

      {/* User icon on right */}
      {isUser && (
        <div className="flex items-end ml-2">
          <span className="text-xl">👤</span>
        </div>
      )}
    </div>
  );
}
