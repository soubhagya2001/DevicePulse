import React, { useState, useRef, useEffect } from 'react';
import ChatPanel from '../components/RagComponents/ChatPanel';
import Sidebar from '../components/RagComponents/SideBar';

export default function RagChatPage() {
  const [messages, setMessages] = useState([]);
  const chatEndRef = useRef(null);

  const addMessage = (msg) => setMessages((prev) => [...prev, msg]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex h-full">
      {/* Chat panel */}
      <div
        className="flex-1 flex flex-col bg-gray-50 border-r border-gray-300 overflow-hidden"
        style={{ height: '100%' }}
      >
        <ChatPanel messages={messages} addMessage={addMessage} chatEndRef={chatEndRef} />
      </div>

      {/* Sidebar - moved to right */}
      <div
        className="w-64 bg-gray-800 text-white flex-shrink-0 overflow-y-auto"
        style={{ height: '100%' }}
      >
        <Sidebar />
      </div>
    </div>
  );
}
