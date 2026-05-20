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
        "ferrari-border-gray": "#CCCCCC",
        "ferrari-near-black": "#181818",
        "ferrari-dark-gray": "#666666",
        "ferrari-light-gray": "#D2D2D2",
        "ferrari-teal": "#1EAEDB",
        "ferrari-link-blue": "#3860BE",
        "ferrari-racing-yellow": "#FFF200",
        "ferrari-modena-yellow": "#F6E500",
        "ferrari-success-green": "#03904A",
        "ferrari-warning-red": "#F13A2C",
        "ferrari-info-blue": "#4C98B9",
        "ferrari-overlay-dark": "hsla(0, 0%, 7%, 0.8)",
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
