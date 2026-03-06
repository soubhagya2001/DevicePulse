import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../api';
import original from '../assets/logo/original.png';
import { useAuth } from '../context/AuthContext';
import Lottie from "lottie-react";
import loginAnimation from '../assets/animations/login.json';
import FaceCamera from '../components/FaceCamera';

const Login = () => {
  const [useFaceLogin, setUseFaceLogin] = useState(true);
  const [imageBlob, setImageBlob] = useState(null);
  const [captured, setCaptured] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [peopleCount, setPeopleCount] = useState(0);

  const faceCameraRef = useRef(null);
  const navigate = useNavigate();
  const { login } = useAuth();

  const captureImage = async () => {
    if (faceCameraRef.current) {
      const result = await faceCameraRef.current.capture();
      if (result) {
        setImageBlob(result.blob);
        setCapturedUrl(result.url);
        setCaptured(true);
        faceCameraRef.current.stop();
      }
    }
  };

  const retakeImage = () => {
    setCaptured(false);
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl(null);
    setImageBlob(null);
  };

  const handleFaceLogin = async (e) => {
    e.preventDefault();
    if (!imageBlob) return alert("Please capture your face first.");
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('image', imageBlob, 'snapshot.jpg');

      const res = await loginUser(formData);
      if (res?.matchedUser?.id) {
        login(res.matchedUser);
        if (faceCameraRef.current) faceCameraRef.current.stop();
        navigate('/home');
      } else {
        alert(res?.message || "Invalid login response.");
      }
    } catch (error) {
      alert("Something went wrong. Try again.");
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUsernameLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('username', username);
      formData.append('password', password);

      const res = await loginUser(formData);
      if (res?.matchedUser?.id) {
        login(res.matchedUser);
        if (faceCameraRef.current) faceCameraRef.current.stop();
        navigate('/home');
      } else {
        alert(res?.message ?? "Unknown user detected, Please re-verify.");
      }
    } catch (error) {
      alert("Login failed.");
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen flex overflow-hidden relative">
      {loading && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center z-50">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-white mb-4"></div>
          <div className="text-white text-lg">Processing... Please wait</div>
        </div>
      )}

      {/* Left Side */}
      <div className="w-1/2 h-full bg-gray-900 relative flex items-center justify-center">
        {useFaceLogin ? (
          !captured ? (
            <FaceCamera
              ref={faceCameraRef}
              onPeopleCountChange={setPeopleCount}
            />
          ) : (
            <img src={capturedUrl} alt="Captured" className="w-full h-full object-cover border-4 border-dashed border-gray-500" />
          )
        ) : (
          <Lottie
            animationData={loginAnimation}
            loop
            autoplay
            className="w-full h-full object-cover"
          />

        )}

        {useFaceLogin && (
          <button
            type="button"
            disabled={!captured && peopleCount !== 1}
            onClick={captured ? retakeImage : captureImage}
            className={`absolute bottom-8 left-1/2 transform -translate-x-1/2 ${captured
              ? "bg-yellow-500 hover:bg-yellow-600"
              : (peopleCount === 1 ? "bg-indigo-600 hover:bg-indigo-700" : "bg-gray-500 cursor-not-allowed")
              } text-white px-6 py-2 rounded transition-colors duration-200 z-20`}
          >
            {captured ? "Retake" : "Capture Face"}
          </button>
        )}
      </div>


      <div className="w-1/2 h-full bg-gray-100 flex items-center justify-center">
        <div className="bg-white shadow-xl rounded-lg p-10 w-full max-w-md">
          <div className="flex justify-center mb-4">
            <img src={original} alt="App Logo" className="h-36" />
          </div>
          <h2 className="text-3xl mb-6 font-bold text-center text-gray-800">Welcome Back</h2>

          <div className="mb-6 text-center">
            <button
              className={`px-4 py-2 mx-2 rounded ${useFaceLogin ? 'bg-blue-600 text-white' : 'bg-gray-300'}`}
              onClick={() => setUseFaceLogin(true)}
            >
              Face Login
            </button>
            <button
              className={`px-4 py-2 mx-2 rounded ${!useFaceLogin ? 'bg-blue-600 text-white' : 'bg-gray-300'}`}
              onClick={() => setUseFaceLogin(false)}
            >
              Username Login
            </button>
          </div>

          {useFaceLogin ? (
            <form onSubmit={handleFaceLogin} className="space-y-4">
              <button type="submit" className="w-full bg-green-600 text-white px-6 py-3 rounded hover:bg-green-700">
                Login with Face
              </button>
            </form>
          ) : (
            <form onSubmit={handleUsernameLogin} className="space-y-4">
              <input
                type="text"
                className="w-full px-4 py-2 border rounded"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <input
                type="password"
                className="w-full px-4 py-2 border rounded"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button type="submit" className="w-full bg-green-600 text-white px-6 py-3 rounded hover:bg-green-700">
                Login with Credentials
              </button>
            </form>
          )}

          <p className="text-center mt-6 text-sm text-gray-600">
            Don't have an account? <Link to="/signup" className="text-blue-500 font-medium">Sign up</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
