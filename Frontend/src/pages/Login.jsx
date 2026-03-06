import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser } from '../api';
import original from '../assets/logo/original.png';
import { useAuth } from '../context/AuthContext';
import Lottie from "lottie-react";
import loginAnimation from '../assets/animations/login.json';
import { FaceMesh, FACEMESH_RIGHT_EYE, FACEMESH_LEFT_EYE, FACEMESH_FACE_OVAL, FACEMESH_TESSELATION } from '@mediapipe/face_mesh';
import { drawConnectors } from '@mediapipe/drawing_utils';
import { Camera } from '@mediapipe/camera_utils';


const Login = () => {
  const [useFaceLogin, setUseFaceLogin] = useState(true);
  const [imageBlob, setImageBlob] = useState(null);
  const [captured, setCaptured] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [peopleCount, setPeopleCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const faceMeshRef = useRef(null);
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
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;
    } catch (err) {
      console.error("Camera access error:", err);
    }
  };

  // Stabilize onResults with useCallback
  const onResults = React.useCallback((results) => {
    if (!canvasRef.current || !videoRef.current) return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const canvasCtx = canvas.getContext('2d');

    // Ensure canvas internal resolution matches the actual video stream resolution
    if (video.videoWidth > 0 && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    // Force canvas display size to match video display size exactly for alignment
    const videoRect = video.getBoundingClientRect();
    if (canvas.style.width !== `${videoRect.width}px`) {
      canvas.style.width = `${videoRect.width}px`;
      canvas.style.height = `${videoRect.height}px`;
    }

    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

    const count = results.multiFaceLandmarks ? results.multiFaceLandmarks.length : 0;
    setPeopleCount(count);
    setShowWarning(count > 1);

    if (results.multiFaceLandmarks) {
      for (const landmarks of results.multiFaceLandmarks) {
        drawConnectors(canvasCtx, landmarks, FACEMESH_TESSELATION, { color: '#C0C0C070', lineWidth: 1 });
        drawConnectors(canvasCtx, landmarks, FACEMESH_RIGHT_EYE, { color: '#000000ff', lineWidth: 2 });
        drawConnectors(canvasCtx, landmarks, FACEMESH_LEFT_EYE, { color: '#000000ff', lineWidth: 2 });
        drawConnectors(canvasCtx, landmarks, FACEMESH_FACE_OVAL, { color: '#E0E0E0', lineWidth: 2 });
        canvasCtx.setLineDash([5, 5]);
        canvasCtx.strokeStyle = '#00FFAA';
        canvasCtx.lineWidth = 2;
        canvasCtx.setLineDash([]);
      }
    }
    canvasCtx.restore();
  }, []);

  const [modelLoading, setModelLoading] = useState(true);

  // Use refs to stabilize state access inside MediaPipe's async callbacks
  const capturedRef = useRef(captured);
  const onResultsRef = useRef(onResults);

  useEffect(() => {
    capturedRef.current = captured;
    onResultsRef.current = onResults;
  }, [captured, onResults]);

  useEffect(() => {
    if (!useFaceLogin) return;

    let active = true;
    let cameraInstance = null;

    // Initialize FaceMesh once on mount
    const faceMesh = new FaceMesh({
      locateFile: (file) => {
        // This points to the official MediaPipe CDN for the FaceMesh assets
        return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/${file}`;
      },
    });

    faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    faceMesh.onResults((results) => {
      if (active) {
        setModelLoading(false);
        onResultsRef.current(results);
      }
    });

    faceMeshRef.current = faceMesh;

    const startStreaming = async () => {
      if (videoRef.current) {
        cameraInstance = new Camera(videoRef.current, {
          onFrame: async () => {
            // Avoid sending frames if capture is done or component is unmounting
            if (!active || capturedRef.current || !useFaceLogin) return;
            if (faceMeshRef.current) {
              try {
                await faceMeshRef.current.send({ image: videoRef.current });
              } catch (err) {
                if (active) console.error("MediaPipe send error:", err);
              }
            }
          },
          width: 1280,
          height: 720,
        });
        await cameraInstance.start();
      }
    };

    startStreaming().catch(err => {
      if (active) console.error("Detection initialization error:", err);
    });

    return () => {
      active = false;
      if (cameraInstance) {
        cameraInstance.stop();
      }
      stopCamera();
      if (faceMeshRef.current) {
        const mesh = faceMeshRef.current;
        faceMeshRef.current = null;
        mesh.close().catch(() => { });
      }
    };
  }, [useFaceLogin]);

  const captureImage = () => {

    if (peopleCount !== 1) {
      alert("Exactly one face must be visible.");
      return;
    }

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    // Use the actual video resolution for higher quality capture
    canvas.width = video.videoWidth || video.clientWidth;
    canvas.height = video.videoHeight || video.clientHeight;
    const ctx = canvas.getContext('2d');

    // Mirror the capture to match what the user sees
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      setImageBlob(blob);
      setCapturedUrl(URL.createObjectURL(blob));
      setCaptured(true);
      stopCamera(); // Stop camera after capture to save resources
    }, 'image/jpeg');
  };

  const retakeImage = () => {
    setCaptured(false);
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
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
            <div className="relative w-full h-full">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover border-4 border-dashed border-gray-500 scale-x-[-1]"
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none scale-x-[-1]"
              />
              {showWarning && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg animate-bounce z-10">
                  ⚠ Multiple people detected!
                </div>
              )}
              {peopleCount === 0 && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-yellow-600 text-white px-4 py-2 rounded-lg shadow-lg z-10">
                  No person found
                </div>
              )}
              {modelLoading && (
                <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center z-20">
                  <div className="text-white bg-indigo-600 px-4 py-2 rounded shadow-lg animate-pulse">
                    Initializing AI detection...
                  </div>
                </div>
              )}
            </div>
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
