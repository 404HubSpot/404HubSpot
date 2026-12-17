import { buildApp } from "./app.js";
import { loadConfig } from "./config.js";

async function start(): Promise<void> {
  const config = loadConfig();
  const app = buildApp({ config });

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "shutdown requested");
    await app.close();
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));

  try {
    await app.listen({ host: config.host, port: config.port });
  } catch (error) {
    app.log.fatal(error);
    await app.close();
    process.exitCode = 1;
  }
}

void start();
