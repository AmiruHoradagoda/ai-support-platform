"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import MuiLink from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { AuthField } from "@/features/auth/components/auth-field";
import { authClient } from "@/lib/auth/auth-client";
import { getRoleHome } from "@/features/auth/utils/role-home";
import {
  CURRENT_USER_QUERY_KEY,
  getCurrentUser,
} from "@/features/auth/api/get-current-user";
import {
  loginSchema,
  type LoginFormValues,
} from "@/features/auth/schemas/login.schema";

import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginFormValues) {
    try {
      const { error } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setError("root", {
          message: "Sign-in failed. Check your credentials.",
        });

        return;
      }

      await queryClient.cancelQueries();
      queryClient.clear();

      const user = await getCurrentUser();

      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, user);
      router.replace(getRoleHome(user.role));
    } catch {
      setError("root", {
        message: "Unable to complete sign-in. Please try again.",
      });
    }
  }

  return (
    <>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
        Welcome back
      </Typography>

      <Typography color="text.secondary" sx={{ mt: 1 }}>
        Sign in to your support workspace.
      </Typography>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-8 space-y-5"
        noValidate
      >
        <AuthField
          id="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />

        {errors.root && <Alert severity="error">{errors.root.message}</Alert>}

        <Button type="submit" isLoading={isSubmitting} className="w-full">
          Sign in
        </Button>
      </form>

      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ mt: 4, textAlign: "center" }}
      >
        New here?{" "}
        <MuiLink
          component={Link}
          href="/register"
          underline="hover"
          sx={{ fontWeight: 500 }}
        >
          Create an account
        </MuiLink>
      </Typography>
    </>
  );
}
