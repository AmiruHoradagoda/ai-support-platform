"use client";

import { Button } from "@/components/ui/button";
import { useUiStore } from "@/providers/ui-store-provider";

export function SidebarToggle() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);

  const toggleSidebar = useUiStore((state) => state.toggleSidebar);

  return (
    <Button variant="secondary" onClick={toggleSidebar}>
      {collapsed ? "Expand sidebar" : "Collapse sidebar"}
    </Button>
  );
}
