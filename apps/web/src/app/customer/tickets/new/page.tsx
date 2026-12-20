"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import { ApiError } from "@/lib/api/api-error";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";

import { createTicket } from "@/features/tickets/api/tickets.api";
import { ticketKeys } from "@/features/tickets/query-keys";

import {
  createTicketSchema,
  type CreateTicketFormValues,
} from "@/features/tickets/schemas/create-ticket.schema";

export default function CreateTicketPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, isError } = useCurrentUser();

  const mutation = useMutation({
    mutationFn: createTicket,
  });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      subject: "",
      description: "",
    },
  });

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
      <div>
        <h1 className="text-2xl font-semibold">Create ticket</h1>

        <p className="mt-2 text-sm text-muted">
          Describe your issue so our support team can assist you.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-xl border border-border
          bg-surface p-6"
        noValidate
      >
        <div className="space-y-2">
          <label htmlFor="subject" className="text-sm font-medium">
            Subject
          </label>

          <Input
            id="subject"
            placeholder="Briefly describe your issue"
            aria-invalid={Boolean(errors.subject)}
            {...register("subject")}
          />

          {errors.subject && (
            <p className="text-sm text-danger">{errors.subject.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>

          <Textarea
            id="description"
            rows={6}
            placeholder="Provide more details about your issue"
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />

          {errors.description && (
            <p className="text-sm text-danger">{errors.description.message}</p>
          )}
        </div>

        {errors.root && (
          <p role="alert" className="text-sm text-danger">
            {errors.root.message}
          </p>
        )}

        <div className="flex items-center justify-end gap-3">
          <Link
            href="/customer"
            className="rounded-lg px-4 py-2 text-sm text-muted"
          >
            Cancel
          </Link>

          <Button
            type="submit"
            disabled={!user?.active || isError}
            isLoading={isSubmitting || mutation.isPending}
          >
            Submit ticket
          </Button>
        </div>
      </form>
    </div>
  );
}
