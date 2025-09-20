import React, { useEffect, useRef } from 'react';

const FaceCanvas = ({ imageFile }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!imageFile) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      ctx.strokeStyle = '#00f';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      const boxSize = 200;
      const x = (canvas.width - boxSize) / 2;
      const y = (canvas.height - boxSize) / 2;
      ctx.strokeRect(x, y, boxSize, boxSize);
    };

    img.src = URL.createObjectURL(imageFile);
  }, [imageFile]);

  return <canvas ref={canvasRef} className="w-full border rounded h-64" />;
};

export default FaceCanvas;