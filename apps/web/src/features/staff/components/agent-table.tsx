import {
  Avatar,
  Box,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import type { Agent } from "../types";
import { DisableAgentAction } from "./disable-agent-action";

type Props = {
  agents: Agent[];
  userId: string;
};

export function AgentTable({ agents, userId }: Props) {
  return (
    <TableContainer>
      <Table size="small" aria-label="Support agents" sx={{ minWidth: 580 }}>
        <TableHead>
          <TableRow>
            <TableCell>Agent</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Created</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {agents.map((agent) => {
            const initials = agent.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part.charAt(0).toUpperCase())
              .join("");

            return (
              <TableRow key={agent.id} hover>
                <TableCell>
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{ alignItems: "center" }}
                  >
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        fontSize: 12,
                        bgcolor: "action.selected",
                        color: "text.secondary",
                      }}
                    >
                      {initials}
                    </Avatar>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {agent.name}
                      </Typography>

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          overflowWrap: "anywhere",
                        }}
                      >
                        {agent.email}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>

                <TableCell>
                  <Stack
                    direction="row"
                    spacing={0.75}
                    sx={{ alignItems: "center" }}
                  >
                    <Box
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        bgcolor: agent.active
                          ? "success.main"
                          : "text.disabled",
                      }}
                    />

                    <Typography
                      variant="caption"
                      color={agent.active ? "success.main" : "text.secondary"}
                    >
                      {agent.active ? "Active" : "Disabled"}
                    </Typography>
                  </Stack>
                </TableCell>

                <TableCell>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ whiteSpace: "nowrap" }}
                  >
                    {new Date(agent.createdAt).toLocaleDateString()}
                  </Typography>
                </TableCell>

                <TableCell align="right">
                  {agent.active ? (
                    <DisableAgentAction
                      userId={userId}
                      agentId={agent.id}
                      agentName={agent.name}
                    />
                  ) : (
                    <Typography variant="caption" color="text.disabled">
                      —
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
