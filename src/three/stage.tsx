"use client";

import { Canvas } from "@react-three/fiber";
import { Preload, PerformanceMonitor } from "@react-three/drei";
import { r3f } from "@/src/lib/threeGlobal";
// import { EffectComposer, Noise } from '@react-three/postprocessing';
import * as THREE from "three";
import { Leva } from "leva";
import { useEffect, useState } from "react";
import Experience from "./experience";

const STATS: boolean = false;

export default function Scene({ ...props }) {
  // Everything defined in here will persist between route changes, only children are swapped

  const [showStats, setShowStats] = useState(STATS);
  const [dpr, setDpr] = useState(1.5);
  const [frameloop, setFrameloop] = useState<"always" | "never">("always");

  useEffect(() => {
    const handleVisibilityChange = () =>
      setFrameloop(document.hidden ? "never" : "always");
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    const toggleStats = (e: KeyboardEvent) => {
      if (e.key === "d") {
        setShowStats((prev) => !prev);
      }
    };
    window.addEventListener("keydown", toggleStats);
    return () => window.removeEventListener("keydown", toggleStats);
  }, []);

  return (
    <>
      <Leva
        theme={{
          sizes: { rootWidth: "400px" },
        }}
        collapsed={false}
        hidden={!showStats}
      />
      <Canvas
        {...props}
        dpr={dpr}
        gl={{
          powerPreference: "high-performance",
          alpha: true,
          antialias: false,
          stencil: false,
          depth: true,
        }}
        flat
        camera={{ position: [0, 0, 400], far: 4000 }}
        // onCreated={(state) => {
        //   state.gl.setClearColor("#feb903", 1);
        // }}
      >
        <PerformanceMonitor
          onIncline={() => setDpr(2)}
          flipflops={1}
          onDecline={() => {
            setDpr(dpr * 0.8);
          }}
        />
        <r3f.Out />
        <Experience />
        {/* <LogoPlane /> */}
        <Preload all />

        {/* <EffectComposer>
          <Noise opacity={0.04} />
        </EffectComposer> */}
      </Canvas>
    </>
  );
}
