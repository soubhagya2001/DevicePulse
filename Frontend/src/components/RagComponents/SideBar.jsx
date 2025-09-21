import React, { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns'; // For formatting date-time

export default function Sidebar() {
  const [chats, setChats] = useState([
    { id: 1, name: 'Chat Session 1', time: '2 minutes ago' },
    { id: 2, name: 'Chat Session 2', time: '1 hour ago' },
    { id: 3, name: 'Chat Session 3', time: 'Yesterday' },
  ]);
  const [popupOpenId, setPopupOpenId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const popupRef = useRef(null);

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

  const handleNewChat = () => {
    const now = new Date();
    const shortDate = format(now, 'MM-dd HH:mm:ss'); // Unique short datetime
    const newChat = {
      id: Date.now(), // unique id
      name: `Chat ${shortDate}`,
      time: 'Just now',
    };
    setChats([newChat, ...chats]);
  };

  const handleEdit = (id) => {
    const newName = prompt('Enter new chat name:');
    if (newName) {
      setChats(chats.map((chat) => (chat.id === id ? { ...chat, name: newName } : chat)));
    }
    setPopupOpenId(null);
  };

  const handleDelete = (id) => {
    setChats(chats.filter((chat) => chat.id !== id));
    setPopupOpenId(null);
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
            className="relative p-3 border border-gray-700 rounded hover:bg-gray-700 transition-colors cursor-pointer flex justify-between items-center"
          >
            <div>
              <div className="text-sm font-medium text-white">{chat.name}</div>
              <div className="text-xs text-gray-400">{chat.time}</div>
            </div>

            {/* 3-dot menu */}
            <div className="relative">
              <button
                onClick={() => setPopupOpenId(popupOpenId === chat.id ? null : chat.id)}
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
                  <div className="border-t border-gray-600"></div> {/* Divider line */}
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
