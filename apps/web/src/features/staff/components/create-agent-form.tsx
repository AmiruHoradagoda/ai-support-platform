"use client";

import { useState } from "react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  Stack,
  TextField,
} from "@mui/material";

import {
  createAgentSchema,
  type CreateAgentFormValues,
} from "../schemas/create-agent.schema";

import { useCreateAgent } from "../hooks/use-create-agent";

type Props = {
  userId: string;
};

export function CreateAgentForm({ userId }: Props) {
  const [open, setOpen] = useState(false);

  const [success, setSuccess] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const mutation = useCreateAgent(userId);

  const form = useForm<CreateAgentFormValues>({
    resolver: zodResolver(createAgentSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting || mutation.isPending;

  const { ref: nameRef, ...nameField } = form.register("name");

  const { ref: emailRef, ...emailField } = form.register("email");

  const { ref: passwordRef, ...passwordField } = form.register("password");

  function handleClose() {
    if (isSubmitting) return;

    form.reset();
    mutation.reset();
    setError(null);
    setOpen(false);
  }

  async function handleCreate(input: CreateAgentFormValues) {
    setError(null);

    try {
      await mutation.mutateAsync(input);

      form.reset();
      setOpen(false);
      setSuccess(true);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to create agent.",
      );
    } finally {
      form.resetField("password");
      mutation.reset();
    }
  }

  return (
    <>
      <Button variant="contained" onClick={() => setOpen(true)}>
        Create agent
      </Button>

      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="xs"
        aria-labelledby="create-agent-title"
      >
        <DialogTitle id="create-agent-title">Create support agent</DialogTitle>

        <Box
          component="form"
          noValidate
          onSubmit={form.handleSubmit(handleCreate)}
        >
          <DialogContent dividers>
            <Stack spacing={2}>
              <TextField
                {...nameField}
                inputRef={nameRef}
                label="Full name"
                fullWidth
                disabled={isSubmitting}
                error={Boolean(form.formState.errors.name)}
                helperText={form.formState.errors.name?.message}
                autoComplete="name"
              />

              <TextField
                {...emailField}
                inputRef={emailRef}
                label="Email address"
                type="email"
                fullWidth
                disabled={isSubmitting}
                error={Boolean(form.formState.errors.email)}
                helperText={form.formState.errors.email?.message}
                autoComplete="off"
              />

              <TextField
                {...passwordField}
                inputRef={passwordRef}
                label="Initial password"
                type="password"
                autoComplete="new-password"
                fullWidth
                disabled={isSubmitting}
                error={Boolean(form.formState.errors.password)}
                helperText={
                  form.formState.errors.password?.message ?? "8–128 characters"
                }
              />

              {error && <Alert severity="error">{error}</Alert>}
            </Stack>
          </DialogContent>

          <DialogActions>
            <Button type="button" disabled={isSubmitting} onClick={handleClose}>
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting}
              startIcon={
                isSubmitting ? (
                  <CircularProgress size={14} color="inherit" />
                ) : undefined
              }
            >
              {isSubmitting ? "Creating..." : "Create agent"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Snackbar
        open={success}
        autoHideDuration={4000}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        onClose={() => setSuccess(false)}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setSuccess(false)}
        >
          Agent created successfully.
        </Alert>
      </Snackbar>
    </>
  );
}
