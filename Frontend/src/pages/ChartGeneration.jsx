import React, { useEffect, useState } from "react";
import { fetchTags, fetchChart, fetchLiveGraph, fetchGraphGenerationChats, createChartConfig, deleteChart, getUserBrokers, createAlert, getUserModbusBrokers } from "../api";
import wsClient from "../utils/wsClient";
import TagSelector from "../components/TagSelector";
import ChatPanel from "../components/ChatPanel";
import ChartCard from "../components/ChartCard";
import Toast from "../components/Toast";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";

export default function ChartPage() {
  const [tags, setTags] = useState({ default: [], mqtt: {} });
  const [selectedTags, setSelectedTags] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null); // 'default', 'mqtt', or broker name
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [allCharts, setAllCharts] = useState([]);
  const [subscribedTags, setSubscribedTags] = useState(new Set());
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isChartsLoading, setIsChartsLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  const { user } = useAuth();

  // ✅ Handle WebSocket tag updates and notifications
  useEffect(() => {
    if (!user?.id) return;

    const handleTagUpdate = (tag, value) => {
      // console.log(`[ChartPage] Received tag update: ${tag} = ${value}`);
      setAllCharts((prevCharts) =>
        prevCharts.map((chart) => {
          const matchedTag = chart.config.tags.find(
            (t) => t.toLowerCase() === tag?.toLowerCase()
          );

          if (matchedTag) {
            console.log(`[ChartPage] Match! Tag: ${tag} -> Chart: ${chart.config.title}`);
            const now = new Date();
            const timestamp = now.toLocaleTimeString("en-US", { hour12: false });
            const lastPoint = chart.data[chart.data.length - 1];

            // ✅ Use the xKey defined in config, or default to 'name'
            const xKey = chart.config.xKey || 'name';

            const numericValue = Number(value);
            const finalValue = isNaN(numericValue) ? value : numericValue;

            let newData;
            if (lastPoint && lastPoint[xKey] === timestamp) {
              newData = [
                ...chart.data.slice(0, -1),
                { ...lastPoint, [matchedTag]: finalValue },
              ];
            } else {
              newData = [
                ...chart.data.slice(-19),
                { [xKey]: timestamp, [matchedTag]: finalValue },
              ];
            }
            return { ...chart, data: newData };
          }
          return chart;
        })
      );
    };

    const handleWsMessage = (message) => {
      console.log(`[ChartPage] Received WS message:`, message);
      try {
        const data = JSON.parse(message);
        if (data.type === 'ALERT') {
          addToast({ ...data, id: crypto.randomUUID() });
        }
      } catch {
        // Not JSON or alert
      }
    };

    wsClient.onTagUpdate(handleTagUpdate);
    wsClient.onMessage(handleWsMessage);
    wsClient.connect();
    wsClient.identify(user.id);

    return () => {
      wsClient.offTagUpdate(handleTagUpdate);
      wsClient.offMessage(handleWsMessage);
    };
  }, [user?.id]);

  // ✅ Initial Load: Tags and History
  useEffect(() => {
    const init = async () => {
      if (!user?.id) return;

      // Load Chat History
      try {
        const chats = await fetchGraphGenerationChats(user.id);
        const sorted = chats.sort((a, b) => a.chat_key - b.chat_key);
        const formatted = [];
        sorted.forEach(chat => {
          formatted.push({ sender: "user", text: chat.user_message, tags: [] });
          formatted.push({
            sender: "ai",
            text: chat.ai_response && chat.ai_response.trim() !== "" ? chat.ai_response : "No message from AI",
          });
        });
        setMessages(formatted);
      } catch (err) {
        console.error("❌ Failed to fetch chats:", err);
      }

      // Load Tags
      try {
        const allTagsFromRedis = await fetchTags();
        let userMqttTags = [];
        let mqttGrouped = {};

        const mqttBrokers = await getUserBrokers(user.id);
        mqttBrokers.forEach(b => {
          const brokerTopics = Array.isArray(b.topics) ? b.topics : [b.topics];
          mqttGrouped[b.host || b.broker_name || `Broker ${b.id}`] = brokerTopics;
          userMqttTags.push(...brokerTopics);
        });

        const modbusConnections = await getUserModbusBrokers(user.id);
        modbusConnections.forEach(conn => {
          const regs = typeof conn.registers === 'string' ? JSON.parse(conn.registers) : conn.registers;
          const regNames = regs.map(r => r.name);
          mqttGrouped[`Modbus: ${conn.host}`] = regNames;
          userMqttTags.push(...regNames);
        });

        const tagKeys = Array.isArray(allTagsFromRedis) ? allTagsFromRedis : Object.keys(allTagsFromRedis || {});

        setTags({
          default: tagKeys.filter(tag => !userMqttTags.includes(tag)),
          mqtt: mqttGrouped
        });
      } catch (err) {
        console.error("❌ Failed to fetch tags:", err);
      }
    };

    init();
  }, [user?.id]);


  // ✅ Separate Effect for fetching Graphs to avoid loops
  useEffect(() => {
    const fetchUserGraphs = async () => {
      if (!user?.id) return;
      setIsChartsLoading(true);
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

          // Subscribe to all tags in fetched graphs
          graphs.forEach((graph) => {
            graph.tags.forEach((tag) => {
              wsClient.subscribe(tag);
              setSubscribedTags((prev) => new Set([...prev, tag]));
            });
          });
        }
      } catch (error) {
        console.error("Error fetching live graphs:", error);
      } finally {
        setIsChartsLoading(false);
      }
    };

    fetchUserGraphs();
  }, [user?.id]);



  const addToast = (toast) => {
    setToasts(prev => {
      const updated = [toast, ...prev]; // newest on top
      return updated.slice(0, 3);       // 🔥 keep only 3
    });
  };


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

  const toggleTag = (tag, type) => {
    if (selectedCategory && selectedCategory !== type) {
      alert(`⚠️ Tag Source Conflict\n\nYou are currently selecting tags from: ${selectedCategory.toUpperCase()}\n\nPlease finish selecting from this source or click "Clear Selection" to switch to: ${type.toUpperCase()}`);
      return;
    }

    setSelectedCategory(type);
    setSelectedTags((prev) => {
      const next = prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag];
      if (next.length === 0) setSelectedCategory(null);
      return next;
    });
  };

  const sendMessage = async () => {
    if (!input.trim() || selectedTags.length === 0) return;
    setMessages((prev) => [...prev, { text: input, sender: "user", tags: selectedTags }]);
    setIsAiThinking(true);
    setIsLoading(true); // 🔥 Show full screen loader
    try {
      const config = await createChartConfig(input, selectedTags, user?.name, user?.id);
      console.log("📊 Config from AI:", JSON.stringify(config));

      setMessages((prev) => [...prev, { text: config?.msg || "Action completed!", sender: "ai" }]);

      // Handle ALERT action
      if (config.action === 'ALERT') {
        await createAlert({
          userId: user?.id,
          name: config.title,
          condition: config.condition,
          notifyEmail: true,
          userName: user?.name
        });
        setToasts(prev => [...prev, {
          id: crypto.randomUUID(),
          type: 'SUCCESS',
          title: 'Alert Created',
          message: `Alert "${config.title}" is now active`
        }]);
      } else {
        // Handle CHART or value_viewer
        const newChart = { id: config?.id || Date.now(), config, data: [] };
        setAllCharts((prev) => [...prev, newChart]);
        config.tags.forEach((tag) => {
          if (!subscribedTags.has(tag)) {
            wsClient.subscribe(tag);
            setSubscribedTags((prev) => new Set([...prev, tag]));
          }
        });
      }
    } catch (err) {
      console.error("Error processing request:", err);
      setMessages((prev) => [...prev, { text: "❌ Failed to process request", sender: "ai" }]);
    } finally {
      setIsAiThinking(false);
      setIsLoading(false); // 🔥 Hide full screen loader
      setInput("");
    }
  };

  const handleReselectTags = (tags) => {
    setSelectedTags(tags);
  };

  const clearAllTags = () => {
    setSelectedTags([]);
    setSelectedCategory(null);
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
          {isChartsLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader message="Loading dashboard..." />
            </div>
          ) : allCharts.length === 0 ? (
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

      {/* Toast Notifications - Centered at Top */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4 pointer-events-none">
        <div className="relative group h-[160px]">
          {toasts.map((toast, index) => (
            <div
              key={toast.id}
              className={`
          absolute left-0 right-0 pointer-events-auto
          transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]

          ${index === 0 ? "translate-y-0 scale-100 z-[100]" : ""}
          ${index === 1 ? "translate-y-4 scale-95 z-[99]" : ""}
          ${index === 2 ? "translate-y-8 scale-90 z-[98]" : ""}

          group-hover:translate-y-[calc(var(--i)*120px)]
          group-hover:scale-100
        `}
              style={{
                "--i": index,
                animation: index === 0 ? "toastDrop 0.7s cubic-bezier(0.22,1,0.36,1)" : "none"
              }}
            >
              <Toast
                toast={toast}
                onClose={() =>
                  setToasts(prev => prev.filter(t => t.id !== toast.id))
                }
              />
            </div>
          ))}
        </div>
      </div>



      {/* 🔒 Full Screen Loader Overlay */}
      {isLoading && (
        <div className="fixed inset-0 z-[999] bg-black/40 backdrop-blur-sm flex items-center justify-center pointer-events-auto">
          <div className="bg-white p-8 rounded-2xl shadow-2xl scale-110">
            <Loader message="Generating your chart..." />
          </div>
        </div>
      )}
    </div>
  );
}