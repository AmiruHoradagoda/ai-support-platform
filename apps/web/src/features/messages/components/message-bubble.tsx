import { Avatar, Box, Stack, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

import type { TicketMessage } from "../types";

type Props = {
  message: TicketMessage;
  isOwnMessage: boolean;
};

export function MessageBubble({ message, isOwnMessage }: Props) {
  const initials = message.author.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <Stack
      direction={isOwnMessage ? "row-reverse" : "row"}
      spacing={1.5}
      sx={{ alignItems: "flex-start" }}
    >
      <Avatar
        sx={{
          width: 32,
          height: 32,
          fontSize: 12,
          bgcolor: isOwnMessage ? "primary.main" : "action.selected",
          color: isOwnMessage ? "primary.contrastText" : "text.secondary",
        }}
      >
        {initials}
      </Avatar>

      <Box
        sx={{
          minWidth: 0,
          maxWidth: { xs: "82%", sm: "85%" },
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{
            mb: 0.75,
            alignItems: "baseline",
            flexWrap: "wrap",
            justifyContent: isOwnMessage ? "flex-end" : "flex-start",
          }}
        >
          <Typography
            variant="caption"
            sx={{ fontWeight: 600, color: "text.primary" }}
          >
            {isOwnMessage ? "You" : message.author.name}
          </Typography>

          <Typography
            component="time"
            dateTime={message.createdAt}
            variant="caption"
            sx={{ color: "text.secondary" }}
          >
            {new Date(message.createdAt).toLocaleString()}
          </Typography>
        </Stack>

        <Box
          sx={{
            px: 1.5,
            py: 1.25,
            borderRadius: 2,
            bgcolor: (theme) =>
              isOwnMessage
                ? alpha(theme.palette.primary.main, 0.08)
                : theme.palette.background.default,
          }}
        >
          <Typography
            variant="body2"
            sx={{
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              lineHeight: 1.65,
            }}
          >
            {message.body}
          </Typography>
        </Box>
      </Box>
    </Stack>
  );
}
