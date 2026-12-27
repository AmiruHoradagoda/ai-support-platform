"use client";

import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",

    primary: {
      main: "#4F46E5",
      light: "#818CF8",
      dark: "#3730A3",
      contrastText: "#FFFFFF",
    },

    secondary: {
      main: "#64748B",
    },

    background: {
      default: "#F8FAFC",
      paper: "#FFFFFF",
    },

    text: {
      primary: "#0F172A",
      secondary: "#64748B",
    },

    divider: "#E2E8F0",

    success: {
      main: "#15803D",
    },

    warning: {
      main: "#A16207",
    },

    error: {
      main: "#B91C1C",
    },

    info: {
      main: "#2563EB",
    },
  },

  typography: {
    fontFamily: "var(--font-geist-sans, Arial), sans-serif",

    fontSize: 14,

    h4: {
      fontWeight: 700,
    },

    h5: {
      fontWeight: 600,
    },

    h6: {
      fontWeight: 600,
    },

    button: {
      textTransform: "none",
      fontWeight: 500,
    },
  },

  shape: {
    borderRadius: 8,
  },

  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },

      styleOverrides: {
        root: {
          minHeight: 36,
          fontWeight: 500,
          textTransform: "none",
        },
      },
    },

    MuiTextField: {
      defaultProps: {
        size: "small",
        variant: "outlined",
      },
    },

    MuiChip: {
      defaultProps: {
        size: "small",
      },

      styleOverrides: {
        root: {
          fontWeight: 500,
        },
      },
    },

    MuiCard: {
      defaultProps: {
        variant: "outlined",
      },
    },

    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({
          fontSize: "0.8125rem",
          borderBottom: `1px solid ${theme.palette.divider}`,
        }),

        sizeSmall: {
          padding: "10px 12px",
        },

        head: ({ theme }) => ({
          fontWeight: 600,
          color: theme.palette.text.secondary,
          backgroundColor: theme.palette.background.default,
          whiteSpace: "nowrap",
        }),
      },
    },

    MuiTableRow: {
      styleOverrides: {
        root: {
          "&:last-of-type td": {
            borderBottom: 0,
          },
        },
      },
    },
  },
});
