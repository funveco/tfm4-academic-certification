import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  dark?: boolean;
}

export function Card({ children, className = "", dark = false }: CardProps) {
  return (
    <div className={`rounded-ferrari ${dark ? "bg-ferrari-black text-white" : "bg-ferrari-white text-ferrari-near-black"} ${className}`}>
      {children}
    </div>
  );
}
