import React, { useEffect, useRef, useState } from 'react';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import { getChatMessagesbyUserKeyAndChatListkey, getRagDocumentInfo } from '../../api';
import Loader from '../Loader';

export default function ChatPanel({ selectedChatId, userId, userName }) {
  const scrollRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isMessagesLoading, setIsMessagesLoading] = useState(false);
  const [urlAdded, setUrlAdded] = useState(null); // ✅ added here

  // Fetch old messages when a chat is selected
  useEffect(() => {
    async function fetchOldMessages() {
      if (!selectedChatId || !userId) return;

      setIsMessagesLoading(true);
      try {
        const data = await getChatMessagesbyUserKeyAndChatListkey(userId, selectedChatId);

        const formattedMessages = data.flatMap((msg) => [
          {
            sender: 'user',
            text: msg.user_message,
            time: new Date(msg.dateofinsertion).toLocaleTimeString(),
          },
          {
            sender: 'ai',
            text: msg.ai_message,
            time: new Date(msg.dateofinsertion).toLocaleTimeString(),
            isMarkdown: true,
          },
        ]);

        setMessages(formattedMessages);
      } catch (err) {
        console.error('❌ Failed to fetch chat messages:', err);
      } finally {
        setIsMessagesLoading(false);
      }
    }

    fetchOldMessages();
  }, [selectedChatId, userId]);

  // ✅ Fetch RAG document info (for preloaded URL)
  useEffect(() => {
    async function fetchDocumentInfo() {
      if (!selectedChatId) return;

      try {
        const docs = await getRagDocumentInfo(selectedChatId);
        if (docs && docs.length > 0 && docs[0].isactive && docs[0].link_url) {
          setUrlAdded(docs[0].link_url);
        } else {
          setUrlAdded(null);
        }
      } catch (err) {
        console.error('❌ Failed to fetch rag document info:', err);
      }
    }

    fetchDocumentInfo();
  }, [selectedChatId]);

  // Scroll to bottom when messages or processing state change
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isProcessing]);

  const addMessage = (msg) => {
    setMessages((prev) => [...prev, msg]);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat history */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-white">
        {isMessagesLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader message="Fetching conversation..." />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">No messages yet...</div>
        ) : (
          messages.map((msg, idx) => <ChatMessage key={idx} message={msg} />)
        )}

        {/* AI loader for sending message */}
        {isProcessing && (
          <div className="flex justify-center py-4">
            <Loader message="AI is thinking..." />
          </div>
        )}
      </div>

      {/* Chat input */}
      <div className="flex-shrink-0 p-4 border-t border-gray-300 bg-gray-100">
        <ChatInput
          addMessage={addMessage}
          isProcessing={isProcessing}
          setIsProcessing={setIsProcessing}
          selectedChatId={selectedChatId}
          userId={userId}
          userName={userName}
          urlAdded={urlAdded} // ✅ pass url state
          setUrlAdded={setUrlAdded} // ✅ allow ChatInput to update it
        />
      </div>
    </div>
  );
}
