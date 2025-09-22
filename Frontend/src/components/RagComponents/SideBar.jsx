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
              ? format(new Date(chat.dateofinsertion), 'MM-dd HH:mm:ss')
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
  }, [user?.id]);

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
      const now = new Date();
      const chatName = `Chat ${format(now, 'MM-dd HH:mm:ss')}`;

      const newChat = await createNewRagChat(chatName, user?.id, user?.name);

      const chatTime = newChat.dateofinsertion
        ? format(new Date(newChat.dateofinsertion), 'MM-dd HH:mm:ss')
        : 'Just now';

      setChats((prevChats) => [
        {
          id: newChat.rag_chat_key,
          name: newChat.chatname,
          time: chatTime,
        },
        ...prevChats,
      ]);

      // Select the newly created chat
      setSelectedChatId(newChat.rag_chat_key);
    } catch (err) {
      console.error('❌ Error creating new chat:', err);
      alert('Failed to create new chat');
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
      alert('Failed to update chat name');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this chat?')) return;

    try {
      await deletRagChat(id);
      setChats((prevChats) => prevChats.filter((chat) => chat.id !== id));
      setPopupOpenId(null);

      // Reset selection if deleted chat was selected
      if (selectedChatId === id) {
        setSelectedChatId(chats.length ? chats[0]?.id : null);
      }
    } catch (err) {
      console.error('Error deleting chat:', err);
      alert('Failed to delete chat');
    }
  };

  return (
    <div className="space-y-4 h-full flex flex-col bg-gray-900 p-4">
      <div className="flex-shrink-0">
        <h3 className="text-lg font-semibold text-white mb-4">Chat History</h3>
        <button
          onClick={handleNewChat}
          className="w-full bg-green-500 text-white py-2 rounded-lg hover:bg-green-600 transition-colors"
        >
          + New Chat
        </button>
      </div>

      <div className="space-y-2 overflow-y-auto flex-1">
        {chats.map((chat) => (
          <div
            key={chat.id}
            onClick={() => setSelectedChatId(chat.id)}
            className={`relative p-3 border rounded cursor-pointer flex justify-between items-center transition-colors
              ${
                selectedChatId === chat.id
                  ? 'border-green-500'
                  : 'border-gray-700 hover:bg-gray-700'
              }
            `}
          >
            <div>
              <div className="text-sm font-medium text-white">{chat.name}</div>
              <div className="text-xs text-gray-400">{chat.time}</div>
            </div>

            {/* 3-dot menu */}
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation(); // Prevent selecting chat when clicking menu
                  setPopupOpenId(popupOpenId === chat.id ? null : chat.id);
                }}
                className="text-white text-xl"
              >
                ⋮
              </button>

              {popupOpenId === chat.id && (
                <div
                  ref={popupRef}
                  className="absolute right-0 mt-2 w-32 bg-gray-800 border border-gray-600 rounded shadow-lg z-10"
                >
                  <button
                    onClick={() => handleEdit(chat.id)}
                    className="block w-full text-left px-3 py-2 hover:bg-gray-700 text-white text-sm"
                  >
                    Edit Name
                  </button>
                  <div className="border-t border-gray-600"></div>
                  <button
                    onClick={() => handleDelete(chat.id)}
                    className="block w-full text-left px-3 py-2 hover:bg-gray-700 text-white text-sm"
                  >
                    Delete Chat
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
