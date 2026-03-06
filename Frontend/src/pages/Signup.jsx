import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerUser } from '../api';
import original from '../assets/logo/original.png';
import { useAuth } from '../context/AuthContext';
import FaceCamera from '../components/FaceCamera';

const Signup = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [imageBlob, setImageBlob] = useState(null);
  const [captured, setCaptured] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState(null);

  const [peopleCount, setPeopleCount] = useState(0);
  const [loading, setLoading] = useState(false);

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
    window.location.reload();
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const isFormValid = form.name.trim() !== '' && form.email.trim() !== '' && form.password.trim() !== '' && captured;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imageBlob) return alert("Please capture your photo first.");
    setLoading(true);

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => formData.append(key, value));
      formData.append('image', imageBlob, 'snapshot.jpg');

      const res = await registerUser(formData);
      if (res.user) {
        alert(res.message || 'Signup complete');
        login(res.user);
        navigate('/home');
      } else {
        alert(res.message || 'Signup failed');
      }
    } catch (error) {
      console.error(error);
      alert("Signup failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen flex overflow-hidden relative">
      {loading && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex flex-col items-center justify-center z-50">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-white mb-4"></div>
          <div className="text-white text-lg">Creating Account...</div>
        </div>
      )}

      <div className="w-1/2 h-full bg-gray-900 relative">
        {!captured ? (
          <FaceCamera
            ref={faceCameraRef}
            onPeopleCountChange={setPeopleCount}
          />
        ) : (
          <img src={capturedUrl} alt="Captured" className="w-full h-full object-cover border-4 border-dashed border-gray-500" />
        )}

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

            <button
              type="submit"
              disabled={!isFormValid}
              className={`w-full px-6 py-3 rounded transition-colors duration-200 ${isFormValid ? "bg-blue-600 text-white hover:bg-blue-700" : "bg-gray-400 text-gray-200 cursor-not-allowed"
                }`}
            >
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
