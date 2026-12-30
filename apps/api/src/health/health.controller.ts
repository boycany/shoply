import { Controller, Get, Header, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';

/** How long the database may take to answer before it counts as unreachable. */
export const PING_TIMEOUT_MS = 2000;

/** Tells whether the API can do its work. Asked after a deployment and by monitoring. */
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  // An answer from a cache would say nothing about now.
  @Header('Cache-Control', 'no-store')
  async check(): Promise<{ status: 'ok' }> {
    try {
      // A real round trip: the state Mongoose keeps can lag behind a connection that just broke.
      await this.connection
        .getClient()
        .db('admin')
        .command({ ping: 1 }, { timeoutMS: PING_TIMEOUT_MS });
    } catch (error) {
      // The reason stays in the log: it can hold the address of the database.
      this.logger.error('The database does not answer.', error);
      throw new ServiceUnavailableException('The database does not answer.');
    }
    return { status: 'ok' };
  }
}
