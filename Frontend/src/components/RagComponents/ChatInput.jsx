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
    <div className="flex flex-col space-y-4">
      {/* 🌐 Active Website Indicator */}
      {urlAdded && (
        <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl shadow-sm animate-in fade-in slide-in-from-top-2 duration-500">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-200">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Connected Source</span>
            <span className="text-sm font-semibold text-slate-700 truncate max-w-[300px]">{urlAdded}</span>
          </div>
          <div className="ml-auto">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>
        </div>
      )}

      {/* ❄️ Global Scraping Overlay */}
      {isLoadingUrl && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[9999] flex items-center justify-center animate-in fade-in duration-500">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-white/20 flex flex-col items-center scale-110">
            <Loader message="Scraping and indexing content..." />
          </div>
        </div>
      )}

      {/* 🔗 URL Integration Box */}
      {showUrlBox && !isLoadingUrl && (
        <div className="flex gap-2 p-1.5 bg-white border border-slate-200 rounded-[1.5rem] shadow-lg animate-in slide-in-from-top-4 duration-500">
          <div className="flex-1 flex items-center px-3 bg-slate-50 rounded-2xl border border-slate-100 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-100/50 transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste website URL..."
              className="w-full bg-transparent py-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none"
              disabled={isProcessing}
            />
          </div>
          <button
            onClick={handleAddUrl}
            className="px-6 py-3 rounded-2xl text-white bg-gradient-to-br from-blue-600 to-indigo-700 hover:shadow-lg hover:shadow-blue-200 font-bold transition-all active:scale-95 flex items-center gap-2"
            disabled={isProcessing || !url.trim()}
          >
            <span className="text-sm">Load Source</span>
          </button>
        </div>
      )}

      {/* ⌨️ Main Interaction Bar */}
      <div className="flex gap-2.5 items-end">
        <button
          onClick={() => setShowUrlBox(!showUrlBox)}
          className={`w-[46px] h-[46px] flex items-center justify-center rounded-2xl transition-all duration-300 border shadow-sm flex-shrink-0 ${showUrlBox
              ? 'bg-rose-50 border-rose-100 text-rose-500 rotate-45'
              : 'bg-white border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600'
            }`}
          disabled={isProcessing || isLoadingUrl}
          title="Add Source"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>

        <div className={`flex-1 flex items-center px-4 bg-white border rounded-[1.5rem] shadow-sm transition-all duration-300 ${!urlAdded
            ? 'border-slate-100 opacity-60'
            : 'border-slate-200 hover:border-blue-300 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100/50'
          }`}>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={urlAdded ? 'Ask anything about this website...' : 'Select a website to start chatting'}
            disabled={!urlAdded || !selectedChatId || isProcessing || isLoadingUrl}
            className="w-full py-3.5 bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed"
          />
        </div>

        <button
          onClick={handleSend}
          disabled={!text.trim() || !urlAdded || !selectedChatId || !userId || isProcessing || isLoadingUrl}
          className={`h-[46px] w-[54px] rounded-2xl flex items-center justify-center transition-all duration-300 flex-shrink-0 shadow-md ${!text.trim() || !urlAdded || !selectedChatId || !userId || isProcessing || isLoadingUrl
              ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
              : 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-200 hover:shadow-lg hover:scale-105 active:scale-95'
            }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 rotate-90" viewBox="0 0 24 24" fill="currentColor">
            <path d="M2 21L23 12L2 3V10L17 12L2 14V21Z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
