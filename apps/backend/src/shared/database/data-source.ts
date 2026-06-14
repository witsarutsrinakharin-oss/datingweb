import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { join } from 'path';

// In development the .env lives 4 levels up (monorepo root); in Docker env vars are injected directly.
dotenv.config({ path: join(__dirname, '../../../../.env') });

export default new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432'),
  database: process.env.POSTGRES_DB || 'connectnear',
  username: process.env.POSTGRES_USER || 'connectnear',
  password: process.env.POSTGRES_PASSWORD,
  entities: [join(__dirname, '../../**/*.entity{.ts,.js}')],
  migrations: [join(__dirname, '../../../migrations/*{.ts,.js}')],
});
