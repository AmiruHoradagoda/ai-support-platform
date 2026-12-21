import { getApiHealth } from "@/lib/api/api";

export async function BackendStatus() {
  let connected = false;

  try {
    const health = await getApiHealth();
    connected = health.status === "ok";
  } catch {
    connected = false;
  }

  return (
    <p className={connected ? "text-green-600" : "text-red-600"}>
      {connected ? "Connected" : "Unavailable"}
    </p>
  );
}
