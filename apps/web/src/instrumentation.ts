export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startBotScheduler } = await import("@/server/engine/scheduler");
    startBotScheduler();
  }
}
