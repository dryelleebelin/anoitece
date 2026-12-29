import { SHOP_URL, SIMULATOR } from "./sessions";
import { startSimulator } from "./simulator";

await startSimulator(SIMULATOR.port, `${SHOP_URL}/api/stripe/webhook`);
