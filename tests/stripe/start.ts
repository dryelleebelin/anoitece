import { SIMULATOR } from "./sessions";
import { startSimulator } from "./simulator";

await startSimulator(SIMULATOR.port, "http://localhost:3100/api/stripe/webhook");
