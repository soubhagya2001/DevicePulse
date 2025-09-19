import React, { useEffect, useState } from "react";
import { fetchTags, fetchChart, fetchLiveGraph } from "../api";
import wsClient from "../utils/wsClient";
import TagSelector from "../components/TagSelector";
import ChatPanel from "../components/ChatPanel";
import ChartCard from "../components/ChartCard";
import { createChartConfig,deleteChart } from "../api";
import { useAuth } from "../context/AuthContext";

export default function ChartPage() {
  const [tags, setTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [allCharts, setAllCharts] = useState([]); 
  const [subscribedTags, setSubscribedTags] = useState(new Set());
  const [isAiThinking, setIsAiThinking] = useState(false);

  const {user} = useAuth();

  // init
  useEffect(() => {
    fetchTags().then(setTags).catch(console.error);
    wsClient.connect();

   // inside useEffect
   wsClient.onTagUpdate((tag, value) => {
    setAllCharts(prevCharts =>
      prevCharts.map(chart => {
        if (chart.config.tags.includes(tag)) {
          const now = new Date();
          const timestamp = now.toLocaleTimeString("en-US", { hour12: false }); // hh:mm:ss
          const lastPoint = chart.data[chart.data.length - 1];
  
          let newData;
          if (lastPoint && lastPoint.name === timestamp) {
            // 🟢 Merge into same second
            newData = [
              ...chart.data.slice(0, -1),
              { ...lastPoint, [tag]: Number(value) }
            ];
          } else {
            // 🟢 Add new row
            newData = [
              ...chart.data.slice(-19),
              { name: timestamp, [tag]: Number(value) }
            ];
          }
  
          // console.log("Chart data : ", newData)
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
  
          // Log the raw response to inspect its structure
          // console.log("📊 Live Graphs from DB:", graphs);
  
          // Check if the response is an array before proceeding
          if (Array.isArray(graphs)) {
            // Map graphs to the state format
            setAllCharts(graphs.map(graph => ({
              id: graph.livegraphkey,
              config: {
                graphType: graph.graph_type,
                tags: graph.tags,
                title: graph.title,
              },
              data: [], // Initially empty data, which can be populated later
            })));
  
            // Subscribe to tags of each fetched graph
            graphs.forEach(graph => {
              graph.tags.forEach(tag => {
                if (!subscribedTags.has(tag)) {
                  wsClient.subscribe(tag);
                  setSubscribedTags(prev => new Set([...prev, tag]));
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
  }, [user]);  // Only run when `user` or `subscribedTags` changes
  

  const handleGenerateGraph = async () => {
    try {
      const config = await fetchChart();

      console.log(`Config in handle generate graph : `, config);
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


const sendMessage = async () => {
  if (!input.trim() || selectedTags.length === 0) return;

  // add user message with tags
  setMessages(prev => [
    ...prev,
    { text: input, sender: "user", tags: selectedTags }
  ]);

  setIsAiThinking(true);

  try {
    const config = await createChartConfig(input, selectedTags,user?.name, user?.id);
    console.log("📊 Config from AI:", JSON.stringify(config));

    // remove loading + add AI response
    setIsAiThinking(false);
    setMessages(prev => [...prev, { text: "Chart created!", sender: "ai" }]);

    const newChart = { id: Date.now(), config, data: [] };
    setAllCharts(prev => [...prev, newChart]);

    // subscribe missing tags
    config.tags.forEach(tag => {
      if (!subscribedTags.has(tag)) {
        wsClient.subscribe(tag);
        setSubscribedTags(prev => new Set([...prev, tag]));
      }
    });
  } catch (err) {
    console.error("Error creating chart:", err);
    setIsAiThinking(false);
    setMessages(prev => [...prev, { text: "❌ Failed to create chart", sender: "ai" }]);
  }

  setInput("");
};

// 🔹 reselect tags when user clicks faded ones
const handleReselectTags = (tags) => {
  setSelectedTags(tags);
};

const clearAllTags = () => {
  setSelectedTags([]);
};

  return (
    <div className="flex h-screen bg-gray-100">
       <TagSelector 
      tags={tags} 
      selectedTags={selectedTags} 
      toggleTag={toggleTag} 
      clearAll={clearAllTags}   // ✅ Pass function
    />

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
                onDelete={async (id) => {
                  try {
                    await deleteChart(id);   // ⬅️ Call backend
                    setAllCharts(prev => prev.filter(c => c.id !== id)); // update UI
                  } catch (err) {
                    console.error("❌ Delete failed:", err);
                    alert("Failed to delete chart");
                  }
                }}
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

     {/* Only show chat if tags are selected */}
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