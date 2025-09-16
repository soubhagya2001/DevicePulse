import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { fetchBrokerTypes, connectToBroker, getUserBrokers,deleteBrokerConnection  } from '../api'; // import API functions
import { useAuth } from '../context/AuthContext';
import { Trash } from 'lucide-react';

const ConnectMQTT = () => {
  const { user } = useAuth();
  const [brokerTypes, setBrokerTypes] = useState([]);
  const [formData, setFormData] = useState({
    brokerType: '',
    brokerUrl: '',
    topics: '',
    clientId: '',
  });
  const [brokers, setBrokers] = useState([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    loadBrokerTypes();
    fetchUserBrokers();
  }, []);

  const loadBrokerTypes = async () => {
    const types = await fetchBrokerTypes();
    setBrokerTypes(types);
  };

  const handleDelete = async (id) => {
    try {
      await deleteBrokerConnection(id);
      fetchUserBrokers(); // Refresh list
    } catch (err) {
      console.error("Delete failed", err);
    }
  };
  

  const fetchUserBrokers = async () => {
    const data = await getUserBrokers(user.id);
    console.log(data)
    setBrokers(data);
  };

  const handleChange = e => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleConnect = async e => {
    e.preventDefault();
    setStatus('Connecting...');
    try {
      const payload = {
        ...formData,
        userId:user.id,
        topics: formData.topics.split(',').map(t => t.trim())
      };

      const res = await connectToBroker(payload);
      console.log(res);

      if (res.error) throw new Error(res.error);
      setStatus('Connected & Saved!');
      fetchUserBrokers();
    } catch (err) {
      setStatus(err.message || 'Failed to connect');
    }
  };

  return (
    <Layout>
      <div className="p-8 max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold mb-4">Connect to MQTT Broker</h2>
        <form onSubmit={handleConnect} className="grid gap-4 bg-white p-6 rounded shadow">
          <select
            name="brokerType"
            value={formData.brokerType}
            onChange={handleChange}
            required
            className="p-2 border rounded"
          >
            <option value="">Select Broker Type</option>
            {brokerTypes.map(type => (
            
              <option key={type.id} value={type.id}>{type.name}</option>
            ))}
          </select>
          <input
            type="text"
            name="brokerUrl"
            placeholder="Broker URL"
            value={formData.brokerUrl}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
          <input
            type="text"
            name="clientId"
            placeholder="Client ID"
            value={formData.clientId}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
          <input
            type="text"
            name="topics"
            placeholder="Topics (comma separated)"
            value={formData.topics}
            onChange={handleChange}
            className="p-2 border rounded"
            required
          />
          <button className="bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700">
            Connect & Save
          </button>
          {status && <p className="text-sm text-gray-700">{status}</p>}
        </form>

        <div className="mt-8">
          <h3 className="text-xl font-semibold mb-2">Your Connected Brokers</h3>
          <div className="grid grid-cols-2 gap-4">
            {brokers.map(b => (
             <div className="border p-4 rounded shadow-sm bg-gray-50 relative">
             <p><strong>Type:</strong> {b.broker_name}</p>
             <p><strong>URL:</strong> {b.host}</p>
             <p><strong>Port:</strong> {b.port}</p>
             <p><strong>Topics:</strong> {b.topics}</p>
             <button
                onClick={() => handleDelete(b.id)}
                title="Delete Broker"
                className="absolute top-2 right-2 text-red-600 hover:text-red-800 p-1"
              >
                <Trash className="w-5 h-5" />
              </button>
           </div>
           
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default ConnectMQTT;
