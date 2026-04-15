import 'dotenv/config';

export interface Config {
  port: number;
  jwtSecret: string;
  jwtIssuer: string;
  databasePath: string;
}

export function loadConfig(): Config {
  return {
    port: parseInt(process.env.PORT ?? '4000', 10),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
    jwtIssuer: process.env.JWT_ISSUER ?? 'cascade',
    databasePath: process.env.DATABASE_PATH ?? ':memory:',
  };
}

export const config: Config = loadConfig();
