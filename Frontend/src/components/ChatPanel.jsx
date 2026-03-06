import React, { useRef, useEffect } from 'react';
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
  const textareaRef = useRef(null);

  // ✅ Auto-resize textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);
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
                  className={`flex flex-col ${msg.sender === 'user' ? 'self-end items-end' : 'self-start items-start'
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
                      className={`mt-1 text-xs text-gray-400 cursor-pointer hover:text-gray-600 ${msg.sender === 'user' ? 'self-end text-right' : 'self-start text-left'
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

      {/* Selected Tags Display */}
      {selectedTags.length > 0 && (
        <div className="mb-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs font-semibold text-blue-700 mb-1">Targeting {selectedTags.length} tag(s):</p>
          <div className="flex flex-wrap gap-1">
            {selectedTags.map(tag => (
              <span key={tag} className="px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded text-[10px] font-medium border border-blue-200">
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Input box */}
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              sendMessage(selectedTags);
            }
          }}
          placeholder="Ask AI to create chart or set alert..."
          className="flex-1 px-3 py-[10px] leading-[24px] rounded-xl border border-gray-200 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none min-h-[46px] transition-all scrollbar-hide"
          rows={1}
          style={{
            maxHeight: '150px',
            overflowY: input.split('\n').length > 5 ? 'auto' : 'hidden'
          }}
          disabled={isAiThinking}
        />
        <button
          onClick={() => sendMessage(selectedTags)}
          className={`h-[46px] px-5 rounded-xl text-white font-semibold shadow-md transition-all flex items-center justify-center ${isAiThinking || !input.trim()
            ? 'bg-gray-300 cursor-not-allowed opacity-50'
            : 'bg-blue-600 hover:bg-blue-700 active:scale-95 hover:shadow-lg'
            }`}
          disabled={isAiThinking || !input.trim()}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
