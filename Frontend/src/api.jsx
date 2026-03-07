
const API = 'http://localhost:3000/api';

//RAG
export async function addRagUrl(url, ragChatKey) {
  const res = await fetch(`${API}/rag/addRagUrl`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, ragChatKey }),
  });

  if (!res.ok) {
    throw new Error(`Failed to load url: ${res.status}`);
  }

  try {
    return await res.json();
  } catch (err) {
    const raw = await res.text();
    console.error(err);
    console.error('Invalid JSON from backend:', raw);
    throw new Error('Backend did not return valid JSON');
  }
}


export async function createNewRagChat(chatName, userId, userKey) {
  const res = await fetch(`${API}/rag/chats/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      chatName: chatName,
      userId: userId,
      insertedBy: userKey,
    }),
  });

  if (!res.ok) {
    throw new Error(`Failed to create new Rag Chat: ${res.status}`);
  }

  return res.json();
}

export async function getActiveRagChats(userId) {
  const res = await fetch(`${API}/rag/chats/${userId}`);
  return res.json();
}

export async function deletRagChat(ragChatKey) {
  try {
    const res = await fetch(`${API}/rag/chats/${ragChatKey}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!res.ok) throw new Error('Failed to delete Rag Chat');
    return await res.json();
  } catch (err) {
    console.error('❌ Error deleting rag chat:', err);
    throw err;
  }
}


export async function updateRagChatDetails(ragChatKey, chatName, modifiedBy) {
  const res = await fetch(`${API}/rag/chats/${ragChatKey}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      newChatName: chatName,
      modifiedBy: modifiedBy,
    }),
  });

  if (!res.ok) {
    throw new Error(`Failed to create new Rag Chat: ${res.status}`);
  }

  return res.json();
}


export async function askRag(query, userId, selectedChatId, userName) {
  const res = await fetch(`${API}/rag/ask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      question: query,
      userId: userId,
      selectedChatId: selectedChatId,
      userName: userName
    }),
  });

  if (!res.ok) {
    throw new Error(`Failed to load url: ${res.status}`);
  }

  return res.json();
}

//fetch rag docs 
export async function getRagDocumentInfo(ragChatKey) {
  const res = await fetch(`${API}/rag/chats/ragDocumentInfo/${ragChatKey}`);
  return res.json();
}

//fetch user and chat list based chat messages 
export async function getChatMessagesbyUserKeyAndChatListkey(userKey, chatListKey) {
  const res = await fetch(`${API}/rag/chats/fetchChatMessages/${userKey}/${chatListKey}`);
  return res.json();
}

//Tags
export async function fetchTags() {
  const res = await fetch(`${API}/tags/getAllTags`);
  return res.json();
}

//chart
export async function fetchChart() {
  const res = await fetch(`${API}/chart/`);
  return res.json();
}

export async function fetchLiveGraph(userId) {
  const res = await fetch(`${API}/chart/fetchLiveGraphs/${userId}`)
  return res.json()
}

export async function fetchGraphGenerationChats(userId) {
  const res = await fetch(`${API}/chart/graphs/${userId}`);
  return res.json();
}

export const createChartConfig = async (query, selectedTags, userName, userId) => {
  const res = await fetch(`${API}/chart/graphs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: query,   // e.g. "bar" | "line" | "pie"
      tags: selectedTags, // array of tags
      userName: userName,
      userId: userId
    }),
  });

  if (!res.ok) {
    throw new Error(`Failed to create chart: ${res.status}`);
  }

  return res.json();
};

// api.js
export async function deleteChart(id) {
  try {
    const res = await fetch(`${API}/chart/delete/${id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) throw new Error("Failed to delete chart");
    return await res.json();
  } catch (err) {
    console.error("❌ Error deleting chart:", err);
    throw err;
  }
}




//Brokers
export async function fetchBrokerTypes() {
  const res = await fetch(`${API}/mqtt/broker-types`);
  return res.json();
}

export async function connectToBroker(payload) {
  return fetch(`${API}/mqtt/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(res => res.json());
}

export async function getUserBrokers(userId) {
  const res = await fetch(`${API}/mqtt/brokers/${userId}`);
  return res.json();
}

export async function deleteBrokerConnection(connectionId) {
  const res = await fetch(`${API}/mqtt/broker/${connectionId}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function getMqttBrokerDetail(id) {
  const res = await fetch(`${API}/mqtt/broker-detail/${id}`);
  return res.json();
}

//Modbus
export async function getModbusBrokerTypes() {
  const res = await fetch(`${API}/modbus/broker-types`);
  return res.json();
}

export async function connectToModbus(payload) {
  return fetch(`${API}/modbus/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(res => res.json());
}

export async function getUserModbusBrokers(userId) {
  const res = await fetch(`${API}/modbus/brokers/${userId}`);
  return res.json();
}

export async function deleteModbusConnection(connectionId) {
  const res = await fetch(`${API}/modbus/broker/${connectionId}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function getModbusBrokerDetail(id) {
  const res = await fetch(`${API}/modbus/get-detail/${id}`);
  return res.json();
}

//Alerts
export async function createAlert(payload) {
  return fetch(`${API}/alerts/rules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(res => res.json());
}

export async function getUserAlerts(userId) {
  const res = await fetch(`${API}/alerts/rules/${userId}`);
  return res.json();
}

export async function deleteAlert(alertId) {
  const res = await fetch(`${API}/alerts/rules/${alertId}`, {
    method: 'DELETE',
  });
  return res.json();
}

export async function updateAlert(payload) {
  return fetch(`${API}/alerts/rules`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(res => res.json());
}

export async function getAlertById(id) {
  const res = await fetch(`${API}/alerts/rules/single/${id}`);
  return res.json();
}

// AR Mappings
export async function createArMapping(payload) {
  return fetch(`${API}/ar/mappings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then(res => res.json());
}

export async function getArMappings(userId) {
  const res = await fetch(`${API}/ar/mappings/${userId}`);
  return res.json();
}

export async function updateArMapping(id, updates) {
  const res = await fetch(`${API}/ar/mappings/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  return res.json();
}

export async function deleteArMapping(id) {
  const res = await fetch(`${API}/ar/mappings/${id}`, {
    method: 'DELETE',
  });
  return res.json();
}

//Users
export async function registerUser(formData) {
  return fetch(`${API}/users/register`, {
    method: 'POST',
    body: formData,
  }).then((res) => res.json());
}

export async function loginUser(formData) {
  try {
    console.log(formData)
    const res = await fetch(`${API}/users/login`, {
      method: 'POST',
      body: formData,
    });


    const contentType = res.headers.get("content-type");
    let data = null;

    if (contentType && contentType.includes("application/json")) {
      data = await res.json();
    } else {
      const text = await res.text();
      console.error("❌ Not JSON:", text);
      throw new Error("Server did not return JSON");
    }

    if (!res.ok) {
      console.error("❌ Server responded with error:", data);
      throw new Error(data?.message || "Login failed");
    }

    console.log("✅ Parsed Response:", data);
    return data;
  } catch (error) {
    console.error("🔥 loginUser() failed:", error.message);
    throw error;
  }
}




// Historical Data
export async function fetchHistoricalData(filters = {}) {
  const query = new URLSearchParams(filters).toString();
  const res = await fetch(`${API}/history/data?${query}`);
  return res.json();
}

export async function fetchHistoricalDevices() {
  const res = await fetch(`${API}/history/devices`);
  return res.json();
}
