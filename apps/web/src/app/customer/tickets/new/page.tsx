"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { ApiError } from "@/lib/api/api-error";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { createTicket } from "@/features/tickets/api/tickets.api";
import { ticketKeys } from "@/features/tickets/query-keys";

import Alert from "@mui/material/Alert";
import Paper from "@mui/material/Paper";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import FormHelperText from "@mui/material/FormHelperText";
import MuiButton from "@mui/material/Button";

import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import {
  createTicketSchema,
  type CreateTicketFormValues,
} from "@/features/tickets/schemas/create-ticket.schema";

export default function CreateTicketPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, isError } = useCurrentUser();
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      subject: "",
      description: "",
    },
  });
  const subject = useWatch({
    control,
    name: "subject",
  });

  const description = useWatch({
    control,
    name: "description",
  });

  const mutation = useMutation({
    mutationFn: createTicket,
  });
  const isSaving = isSubmitting || mutation.isPending;

  async function onSubmit(values: CreateTicketFormValues) {
    if (!user?.active || isError) {
      setError("root", {
        message: "Your session is unavailable.",
      });

      return;
    }

    try {
      await mutation.mutateAsync(values);

      await queryClient.invalidateQueries({
        queryKey: ticketKeys.myLists(user.id),
      });

      router.replace("/customer");
    } catch (error) {
      setError("root", {
        message:
          error instanceof ApiError
            ? error.message
            : "Unable to create ticket.",
      });
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Back Navigation */}
      <MuiButton
        component={Link}
        href="/customer"
        color="inherit"
        startIcon={<ArrowBackOutlinedIcon />}
      >
        Back to tickets
      </MuiButton>

      {/* Page Header */}
      <div>
        <Typography component="h1" variant="h4">
          Create a ticket
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Tell us how we can help you.
        </Typography>
      </div>

      {/* Ticket Form */}
      <Paper variant="outlined">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-6 p-5 sm:p-6"
          noValidate
        >
          <div>
            <Typography variant="h6">Issue details</Typography>

            <Typography variant="body2" color="text.secondary">
              Provide enough information for our support team to understand your
              issue.
            </Typography>
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <label htmlFor="subject" className="text-sm font-medium">
              Subject
            </label>

            <Input
              id="subject"
              placeholder="Briefly describe your issue"
              maxLength={150}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby="subject-helper"
              {...register("subject")}
            />

            <div className="flex justify-between gap-3">
              <FormHelperText
                id="subject-helper"
                error={Boolean(errors.subject)}
              >
                {errors.subject?.message}
              </FormHelperText>

              <Typography
                variant="caption"
                color="text.secondary"
                className="shrink-0"
              >
                {subject.length} / 150
              </Typography>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label htmlFor="description" className="text-sm font-medium">
              Description
            </label>

            <Textarea
              id="description"
              rows={7}
              placeholder="Describe what happened and include any useful details."
              maxLength={5000}
              aria-invalid={Boolean(errors.description)}
              aria-describedby="description-helper"
              {...register("description")}
            />

            <div className="flex justify-between gap-3">
              <FormHelperText
                id="description-helper"
                error={Boolean(errors.description)}
              >
                {errors.description?.message}
              </FormHelperText>

              <Typography
                variant="caption"
                color="text.secondary"
                className="shrink-0"
              >
                {description.length} / 5000
              </Typography>
            </div>
          </div>

          <Alert severity="info" variant="outlined">
            Please do not include passwords or sensitive payment details.
          </Alert>

          {/* API Errors */}
          {errors.root && <Alert severity="error">{errors.root.message}</Alert>}

          <Divider />

          {/* Actions */}
          <div className="flex flex-wrap justify-end gap-3">
            <MuiButton
              component={Link}
              href="/customer"
              variant="outlined"
              color="secondary"
              disabled={isSaving}
            >
              Cancel
            </MuiButton>

            <Button
              type="submit"
              disabled={!user?.active || isError}
              isLoading={isSaving}
            >
              Submit ticket
            </Button>
          </div>
        </form>
      </Paper>
    </div>
  );
}
