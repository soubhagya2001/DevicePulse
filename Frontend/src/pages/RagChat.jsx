import React, { useState, useRef, useEffect } from 'react';
import ChatPanel from '../components/RagComponents/ChatPanel';
import Sidebar from '../components/RagComponents/SideBar';
import { useAuth } from '../context/AuthContext';
import { MessageSquare, Layout } from 'lucide-react';

export default function RagChatPage() {
  const [messages, setMessages] = useState([]);
  const [selectedChatId, setSelectedChatId] = useState(null);
  const chatEndRef = useRef(null);
  const { user } = useAuth();

  const addMessage = (msg) => setMessages((prev) => [...prev, msg]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex h-full gap-4 bg-[#F9FAFB] p-4 lg:p-0">
      {/* Sidebar - moved to left for standard chat feel */}
      <div className="w-80 flex-shrink-0 bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-sm flex flex-col">
        <div className="p-6 bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <MessageSquare size={24} />
            Conversations
          </h2>
          <p className="text-xs text-blue-100/70 mt-1">Manage your RAG chat sessions</p>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <Sidebar selectedChatId={selectedChatId} setSelectedChatId={setSelectedChatId} />
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white border border-gray-200 rounded-3xl shadow-sm overflow-hidden overflow-y-auto">
        <div className="bg-white border-b border-gray-100 p-4 px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
              <MessageSquare size={20} />
            </div>
            <div>
              <h1 className="font-bold text-gray-800 text-lg">AI Knowledge Assistant</h1>
              <div className="flex items-center gap-1.5 text-xs text-green-500 font-medium">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                Online
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-gray-400">
            <button className="p-2 hover:bg-gray-50 rounded-xl transition-colors"><Layout size={20} /></button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          <ChatPanel
            messages={messages}
            addMessage={addMessage}
            selectedChatId={selectedChatId}
            userId={user?.id}
            userName={user?.name}
          />
        </div>
      </div>
    </div>
  );
}
