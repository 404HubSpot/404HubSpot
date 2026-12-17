export interface AppConfig {
  host: string;
  port: number;
  logLevel: "silent" | "fatal" | "error" | "warn" | "info" | "debug" | "trace";
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const port = env.PORT ? Number(env.PORT) : 3001;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  const host = env.HOST?.trim() || "127.0.0.1";
  const logLevel = env.LOG_LEVEL?.trim() as AppConfig["logLevel"];
  const allowedLevels: AppConfig["logLevel"][] = ["silent", "fatal", "error", "warn", "info", "debug", "trace"];
  if (logLevel && !allowedLevels.includes(logLevel)) {
    throw new Error("LOG_LEVEL must be one of: silent, fatal, error, warn, info, debug, trace");
  }

  return { host, port, logLevel: logLevel || "info" };
}
