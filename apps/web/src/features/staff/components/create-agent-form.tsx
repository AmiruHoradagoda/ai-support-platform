"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";

import {
  createAgentSchema,
  type CreateAgentFormValues,
} from "../schemas/create-agent.schema";

import { useCreateAgent } from "../hooks/use-create-agent";

export function CreateAgentForm({ userId }: { userId: string }) {
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const mutation = useCreateAgent(userId);

  const form = useForm<CreateAgentFormValues>({
    resolver: zodResolver(createAgentSchema),

    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  async function handleCreate(input: CreateAgentFormValues) {
    setFeedback(null);

    try {
      await mutation.mutateAsync(input);

      form.reset();

      setFeedback({
        kind: "success",
        message: "Agent created successfully.",
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error ? error.message : "Unable to create agent.",
      });
    } finally {
      form.resetField("password");
      mutation.reset();
    }
  }

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(handleCreate)}
      className="space-y-4 rounded-lg border border-border bg-surface p-4"
    >
      <h2 className="text-lg font-semibold">Create Support Agent</h2>

      <fieldset disabled={form.formState.isSubmitting} className="space-y-3">
        <label className="block text-sm">
          Name
          <input
            {...form.register("name")}
            className="mt-1 w-full rounded-md border border-border p-2"
          />
          <span className="text-xs text-danger">
            {form.formState.errors.name?.message}
          </span>
        </label>

        <label className="block text-sm">
          Email
          <input
            type="email"
            {...form.register("email")}
            className="mt-1 w-full rounded-md border border-border p-2"
          />
          <span className="text-xs text-danger">
            {form.formState.errors.email?.message}
          </span>
        </label>

        <label className="block text-sm">
          Initial Password
          <input
            type="password"
            autoComplete="new-password"
            {...form.register("password")}
            className="mt-1 w-full rounded-md border border-border p-2"
          />
          <span className="text-xs text-danger">
            {form.formState.errors.password?.message}
          </span>
        </label>

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Creating..." : "Create Agent"}
        </Button>
      </fieldset>

      {feedback && (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          className={
            feedback.kind === "error"
              ? "text-sm text-danger"
              : "text-sm text-green-600"
          }
        >
          {feedback.message}
        </p>
      )}
    </form>
  );
}
