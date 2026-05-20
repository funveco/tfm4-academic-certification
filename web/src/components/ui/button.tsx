"use client";
import { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "red" | "ghost" | "text";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variants: Record<Variant, string> = {
  primary: "bg-ferrari-white text-ferrari-near-black border border-ferrari-near-black hover:bg-ferrari-teal hover:text-white",
  red: "bg-ferrari-red text-white hover:opacity-90",
  ghost: "bg-transparent text-white border border-white hover:bg-ferrari-teal",
  text: "bg-transparent text-ferrari-near-black dark:text-white hover:text-ferrari-link-blue",
};

export function Button({ variant = "primary", className = "", children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`font-ferrari text-[16px] tracking-[1.28px] px-[10px] py-[12px] rounded-ferrari disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
