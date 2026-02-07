import React, { useEffect, useState } from "react";
import { fetchTags, fetchChart, fetchLiveGraph, fetchGraphGenerationChats } from "../api";
import wsClient from "../utils/wsClient";
import TagSelector from "../components/TagSelector";
import ChatPanel from "../components/ChatPanel";
import ChartCard from "../components/ChartCard";
import { createChartConfig, deleteChart } from "../api";
import { useAuth } from "../context/AuthContext";

export default function ChartPage() {
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [allCharts, setAllCharts] = useState([]);
  const [subscribedTags, setSubscribedTags] = useState(new Set());
  const [isAiThinking, setIsAiThinking] = useState(false);

  const { user } = useAuth();

  useEffect(() => {
    const loadChats = async () => {
      if (!user?.id) return;
      try {
        const chats = await fetchGraphGenerationChats(user.id);

        // sort by chat_key ascending
        const sorted = chats.sort((a, b) => a.chat_key - b.chat_key);

        // map DB rows → UI messages
        const formatted = [];
        sorted.forEach(chat => {
          // always push the user message
          formatted.push({
            sender: "user",
            text: chat.user_message,
            tags: [], // TODO: populate if stored in DB
          });

          // always push AI response, with fallback text
          formatted.push({
            sender: "ai",
            text:
              chat.ai_response && chat.ai_response.trim() !== ""
                ? chat.ai_response
                : "No message from AI",
          });
        });

        setMessages(formatted);
      } catch (err) {
        console.error("❌ Failed to fetch chats:", err);
      }
    };

    loadChats();
  }, [user?.id]);


  // init
  useEffect(() => {
    fetchTags().then(setTags).catch(console.error);
    wsClient.connect();

    wsClient.onTagUpdate((tag, value) => {
      setAllCharts((prevCharts) =>
        prevCharts.map((chart) => {
          // Case-insensitive tag matching
          const matchedTag = chart.config.tags.find(
            (t) => t.toLowerCase() === tag.toLowerCase()
          );

          if (matchedTag) {
            const now = new Date();
            const timestamp = now.toLocaleTimeString("en-US", { hour12: false });
            const lastPoint = chart.data[chart.data.length - 1];

            const numericValue = Number(value);
            // If it's not a number, use the raw value (for string-based charts like pie labels)
            const finalValue = isNaN(numericValue) ? value : numericValue;

            let newData;
            if (lastPoint && lastPoint.name === timestamp) {
              newData = [
                ...chart.data.slice(0, -1),
                { ...lastPoint, [matchedTag]: finalValue },
              ];
            } else {
              newData = [
                ...chart.data.slice(-19),
                { name: timestamp, [matchedTag]: finalValue },
              ];
            }
            return { ...chart, data: newData };
          }
          return chart;
        })
      );
    });
  }, []);

  useEffect(() => {
    const fetchUserGraphs = async () => {
      if (user && user.id) {
        try {
          const graphs = await fetchLiveGraph(user.id);
          if (Array.isArray(graphs)) {
            setAllCharts(
              graphs.map((graph) => ({
                id: graph.livegraphkey,
                config: {
                  graphType: graph.graph_type,
                  tags: graph.tags,
                  title: graph.title,
                  showMinMax: graph.showminmax,
                  minValue: graph.minvalue,
                  maxValue: graph.maxvalue
                },
                data: [],
              }))
            );
            graphs.forEach((graph) => {
              graph.tags.forEach((tag) => {
                if (!subscribedTags.has(tag)) {
                  wsClient.subscribe(tag);
                  setSubscribedTags((prev) => new Set([...prev, tag]));
                }
              });
            });
          } else {
            console.error("Fetched data is not an array:", graphs);
          }
        } catch (error) {
          console.error("Error fetching live graphs:", error);
        }
      }
    };
    fetchUserGraphs();
  }, [user, subscribedTags]);

  const _handleGenerateGraph = async () => {
    try {
      const config = await fetchChart();
      console.log(`Config in handle generate graph : `, config);
      const newChart = { id: config?.id || Date.now(), config, data: [] };
      setAllCharts((prev) => [...prev, newChart]);
      config.tags.forEach((tag) => {
        if (!subscribedTags.has(tag)) {
          wsClient.subscribe(tag);
          setSubscribedTags((prev) => new Set([...prev, tag]));
        }
      });
    } catch (err) {
      console.error("Error generating graph:", err);
    }
  };

  const toggleTag = (tag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const sendMessage = async () => {
    if (!input.trim() || selectedTags.length === 0) return;
    setMessages((prev) => [...prev, { text: input, sender: "user", tags: selectedTags }]);
    setIsAiThinking(true);
    try {
      const config = await createChartConfig(input, selectedTags, user?.name, user?.id);
      console.log("📊 Config from AI:", JSON.stringify(config));
      setIsAiThinking(false);
      setMessages((prev) => [...prev, { text: config?.msg || "Chart created!", sender: "ai" }]);
      const newChart = { id: config?.id || Date.now(), config, data: [] };
      setAllCharts((prev) => [...prev, newChart]);
      config.tags.forEach((tag) => {
        if (!subscribedTags.has(tag)) {
          wsClient.subscribe(tag);
          setSubscribedTags((prev) => new Set([...prev, tag]));
        }
      });
    } catch (err) {
      console.error("Error creating chart:", err);
      setIsAiThinking(false);
      setMessages((prev) => [...prev, { text: "❌ Failed to create chart", sender: "ai" }]);
    }
    setInput("");
  };

  const handleReselectTags = (tags) => {
    setSelectedTags(tags);
  };

  const clearAllTags = () => {
    setSelectedTags([]);
  };

  return (
    <div className="flex h-full bg-gray-100">
      <TagSelector
        tags={tags}
        selectedTags={selectedTags}
        toggleTag={toggleTag}
        clearAll={clearAllTags}
      />
      <div className="flex-1 flex flex-col items-center">
        {/* Chart container with explicit height calculation */}
        <div className="w-full flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100">
          {allCharts.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-gray-400">No chart yet, click Generate</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
              {allCharts.map((chart) => (
                <ChartCard
                  key={chart.id}
                  chart={chart}
                  onDelete={async (id) => {
                    try {
                      await deleteChart(id);
                      setAllCharts((prev) => prev.filter((c) => c.id !== id));
                    } catch (err) {
                      console.error("❌ Delete failed:", err);
                      alert("Failed to delete chart");
                    }
                  }}
                />
              ))}
            </div>
          )}
        </div>
        {/* Generate button */}
        {/* <div className="p-4">
          <button
            onClick={handleGenerateGraph}
            className="px-6 py-2 bg-green-500 text-white font-semibold rounded-lg shadow hover:bg-green-600"
          >
            Generate Graph
          </button>
        </div> */}
      </div>
      {selectedTags.length > 0 && (
        <ChatPanel
          messages={messages}
          input={input}
          setInput={setInput}
          sendMessage={sendMessage}
          selectedTags={selectedTags}
          onReselectTags={handleReselectTags}
          isAiThinking={isAiThinking}
        />

      )}
    </div>
  );
}