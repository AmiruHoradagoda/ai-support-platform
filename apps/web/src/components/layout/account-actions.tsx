"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
// import Divider from "@mui/material/Divider";
import ListItemIcon from "@mui/material/ListItemIcon";
// import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";

import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";

import { authClient } from "@/lib/auth/auth-client";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { CURRENT_USER_QUERY_KEY } from "@/features/auth/api/get-current-user";
import { useUiStore } from "@/providers/ui-store-provider";

export function AccountActions() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: user, isError } = useCurrentUser();

  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed);

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const open = Boolean(anchorEl);

  const name = !isError && user ? user.name : "Account";

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "U";

  function handleClose() {
    setAnchorEl(null);
  }

  async function handleLogout() {
    if (isLoading) return;

    handleClose();
    setIsLoading(true);
    setError("");

    try {
      const { error } = await authClient.signOut();

      if (error) {
        setError("Unable to sign out. Please try again.");
        return;
      }

      await queryClient.cancelQueries();

      queryClient.clear();

      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);

      setSidebarCollapsed(false);

      router.replace("/login");
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      {/* Account Button */}
      <Button
        id="account-menu-button"
        color="inherit"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? "account-menu" : undefined}
        disabled={isLoading}
        onClick={(event) => {
          setAnchorEl(event.currentTarget);
        }}
        sx={{
          gap: 1,
          minWidth: 0,
          px: 1,
        }}
      >
        {isLoading ? (
          <CircularProgress size={32} aria-label="Signing out" />
        ) : (
          <Avatar
            sx={{
              width: 34,
              height: 34,
              bgcolor: "primary.main",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {initials}
          </Avatar>
        )}

        <div className="hidden text-left sm:block">
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {name}
          </Typography>

          {!isError && user && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block" }}
            >
              {user.role}
            </Typography>
          )}
        </div>

        <KeyboardArrowDownIcon fontSize="small" />
      </Button>

      {/* Account Dropdown */}
      <Menu
        id="account-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        slotProps={{
          list: {
            "aria-labelledby": "account-menu-button",
          },
          paper: {
            sx: {
              minWidth: 220,
              maxWidth: "90vw",
              mt: 1,
            },
          },
        }}
      >
        {/* <ListSubheader disableSticky>
          <Typography
            variant="body2"
            color="text.primary"
            sx={{ fontWeight: 600, overflowWrap: "anywhere" }}
          >
            {name}
          </Typography>

          {!isError && user && (
            <Typography variant="caption" color="text.secondary">
              {user.role}
            </Typography>
          )}
        </ListSubheader>

        <Divider component="li" /> */}

        <MenuItem
          disabled={isLoading}
          onClick={handleLogout}
          sx={{ color: "error.main" }}
        >
          <ListItemIcon sx={{ color: "inherit" }}>
            <LogoutOutlinedIcon fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>

      {/* Logout Error Notification */}
      <Snackbar
        open={Boolean(error)}
        autoHideDuration={6000}
        onClose={() => setError("")}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert severity="error" variant="filled" onClose={() => setError("")}>
          {error}
        </Alert>
      </Snackbar>
    </>
  );
}
