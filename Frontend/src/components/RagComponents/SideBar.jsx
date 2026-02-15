import React, { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns';
import { createNewRagChat, getActiveRagChats, deletRagChat, updateRagChatDetails } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ selectedChatId, setSelectedChatId }) {
  const [chats, setChats] = useState([]);
  const [popupOpenId, setPopupOpenId] = useState(null);
  const popupRef = useRef(null);
  const { user } = useAuth();

  // Fetch active chats on mount and when userId changes
  useEffect(() => {
    async function fetchChats() {
      try {
        const data = await getActiveRagChats(user?.id);

        if (data && data.length > 0) {
          // ✅ Sort descending by rag_chat_key
          const sortedData = [...data].sort((a, b) => b.rag_chat_key - a.rag_chat_key);

          const formattedChats = sortedData.map((chat) => ({
            id: chat.rag_chat_key,
            name: chat.chatname,
            time: chat.dateofinsertion
              ? format(new Date(chat.dateofinsertion), 'MMM dd, HH:mm')
              : 'Unknown',
          }));

          setChats(formattedChats);

          // Optionally select first chat by default
          if (!selectedChatId) {
            setSelectedChatId(formattedChats[0].id);
          }
        } else {
          setChats([]);
        }
      } catch (err) {
        console.error('❌ Failed to load chats:', err);
      }
    }

    if (user?.id) {
      fetchChats();
    }
  }, [user?.id, selectedChatId, setSelectedChatId]);

  // Close popup on clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popupRef.current && !popupRef.current.contains(e.target)) {
        setPopupOpenId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNewChat = async () => {
    try {
      const chatName = `New Chat ${chats.length + 1}`;
      const newChat = await createNewRagChat(chatName, user?.id, user?.name);

      const chatTime = newChat.dateofinsertion
        ? format(new Date(newChat.dateofinsertion), 'MMM dd, HH:mm')
        : 'Just now';

      setChats((prevChats) => [
        {
          id: newChat.rag_chat_key,
          name: newChat.chatname,
          time: chatTime,
        },
        ...prevChats,
      ]);

      setSelectedChatId(newChat.rag_chat_key);
    } catch (err) {
      console.error('❌ Error creating new chat:', err);
    }
  };

  const handleEdit = async (id) => {
    const chatToEdit = chats.find((c) => c.id === id);
    if (!chatToEdit) return;

    const newName = prompt('Enter new chat name:', chatToEdit.name);
    if (!newName) return;

    try {
      const updatedChat = await updateRagChatDetails(id, newName, user?.id);
      setChats((prevChats) =>
        prevChats.map((chat) => (chat.id === id ? { ...chat, name: updatedChat.chatname } : chat))
      );
      setPopupOpenId(null);
    } catch (err) {
      console.error('Error updating chat name:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this chat?')) return;

    try {
      await deletRagChat(id);
      const updatedChats = chats.filter((chat) => chat.id !== id);
      setChats(updatedChats);
      setPopupOpenId(null);

      if (selectedChatId === id) {
        setSelectedChatId(updatedChats.length ? updatedChats[0]?.id : null);
      }
    } catch (err) {
      console.error('Error deleting chat:', err);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white p-4">
      <div className="mb-6">
        <button
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 bg-blue-50 text-blue-600 font-bold py-3 rounded-2xl hover:bg-blue-100 transition-all active:scale-95 border border-blue-100"
        >
          <span className="text-xl">+</span> New Conversation
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 opacity-30 grayscale">
            <div className="w-12 h-12 bg-gray-200 rounded-full mb-3"></div>
            <p className="text-sm font-medium">No history yet</p>
          </div>
        ) : (
          chats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => setSelectedChatId(chat.id)}
              className={`group relative p-4 rounded-2xl cursor-pointer transition-all border
                    ${selectedChatId === chat.id
                  ? 'bg-blue-50/50 border-blue-200 shadow-sm'
                  : 'border-transparent hover:bg-gray-50 hover:border-gray-100'
                }
                    `}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0 pr-2">
                  <div className={`text-sm font-bold truncate ${selectedChatId === chat.id ? 'text-blue-700' : 'text-gray-700'}`}>
                    {chat.name}
                  </div>
                  <div className="text-[10px] font-medium text-gray-400 mt-1 uppercase tracking-wider">{chat.time}</div>
                </div>

                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPopupOpenId(popupOpenId === chat.id ? null : chat.id);
                    }}
                    className={`p-1 rounded-lg transition-colors opacity-0 group-hover:opacity-100 ${popupOpenId === chat.id ? 'opacity-100 bg-gray-100' : 'hover:bg-gray-100'}`}
                  >
                    <div className="flex gap-0.5">
                      <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                      <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                      <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                    </div>
                  </button>

                  {popupOpenId === chat.id && (
                    <div
                      ref={popupRef}
                      className="absolute right-0 mt-2 w-36 bg-white border border-gray-100 rounded-2xl shadow-xl z-20 py-1 overflow-hidden"
                    >
                      <button
                        onClick={() => handleEdit(chat.id)}
                        className="block w-full text-left px-4 py-2 hover:bg-blue-50 text-gray-700 text-xs font-semibold"
                      >
                        Rename
                      </button>
                      <button
                        onClick={() => handleDelete(chat.id)}
                        className="block w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 text-xs font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
