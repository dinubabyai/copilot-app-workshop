export interface Config {
  port: number;
  apiKey: string;
  dataFile?: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const apiKey = env.OPS_API_KEY ?? (env.NODE_ENV === 'production' ? undefined : 'dev-ops-key');
  if (!apiKey) throw new Error('OPS_API_KEY must be set in production');
  return {
    port: Number(env.PORT ?? 3000),
    apiKey,
    dataFile: env.DATA_FILE || undefined,
  };
}
