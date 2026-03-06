import React, { useEffect, useRef, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { FaceMesh, FACEMESH_RIGHT_EYE, FACEMESH_LEFT_EYE, FACEMESH_FACE_OVAL, FACEMESH_TESSELATION } from '@mediapipe/face_mesh';
import { drawConnectors } from '@mediapipe/drawing_utils';
import { Camera } from '@mediapipe/camera_utils';

const FaceCamera = forwardRef(({ onPeopleCountChange, onModelLoaded }, ref) => {
    const [peopleCount, setPeopleCount] = useState(0);
    const [showWarning, setShowWarning] = useState(false);
    const [modelLoading, setModelLoading] = useState(true);

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const faceMeshRef = useRef(null);
    const cameraRef = useRef(null);

    const onResults = useCallback((results) => {
        if (!canvasRef.current || !videoRef.current) return;

        const canvas = canvasRef.current;
        const video = videoRef.current;
        const canvasCtx = canvas.getContext('2d');

        if (video.videoWidth > 0 && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
        }

        const videoRect = video.getBoundingClientRect();
        if (canvas.style.width !== `${videoRect.width}px`) {
            canvas.style.width = `${videoRect.width}px`;
            canvas.style.height = `${videoRect.height}px`;
        }

        canvasCtx.save();
        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

        const count = results.multiFaceLandmarks ? results.multiFaceLandmarks.length : 0;
        setPeopleCount(count);
        if (onPeopleCountChange) onPeopleCountChange(count);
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
    }, [onPeopleCountChange]);

    const onResultsRef = useRef(onResults);
    useEffect(() => {
        onResultsRef.current = onResults;
    }, [onResults]);

    useImperativeHandle(ref, () => ({
        capture: () => {
            if (peopleCount !== 1) {
                alert("Exactly one face must be visible.");
                return null;
            }

            const video = videoRef.current;
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth || video.clientWidth;
            canvas.height = video.videoHeight || video.clientHeight;
            const ctx = canvas.getContext('2d');

            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

            return new Promise((resolve) => {
                canvas.toBlob(blob => {
                    resolve({
                        blob,
                        url: URL.createObjectURL(blob)
                    });
                }, 'image/jpeg');
            });
        },
        stop: () => {
            if (cameraRef.current) cameraRef.current.stop();
            if (videoRef.current && videoRef.current.srcObject) {
                videoRef.current.srcObject.getTracks().forEach(track => track.stop());
                videoRef.current.srcObject = null;
            }
        }
    }), [peopleCount]);

    useEffect(() => {
        let active = true;

        const faceMesh = new FaceMesh({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/${file}`,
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
                if (onModelLoaded) onModelLoaded();
                onResultsRef.current(results);
            }
        });

        faceMeshRef.current = faceMesh;

        const startStreaming = async () => {
            if (videoRef.current) {
                cameraRef.current = new Camera(videoRef.current, {
                    onFrame: async () => {
                        if (!active) return;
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
                await cameraRef.current.start();
            }
        };

        startStreaming().catch(err => {
            if (active) console.error("Detection initialization error:", err);
        });

        return () => {
            active = false;
            if (cameraRef.current) cameraRef.current.stop();
            if (faceMeshRef.current) {
                const mesh = faceMeshRef.current;
                faceMeshRef.current = null;
                mesh.close().catch(() => { });
            }
        };
    }, [onModelLoaded]);

    return (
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
            {peopleCount === 0 && !modelLoading && (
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
    );
});

export default FaceCamera;
