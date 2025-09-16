import React from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user } = useAuth();

  return (
    <Layout>
      <h1 className="text-2xl font-bold">Welcome, {user?.name || 'Guest'}!</h1>
      <p className="text-gray-600 mt-2">This is your dashboard.</p>
    </Layout>
  );
};

export default Home;
