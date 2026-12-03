import { Suspense } from "react";
import { BackendStatus } from "@/components/backend-status";

export default function Home() {
  return (
    <main className="min-h-screen p-10">
      <h1 className="text-3xl font-bold">AI Support Platform</h1>

      <p className="mt-2 text-gray-500">
        AI-powered customer support management
      </p>

      <div className="mt-6 rounded-lg border p-4">
        <h2 className="font-semibold">Backend Status</h2>

        <Suspense fallback={<p className="text-gray-500">Checking...</p>}>
          <BackendStatus />
        </Suspense>
      </div>
    </main>
  );
}
