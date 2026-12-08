import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { CODE_SCHEMA_STATEMENTS } from './code.schema';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: Pool | null = null;
  private available = false;
  private lastConnectionError: string | null = null;

  get isAvailable(): boolean {
    return this.available && this.pool !== null;
  }

  get errorReason(): string | null {
    return this.lastConnectionError;
  }

  async onModuleInit(): Promise<void> {
    const connectionString =
      process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/lemon_code_db';
    try {
      this.pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30_000 });
      await this.pool.query('SELECT 1');

      await this.withTransaction(async (client) => {
        for (const stmt of CODE_SCHEMA_STATEMENTS) {
          await client.query(stmt);
        }
      });

      this.available = true;
      this.lastConnectionError = null;
      this.logger.log('PostgreSQL connected; lemon_code_db schema verified.');
    } catch (err) {
      this.available = false;
      this.lastConnectionError = err instanceof Error ? err.message : String(err);
      this.logger.warn(
        `PostgreSQL unavailable (${this.lastConnectionError}); running with local .lemon JSON store.`,
      );
      if (this.pool) {
        await this.pool.end().catch(() => {});
        this.pool = null;
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.end().catch(() => {});
      this.pool = null;
      this.available = false;
    }
  }

  async query<T extends QueryResultRow = any>(
    sql: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> {
    return this.withTransaction((client) => client.query<T>(sql, params));
  }

  async withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    if (!this.pool) {
      throw new Error('PostgreSQL pool is not initialized');
    }
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }
}
