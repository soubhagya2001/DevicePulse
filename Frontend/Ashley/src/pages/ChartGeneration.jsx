import React, { useEffect, useState } from "react";
import { fetchTags, fetchChart } from "../api";
import wsClient from "../utils/wsClient";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid
} from "recharts";

export default function ChartPage() {
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [graphConfig, setGraphConfig] = useState(null);
  const [chartData, setChartData] = useState([]);

  // Fetch tags from backend
  useEffect(() => {
    fetchTags()
      .then((data) => setTags(data))
      .catch((err) => console.error("Error fetching tags:", err));

    // Subscribe to Variable1 to Variable2 by default
    const defaultTags = ["Variable1", "Variable2"];
    wsClient.connect();
    // defaultTags.forEach((tag) => {
    //   wsClient.subscribe(tag, (value) => {
    //     console.log(`${tag} : ${value}`);
    //   });
    // });
  }, []);

  useEffect(() => {
    if (!graphConfig) return;
  
    // subscribe to all tags from graphConfig
    graphConfig.tags.forEach((tag) => {
      wsClient.subscribe(tag, (value) => {
        setChartData((prev) => [
          ...prev.slice(-20), // keep last 20 points
          { name: new Date().toLocaleTimeString(), [tag]: Number(value) }
        ]);
      });
    });
  
    // cleanup: unsubscribe when graphConfig changes or component unmounts
    return () => {
      graphConfig.tags.forEach((tag) => {
        wsClient.unsubscribe(tag, () => {}); // 👈 if you want full cleanup, you can track callbacks
      });
    };
  }, [graphConfig]);
  

  // Toggle tag selection
  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Deselect all tags
  const deselectAll = () => {
    setSelectedTags([]);
  };

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { text: input, sender: "user" }]);
    setInput("");
  };

  // Call backend REST endpoint to generate graph
// Call backend REST endpoint to generate graph
const handleGenerateGraph = async () => {
  try {
    const config = await fetchChart();   // <-- make sure this is awaited
    setGraphConfig(config);
    setChartData([]);

    // Subscribe tags through WebSocket using wsClient
    config.tags.forEach(tag => {
      wsClient.subscribe(tag, (value) => {
        setChartData(prev => [
          ...prev.slice(-20), // keep last 20 points
          { name: new Date().toLocaleTimeString(), [tag]: Number(value) }
        ]);
      });
    });
  } catch (err) {
    console.error("Error generating graph:", err);
  }
};


  return (
    <div className="flex h-screen bg-gray-100">
      {/* Left panel (tags) */}
      <div className="w-[20%] bg-white shadow-md p-4 flex flex-col">
        <h2 className="text-lg font-semibold mb-4">Available Tags</h2>

        {/* Scrollable tag list */}
        <div className="flex-1 overflow-y-auto pr-1">
          <div className="flex flex-col gap-3">
            {tags.map((tag, idx) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <div
                  key={idx}
                  onClick={() => toggleTag(tag)}
                  className={`p-3 rounded-lg shadow-sm text-sm font-medium text-center cursor-pointer 
              ${
                isSelected
                  ? "bg-blue-500 text-white"
                  : "bg-blue-100 text-blue-800 hover:bg-blue-200"
              }`}
                >
                  {tag}
                </div>
              );
            })}
          </div>
        </div>

        {/* Fixed bottom button */}
        {selectedTags.length > 0 && (
          <button
            onClick={deselectAll}
            className="mt-4 w-full py-2 bg-red-500 text-white text-sm font-semibold rounded hover:bg-red-600"
          >
            Deselect All
          </button>
        )}
      </div>

      {/* Center panel (chart + button) */}
      <div className="w-[60%] flex flex-col items-center justify-center relative">
        {graphConfig ? (
          <div className="bg-white shadow-lg rounded-xl p-6">
            <h2 className="text-xl font-bold mb-4 text-center">
              {graphConfig.title}
            </h2>
            {graphConfig.graphType === "bar" && (
              <BarChart width={600} height={300} data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                {graphConfig.tags.map((tag, idx) => (
                  <Bar
                    key={tag}
                    dataKey={tag}
                    fill={
                      ["#8884d8", "#82ca9d", "#ff7300", "#ffc658", "#a4de6c"][
                        idx % 5
                      ]
                    }
                  />
                ))}
              </BarChart>
            )}
          </div>
        ) : (
          <p className="text-gray-400">Chart area will be displayed here</p>
        )}

        {/* Button at bottom center */}
        <div className="absolute bottom-6">
          <button
            onClick={handleGenerateGraph}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg shadow-md hover:bg-blue-700"
          >
            Generate Chart
          </button>
        </div>
      </div>

      {/* Right panel (chat) */}
      <div className="w-[20%] flex flex-col p-4 bg-white shadow-md">
        <h2 className="text-lg font-semibold mb-4">Chat with AI</h2>

        {/* Messages */}
        <div className="flex-1 bg-gray-50 rounded-lg p-4 shadow-inner overflow-y-auto mb-4">
          {messages.length === 0 ? (
            <p className="text-gray-400 text-sm">No messages yet...</p>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`mb-2 p-2 rounded-lg max-w-xs ${
                  msg.sender === "user"
                    ? "bg-blue-500 text-white self-end ml-auto"
                    : "bg-gray-200 text-gray-800 self-start"
                }`}
              >
                {msg.text}
              </div>
            ))
          )}
        </div>

        {/* Input box */}
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 p-2 rounded-lg border border-gray-300 resize-none focus:ring-2 focus:ring-blue-400 focus:outline-none"
            rows={1}
            style={{ maxHeight: "150px" }}
          />
          <button
            onClick={handleSend}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
