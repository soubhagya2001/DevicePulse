import React, { useState } from 'react';
import { addRagUrl, askRag } from '../../api';

export default function ChatInput({
  addMessage,
  isProcessing,
  setIsProcessing,
  selectedChatId,
  userId,
  userName
}) {
  const [text, setText] = useState('');
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [url, setUrl] = useState('');
  const [urlAdded, setUrlAdded] = useState(null);
  const [urlProcessed, setUrlProcessed] = useState(false);
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);

  const validateUrl = (url) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const handleAddUrl = async () => {
    if (!validateUrl(url)) {
      alert('Invalid URL');
      return;
    }
    setIsLoadingUrl(true);

    try {
      const res = await addRagUrl(url, selectedChatId);
      if (res?.success) {
        setUrlAdded(url);
        setUrlProcessed(true);
        setShowUrlBox(false);
      } else {
        alert(res?.message || 'Failed to process URL.');
        setUrlProcessed(false);
      }
    } catch (err) {
      alert(err.message || 'Failed to process URL. Please try again.');
      setUrlProcessed(false);
    } finally {
      setIsLoadingUrl(false);
      setUrl('');
    }
  };

  const handleSend = async () => {
    if (!text.trim() || !urlAdded || !selectedChatId || !userId || isProcessing) return;

    // Add user message locally
    addMessage({ sender: 'user', text, time: new Date().toLocaleTimeString() });
    setText('');
    setIsProcessing(true);

    try {
      // Send message to backend with selectedChatId and userId
      const res = await askRag(text, userId, selectedChatId, userName);
      addMessage({
        sender: 'ai',
        text: res?.answer || 'No response from AI.',
        time: new Date().toLocaleTimeString(),
        isMarkdown: true,
      });
    } catch (err) {
      addMessage({
        sender: 'ai',
        text: 'Error: Could not get AI response.',
        time: new Date().toLocaleTimeString(),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col space-y-3">
      {urlAdded && (
        <div className="text-sm bg-blue-100 border border-blue-300 text-blue-700 px-3 py-2 rounded-lg shadow-sm">
          ✅ Using Website: <span className="font-medium">{urlAdded}</span>
        </div>
      )}

      {showUrlBox && (
        <div className="flex space-x-2 items-center animate-slide-down">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter website URL..."
            className="flex-1 border rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-400 shadow-sm"
            disabled={isProcessing || isLoadingUrl}
          />
          {isLoadingUrl ? (
            <div className="px-4 py-2 rounded-lg bg-gray-400 text-white shadow-sm flex items-center justify-center">
              <svg
                className="animate-spin h-5 w-5 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                ></path>
              </svg>
            </div>
          ) : (
            <button
              onClick={handleAddUrl}
              className="px-4 py-2 rounded-lg text-white bg-green-500 hover:bg-green-600 shadow-sm"
              disabled={isProcessing || isLoadingUrl}
            >
              Load
            </button>
          )}
        </div>
      )}

      <div className="flex space-x-2 items-center">
        <button
          onClick={() => setShowUrlBox(!showUrlBox)}
          className="p-2 bg-green-500 hover:bg-green-600 rounded-full transition-colors"
          disabled={isProcessing || isLoadingUrl}
          title="Load Website"
        >
          +
        </button>

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={urlAdded ? 'Type your message...' : 'Load a website before chatting'}
          disabled={!urlAdded || !selectedChatId || isProcessing || isLoadingUrl}
          className="flex-1 border rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-400 shadow-sm disabled:opacity-50"
        />

        <button
          onClick={handleSend}
          disabled={!urlAdded || !selectedChatId || !userId || isProcessing || isLoadingUrl}
          className={`px-4 py-2 rounded-lg text-white shadow-sm transition-colors ${
            !urlAdded || !selectedChatId || !userId || isProcessing || isLoadingUrl
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-500 hover:bg-blue-600'
          }`}
        >
          Send
        </button>
      </div>
    </div>
  );
}
