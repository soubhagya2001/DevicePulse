import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerUser } from '../api';
import original from '../assets/logo/original.png';
import { useAuth } from '../context/AuthContext'; // ✅ Import Auth hook

const Signup = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [imageBlob, setImageBlob] = useState(null);
  const [captured, setCaptured] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState(null);
  const videoRef = useRef(null);
  const navigate = useNavigate();
  const { login } = useAuth(); // ✅ Use login from auth context

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(err => {
        console.error("Camera access error:", err);
      });

    return () => {
      if (videoRef.current?.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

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
    setImageBlob(null);
    setCapturedUrl(null);
    setCaptured(false);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imageBlob) return alert("Please capture your photo first.");

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => formData.append(key, value));
    formData.append('image', imageBlob, 'snapshot.jpg');

    const res = await registerUser(formData);
    alert(res.message || 'Signup complete');

    if (res.user) {
      login(res.user); // ✅ Save user in Auth context
      navigate('/home');
    }
  };

  return (
    <div className="h-screen w-screen flex overflow-hidden">
      <div className="w-1/2 h-full bg-gray-900 relative">
        {!captured ? (
          <video ref={videoRef} autoPlay className="w-full h-full object-cover border-4 border-dashed border-gray-500" />
        ) : (
          <img src={capturedUrl} alt="Captured" className="w-full h-full object-cover border-4 border-dashed border-gray-500" />
        )}
        {!captured ? (
          <button
            type="button"
            onClick={captureImage}
            className="absolute bottom-8 left-1/2 transform -translate-x-1/2 bg-indigo-600 text-white px-6 py-2 rounded hover:bg-indigo-700"
          >
            Capture Face
          </button>
        ) : (
          <button
            type="button"
            onClick={retakeImage}
            className="absolute bottom-8 left-1/2 transform -translate-x-1/2 bg-yellow-500 text-white px-6 py-2 rounded hover:bg-yellow-600"
          >
            Retake
          </button>
        )}
      </div>

      <div className="w-1/2 h-full bg-gray-100 flex items-center justify-center">
        <div className="bg-white shadow-xl rounded-lg p-10 w-full max-w-md">
          <div className="flex justify-center">
            <img src={original} alt="App Logo" className="h-48" />
          </div>
          <h2 className="text-3xl mb-6 font-bold text-center text-gray-800">Create Your Account</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="text" name="name" placeholder="Name" className="w-full border p-3 rounded" onChange={handleChange} required />
            <input type="email" name="email" placeholder="Email" className="w-full border p-3 rounded" onChange={handleChange} required />
            <input type="password" name="password" placeholder="Password" className="w-full border p-3 rounded" onChange={handleChange} required />

            <button type="submit" className="w-full bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700">
              Register
            </button>
          </form>
          <p className="text-center mt-6 text-sm text-gray-600">
            Already have an account? <Link to="/" className="text-blue-500 font-medium">Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
