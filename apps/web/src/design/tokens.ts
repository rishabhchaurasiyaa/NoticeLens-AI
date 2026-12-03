export const DESIGN_TOKENS = {
  brand: {
    name: "NoticeLens AI",
    tagline: "Your campus, decoded. Your opportunities, discovered.",
  },
  colors: {
    primary: {
      navy: "#0B1F33",
      glacierBlue: "#B9E3EE",
      lemon: "#F4E85B",
    },
    supporting: {
      deepNavy: "#071827",
      oceanNavy: "#163A52",
      iceWhite: "#EAF7FA",
      white: "#FFFFFF",
      mutedText: "#9FB5C2",
      lemonHover: "#E9DC46",
      glacierSoft: "#D7EFF5",
    },
    semantic: {
      successTextOnLight: "#065F46",
      successSurfaceLight: "#ECFDF5",
      attentionSurface: "#F4E85B",
      attentionText: "#0B1F33",
      dangerTextOnLight: "#991B1B",
      dangerSurfaceLight: "#FEF2F2",
    },
  },
  heights: {
    controlSm: "36px",
    controlMd: "40px",
    controlLg: "44px",
    header: "64px",
    mobileBottomNav: "64px",
  },
  layout: {
    sidebarWidth: "256px",
    contentMaxWidth: "1280px",
  },
  radii: {
    control: "8px",
    card: "12px",
    pill: "9999px",
  },
  breakpoints: {
    mobile: 360,
    sm: 640,
    tablet: 768,
    laptop: 1024,
    wide: 1280,
    laptop1366: 1366,
    desktop: 1440,
  },
} as const;
