import React, { useEffect, useState } from "react";
import { fetchTags, fetchChart } from "../api";
import wsClient from "../utils/wsClient";
import ChartRenderer from "../components/ChartRenderer";
import TagSelector from "../components/TagSelector";
import ChatPanel from "../components/ChatPanel";
import ChartCard from "../components/ChartCard";

export default function ChartPage() {
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [allCharts, setAllCharts] = useState([]); 
  const [subscribedTags, setSubscribedTags] = useState(new Set());

  // init
  useEffect(() => {
    fetchTags().then(setTags).catch(console.error);
    wsClient.connect();

    wsClient.onTagUpdate((tag, value) => {
      setAllCharts(prevCharts =>
        prevCharts.map(chart => {
          if (chart.config.tags.includes(tag)) {
            return {
              ...chart,
              data: [
                ...chart.data.slice(-20),
                { name: new Date().toLocaleTimeString(), [tag]: Number(value) }
              ]
            };
          }
          return chart;
        })
      );
    });
  }, []);

  const handleGenerateGraph = async () => {
    try {
      const config = await fetchChart();
      console.log("📊 Config from API:", config);

      const newChart = { id: Date.now(), config, data: [] };
      setAllCharts(prev => [...prev, newChart]);

      config.tags.forEach(tag => {
        if (!subscribedTags.has(tag)) {
          wsClient.subscribe(tag);
          setSubscribedTags(prev => new Set([...prev, tag]));
        }
      });
    } catch (err) {
      console.error("Error generating graph:", err);
    }
  };

  const toggleTag = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const sendMessage = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { text: input, sender: "user" }]);
    setInput("");
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <TagSelector tags={tags} selectedTags={selectedTags} toggleTag={toggleTag} />

      <div className="flex-1 flex flex-col items-center justify-center">
        {allCharts.length === 0 ? (
          <p className="text-gray-400">No chart yet, click Generate</p>
        ) : (
          <div className="overflow-y-auto p-4 w-full max-h-full scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {allCharts.map(chart => (
                <ChartCard
                  key={chart.id}
                  chart={chart}
                  onDelete={(id) =>
                    setAllCharts(prev => prev.filter(c => c.id !== id))
                  }
                />
              ))}
            </div>
          </div>
        )}

        {/* Button below */}
        <button
          onClick={handleGenerateGraph}
          className="mt-6 px-6 py-2 bg-green-500 text-white font-semibold rounded-lg shadow hover:bg-green-600"
        >
          Generate Graph
        </button>
      </div>

      <ChatPanel
        messages={messages}
        input={input}
        setInput={setInput}
        sendMessage={sendMessage}
      />
    </div>
  );
}