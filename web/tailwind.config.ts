import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "ferrari-red": "#DA291C",
        "ferrari-red-dark": "#B01E0A",
        "ferrari-red-deep": "#9D2211",
        "ferrari-black": "#000000",
        "ferrari-white": "#FFFFFF",
        "ferrari-dark-surface": "#303030",
        "ferrari-gray": "#8F8F8F",
        "ferrari-silver": "#969696",
        "ferrari-border": "#CCCCCC",
        "ferrari-near-black": "#181818",
        "ferrari-dark-gray": "#666666",
        "ferrari-light-gray": "#D2D2D2",
        "ferrari-btn-hover": "#1EAEDB",
        "ferrari-link-blue": "#3860BE",
      },
      fontFamily: {
        ferrari: ["FerrariSans", "Arial", "Helvetica", "sans-serif"],
        body: ["Body-Font", "Arial", "Helvetica", "sans-serif"],
      },
      borderRadius: {
        ferrari: "2px",
      },
      letterSpacing: {
        label: "1px",
      },
    },
  },
  plugins: [],
};
export default config;
