/** Roda uma vez, antes de o servidor atender. */
export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    const { requireTestKey } = await import("@/server/payments/require-test-key");
    requireTestKey();
  }
}
