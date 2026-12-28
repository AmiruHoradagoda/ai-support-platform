import type { ReactNode } from "react";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import ChatOutlinedIcon from "@mui/icons-material/ChatOutlined";
import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[2fr_3fr]">
      {/* Branding Panel */}
      <Box
        component="aside"
        sx={{
          bgcolor: "primary.dark",
          color: "primary.contrastText",
        }}
        className="hidden flex-col justify-between p-12 lg:flex"
      >
        <div className="flex items-center gap-3">
          <SupportAgentOutlinedIcon fontSize="large" />

          <Typography variant="h6">AI Support</Typography>
        </div>

        <div className="max-w-lg space-y-6">
          <Typography variant="h3" sx={{ fontWeight: 700 }}>
            Better customer support, together.
          </Typography>

          <Typography sx={{ opacity: 0.85 }}>
            Manage tickets, communicate with customers and respond with AI
            assistance.
          </Typography>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <ConfirmationNumberOutlinedIcon />
              Ticket management
            </div>

            <div className="flex items-center gap-3">
              <ChatOutlinedIcon />
              Real-time conversations
            </div>

            <div className="flex items-center gap-3">
              <AutoAwesomeOutlinedIcon />
              AI-assisted responses
            </div>
          </div>
        </div>

        <Typography variant="body2" sx={{ opacity: 0.8 }}>
          AI Support Platform
        </Typography>
      </Box>

      {/* Authentication Form */}
      <Box
        sx={{ bgcolor: "background.paper" }}
        className="flex items-center justify-center px-6 py-10"
      >
        <div className="w-full max-w-md">
          {/* Mobile Brand */}
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <SupportAgentOutlinedIcon color="primary" />

            <Typography sx={{ fontWeight: 700 }}>AI Support</Typography>
          </div>

          {children}
        </div>
      </Box>
    </main>
  );
}
