"use client";

import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";

import MenuOpenOutlinedIcon from "@mui/icons-material/MenuOpenOutlined";
import MenuOutlinedIcon from "@mui/icons-material/MenuOutlined";

import { useUiStore } from "@/providers/ui-store-provider";

export function SidebarToggle() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  const toggleSidebar = useUiStore((state) => state.toggleSidebar);

  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <Tooltip title={label}>
      <IconButton
        onClick={toggleSidebar}
        aria-label={label}
        aria-expanded={!collapsed}
        aria-controls="desktop-workspace-sidebar"
      >
        {collapsed ? <MenuOutlinedIcon /> : <MenuOpenOutlinedIcon />}
      </IconButton>
    </Tooltip>
  );
}
