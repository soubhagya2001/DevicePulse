import React from 'react';
// Simple AI typing dots animation
function TypingDots() {
  return (
    <div className="flex gap-1">
      <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></span>
      <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:200ms]"></span>
      <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:400ms]"></span>
    </div>
  );
}

export default function ChatPanel({
  messages,
  input,
  setInput,
  sendMessage,
  selectedTags,
  onReselectTags,
  isAiThinking,
}) {
  return (
    <div className="w-[20%] flex flex-col p-4 bg-white shadow-md">
      <h2 className="text-lg font-semibold mb-4">Chat with AI</h2>

      {/* Chat Messages */}
      <div
        className="flex-1 bg-gray-50 rounded-lg p-4 shadow-inner overflow-y-auto mb-4 
                   flex flex-col-reverse gap-3"
      >
        {messages.length === 0 && !isAiThinking ? (
          <p className="text-gray-400 text-sm mt-auto">No messages yet...</p>
        ) : (
          <>
            {/* AI thinking bubble at the bottom */}
            {isAiThinking && (
              <div className="flex self-start items-center gap-2 bg-gray-200 text-gray-700 rounded-lg p-2 max-w-[70%]">
                <TypingDots />
              </div>
            )}

            {messages
              .slice()
              .reverse()
              .map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'self-end items-end' : 'self-start items-start'
                  }`}
                >
                  {/* Message bubble */}
                  <div
                    className={`p-3 rounded-lg break-words whitespace-pre-wrap 
                                inline-block max-w-[100%]`}
                    style={{
                      width: 'fit-content',
                      backgroundColor: msg.sender === 'user' ? '#3B82F6' : '#E5E7EB',
                      color: msg.sender === 'user' ? 'white' : '#1F2937',
                    }}
                  >
                    {msg.text}
                  </div>

                  {msg.sender === 'user' && msg.tags?.length > 0 && (
                    <div
                      className={`mt-1 text-xs text-gray-400 cursor-pointer hover:text-gray-600 ${
                        msg.sender === 'user' ? 'self-end text-right' : 'self-start text-left'
                      }`}
                      title={msg.tags.join(', ')}
                      onClick={() => onReselectTags(msg.tags)}
                    >
                      {msg.tags.length > 3
                        ? msg.tags.slice(0, 3).join(', ') + ' ...'
                        : msg.tags.join(', ')}
                    </div>
                  )}
                </div>
              ))}
          </>
        )}
      </div>

      {/* Input box */}
      <div className="flex items-end gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 p-2 rounded-lg border border-gray-300 resize-none focus:ring-2 focus:ring-blue-400 focus:outline-none"
          rows={1}
          style={{ maxHeight: '150px' }}
          disabled={isAiThinking} // ✅ disable typing while AI is thinking (optional)
        />
        <button
          onClick={() => sendMessage(selectedTags)}
          className={`px-4 py-2 rounded-lg text-white ${
            isAiThinking ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-500 hover:bg-blue-600'
          }`}
          disabled={isAiThinking} // ✅ disable Send button until AI reply comes
        >
          Send
        </button>
      </div>
    </div>
  );
}
