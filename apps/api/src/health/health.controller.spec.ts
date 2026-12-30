import { Logger, type INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { HealthController, PING_TIMEOUT_MS } from './health.controller.js';

describe('HealthController', () => {
  let app: INestApplication<App>;
  const command = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: getConnectionToken(),
          useValue: { getClient: () => ({ db: () => ({ command }) }) },
        },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.restoreAllMocks();
  });

  it('answers 200 when the database answers', async () => {
    command.mockResolvedValue({ ok: 1 });

    const response = await request(app.getHttpServer()).get('/health').expect(200);

    expect(response.body).toEqual({ status: 'ok' });
    expect(response.headers['cache-control']).toBe('no-store');
    expect(command).toHaveBeenCalledWith({ ping: 1 }, { timeoutMS: PING_TIMEOUT_MS });
  });

  it('answers 503 when the database does not, with the reason only in the log', async () => {
    const reason = new Error('connect ECONNREFUSED secret-host:27017');
    command.mockRejectedValue(reason);

    const response = await request(app.getHttpServer()).get('/health').expect(503);

    expect(JSON.stringify(response.body)).not.toContain('secret-host');
    expect(Logger.prototype.error).toHaveBeenCalledWith(expect.any(String), reason);
  });
});
