import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../api';
import original from '../assets/logo/original.png';
import { useAuth } from '../context/AuthContext';
import Lottie from "lottie-react";
import loginAnimation from '../assets/animations/login.json';


const Login = () => {
  const [useFaceLogin, setUseFaceLogin] = useState(true);
  const [imageBlob, setImageBlob] = useState(null);
  const [captured, setCaptured] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const navigate = useNavigate();
  const { login } = useAuth();

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;
    } catch (err) {
      console.error("Camera access error:", err);
    }
  };

  useEffect(() => {
    if (useFaceLogin) startCamera();
    return () => stopCamera();
  }, [useFaceLogin]);

  const captureImage = () => {
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      setImageBlob(blob);
      setCapturedUrl(URL.createObjectURL(blob));
      setCaptured(true);
    }, 'image/jpeg');
  };

  const retakeImage = () => {
    setCaptured(false);
    setCapturedUrl(null);
    setImageBlob(null);
    startCamera();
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
        stopCamera();
        navigate('/home');
      } else {
        alert(res?.message || "Invalid login response.");
      }
    } catch (error) {
      alert("Something went wrong. Try again.");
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
        navigate('/home');
      } else {
        alert("Unknown user detected, Please re-verify." || res?.message );
      }
    } catch (error) {
      alert("Login failed.");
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
      <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover border-4 border-dashed border-gray-500" />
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
      onClick={captured ? retakeImage : captureImage}
      className={`absolute bottom-8 left-1/2 transform -translate-x-1/2 ${captured ? "bg-yellow-500 hover:bg-yellow-600" : "bg-indigo-600 hover:bg-indigo-700"} text-white px-6 py-2 rounded`}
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
