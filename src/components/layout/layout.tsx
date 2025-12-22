"use client";

import { useRef, type ReactNode } from "react";
import dynamic from "next/dynamic";
const Stage = dynamic(() => import("@/src/three/stage"), { ssr: false });

//Client stuff
import Textinput from "../textinput/textinput";

type LayoutProps = {
  children: ReactNode;
};

const Layout = ({ children }: LayoutProps) => {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <main
      ref={ref}
      className="relative bg-transparent p-4 min-h-screen touch-auto"
    >
      {/* <Header /> */}
      <Textinput />
      {children}
      <Stage
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          pointerEvents: "none",
          zIndex: -1,
        }}
        eventSource={ref}
        eventPrefix="client"
      />
    </main>
  );
};

export { Layout };
