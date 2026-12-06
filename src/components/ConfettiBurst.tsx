"use client";

import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  shape: "rect" | "circle" | "ribbon";
  opacity: number;
}

const COLORS = [
  "#2F6B58", // Sea green
  "#4C8C76", // Soft sage green
  "#F6E39C", // Butter yellow
  "#E8C96A", // Warm gold
  "#C5A358", // Antique gold
  "#FFFDF9", // Ivory
  "#F2D1C9", // Soft ballet blush
];

export default function ConfettiBurst({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const particles: Particle[] = [];
    const totalPieces = 160;

    for (let i = 0; i < totalPieces; i++) {
      const fromTop = i < 110;
      particles.push({
        x: fromTop ? Math.random() * width : width * (0.2 + Math.random() * 0.6),
        y: fromTop ? -20 - Math.random() * height * 0.45 : height * 0.45,
        vx: (Math.random() - 0.5) * (fromTop ? 4.5 : 11),
        vy: fromTop ? 2.2 + Math.random() * 4.2 : -6 - Math.random() * 7,
        size: 6 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.16,
        shape: i % 3 === 0 ? "circle" : i % 3 === 1 ? "ribbon" : "rect",
        opacity: 1,
      });
    }

    const startTime = performance.now();
    const durationMs = 4500;

    const render = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      const fadeProgress = elapsed > durationMs - 1200 ? (elapsed - (durationMs - 1200)) / 1200 : 0;

      for (const p of particles) {
        p.x += p.vx + Math.sin(elapsed * 0.003 + p.rotation) * 0.6;
        p.y += p.vy;
        p.vy += 0.09; // gentle gravity
        p.vx *= 0.992;
        p.rotation += p.rotationSpeed;
        p.opacity = Math.max(0, 1 - fadeProgress);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;

        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "ribbon") {
          ctx.fillRect(-p.size * 0.8, -p.size * 0.25, p.size * 1.6, p.size * 0.5);
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
        }

        ctx.restore();
      }

      if (elapsed < durationMs) {
        animationFrameId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 9999,
      }}
    />
  );
}
