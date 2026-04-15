export type AppEnvironment = {
  PORT: number;
  FRONTEND_URL: string;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  ADMIN_SEED_EMAIL: string;
  ADMIN_SEED_PASSWORD: string;
  USER_SEED_EMAIL: string;
  USER_SEED_PASSWORD: string;
};

function requireString(value: unknown, key: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Environment variable ${key} is required.`);
  }

  return value.trim();
}

function optionalString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : fallback;
}

export function validateEnv(config: Record<string, unknown>): AppEnvironment {
  const port = Number(config.PORT ?? 3000);

  if (Number.isNaN(port) || port <= 0) {
    throw new Error('Environment variable PORT must be a positive number.');
  }

  return {
    PORT: port,
    FRONTEND_URL: optionalString(config.FRONTEND_URL, 'http://localhost:5173'),
    DATABASE_URL: requireString(config.DATABASE_URL, 'DATABASE_URL'),
    JWT_SECRET: requireString(config.JWT_SECRET, 'JWT_SECRET'),
    JWT_EXPIRES_IN: optionalString(config.JWT_EXPIRES_IN, '1h'),
    ADMIN_SEED_EMAIL: optionalString(
      config.ADMIN_SEED_EMAIL,
      'admin@primetrade.local',
    ).toLowerCase(),
    ADMIN_SEED_PASSWORD: optionalString(
      config.ADMIN_SEED_PASSWORD,
      'Admin123!',
    ),
    USER_SEED_EMAIL: optionalString(
      config.USER_SEED_EMAIL,
      'user@primetrade.local',
    ).toLowerCase(),
    USER_SEED_PASSWORD: optionalString(config.USER_SEED_PASSWORD, 'User123!'),
  };
}
