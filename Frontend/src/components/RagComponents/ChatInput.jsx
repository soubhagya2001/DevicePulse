import React, { useState } from 'react';
import { addRagUrl, askRag } from '../../api';
import Loader from '../Loader';

export default function ChatInput({
  addMessage,
  isProcessing,
  setIsProcessing,
  selectedChatId,
  userId,
  userName,
  urlAdded,
  setUrlAdded, // ✅ comes from ChatPanel
}) {
  const [text, setText] = useState('');
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [url, setUrl] = useState('');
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
        setUrlAdded(url); // ✅ update parent state
        setShowUrlBox(false);
      } else {
        alert(res?.message || 'Failed to process URL.');
      }
    } catch (err) {
      alert(err.message || 'Failed to process URL. Please try again.');
    } finally {
      setIsLoadingUrl(false);
      setUrl('');
    }
  };

  const handleSend = async () => {
    if (!text.trim() || !urlAdded || !selectedChatId || !userId || isProcessing) return;

    addMessage({ sender: 'user', text, time: new Date().toLocaleTimeString() });
    setText('');
    setIsProcessing(true);

    try {
      const res = await askRag(text, userId, selectedChatId, userName);
      addMessage({
        sender: 'ai',
        text: res?.answer || 'No response from AI.',
        time: new Date().toLocaleTimeString(),
        isMarkdown: true,
      });
    } catch (err) {
      console.error('❌ Failed to get AI response:', err);
      addMessage({
        sender: 'ai',
        text: 'Error: Could not get AI response.' + err,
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

      {isLoadingUrl && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9999] flex items-center justify-center animate-in fade-in duration-300">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl border border-white/20 flex flex-col items-center">
            <Loader message="Scraping and indexing website content..." />
          </div>
        </div>
      )}

      {showUrlBox && !isLoadingUrl && (
        <div className="flex space-x-2 items-center animate-slide-down">
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter website URL (e.g., https://example.com)..."
            className="flex-1 border-2 border-slate-200 rounded-2xl p-3 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 shadow-sm transition-all"
            disabled={isProcessing}
          />
          <button
            onClick={handleAddUrl}
            className="px-6 py-3 rounded-2xl text-white bg-blue-600 hover:bg-blue-700 font-bold shadow-lg shadow-blue-100 transition-all active:scale-95 flex items-center gap-2"
            disabled={isProcessing}
          >
            Load URL
          </button>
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
          className={`px-4 py-2 rounded-lg text-white shadow-sm transition-colors ${!urlAdded || !selectedChatId || !userId || isProcessing || isLoadingUrl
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
