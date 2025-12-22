"use client";

import {
  createContext,
  useEffect,
  useRef,
  useState,
  useContext,
  type ReactNode,
  useLayoutEffect,
} from "react";

import { usePathname } from "next/navigation";

/* Plugins */

type TextContextType = {
  text: string;
  setText: React.Dispatch<React.SetStateAction<string>>;
};

export const TextContext = createContext<TextContextType | undefined>(
  undefined
);

TextContext.displayName = "TextContext";

export const TextContextProvider = ({
  children,
}: // stop
{
  children: React.ReactNode;
}) => {
  // SCROLL
  const [text, setText] = useState<string>("");
  const path = usePathname();

  return (
    <TextContext.Provider value={{ text, setText }}>
      {children}
    </TextContext.Provider>
  );
};

export const useTextContext = () => {
  const context = useContext(TextContext);
  if (context === undefined) {
    throw new Error(`useTextContext must be used within a Provider`);
  }

  return context;
};
