"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutlineOutlined";

import type { Role } from "@/features/auth/types";

import { NAVIGATION } from "./navigation";

type SidebarProps = {
  role: Role;
  collapsed?: boolean;
  onNavigate?: () => void;
};

const navigationIcons = {
  "/customer": ConfirmationNumberOutlinedIcon,
  "/agent": ConfirmationNumberOutlinedIcon,
  "/admin": PeopleOutlineIcon,
  "/admin/tickets": ConfirmationNumberOutlinedIcon,
};

export function Sidebar({ role, collapsed = false, onNavigate }: SidebarProps) {
  const pathname = usePathname();

  const navigation = NAVIGATION[role];

  const activeHref = navigation
    .filter(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
    )
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label="Workspace navigation">
      <Box
        className={
          collapsed
            ? "mb-6 flex items-center gap-2 md:justify-center"
            : "mb-6 flex items-center gap-2"
        }
      >
        <Box
          sx={{
            bgcolor: "primary.main",
            color: "primary.contrastText",
            borderRadius: 2,
            p: 1,
            display: "flex",
          }}
        >
          <SupportAgentOutlinedIcon fontSize="small" />
        </Box>

        <Typography
          sx={{ fontWeight: 700 }}
          className={collapsed ? "md:hidden" : undefined}
        >
          AI Support
        </Typography>
      </Box>

      <List
        component="div"
        disablePadding
        className="flex flex-wrap gap-1 md:flex-col"
      >
        {navigation.map((item) => {
          const active = activeHref === item.href;

          const Icon =
            navigationIcons[item.href as keyof typeof navigationIcons] ??
            ConfirmationNumberOutlinedIcon;

          return (
            <Tooltip
              key={item.href}
              title={collapsed ? item.label : ""}
              placement="right"
            >
              <ListItemButton
                component={Link}
                href={item.href}
                selected={active}
                onClick={onNavigate}
                aria-label={item.label}
                aria-current={active ? "location" : undefined}
                className={collapsed ? "md:justify-center" : undefined}
                sx={{
                  borderRadius: 2,
                  minHeight: 44,

                  color: active ? "primary.main" : "text.secondary",
                }}
              >
                <ListItemIcon
                  className={collapsed ? "md:min-w-0" : undefined}
                  sx={{
                    minWidth: 36,
                    color: "inherit",
                  }}
                >
                  <Icon fontSize="small" />
                </ListItemIcon>

                <ListItemText
                  primary={item.label}
                  className={collapsed ? "md:hidden" : undefined}
                  slotProps={{
                    primary: {
                      sx: {
                        fontSize: 14,
                        fontWeight: active ? 600 : 400,
                      },
                    },
                  }}
                />
              </ListItemButton>
            </Tooltip>
          );
        })}
      </List>
    </nav>
  );
}
