import { inspect } from 'node:util';
import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Logger,
  NotFoundException,
  Post,
  ServiceUnavailableException,
  type INestApplication,
} from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { ApiExceptionFilter } from './api-exception.filter.js';
import { ApiException } from './api-exception.js';

const SECRET = 'connect ECONNREFUSED database.internal:27017';

/** One route for every kind of error. */
@Controller()
class FailingController {
  @Get('with-code')
  withCode() {
    throw new ApiException(HttpStatus.CONFLICT, 'INSUFFICIENT_STOCK', 'Insufficient stock', {
      availableStock: 3,
    });
  }

  @Get('without-code')
  withoutCode() {
    throw new NotFoundException('Nothing here');
  }

  @Get('unavailable')
  unavailable() {
    throw new ServiceUnavailableException('Try again.');
  }

  @Get('unexpected')
  unexpected() {
    throw new Error(SECRET);
  }

  @Post('body')
  body(@Body() body: unknown) {
    return body;
  }
}

/** Over real HTTP, because some errors happen before a controller is reached. */
describe('ApiExceptionFilter', () => {
  let app: INestApplication<App>;
  const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [FailingController],
      providers: [{ provide: APP_FILTER, useClass: ApiExceptionFilter }],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  beforeEach(() => logError.mockClear());

  afterAll(async () => {
    await app.close();
    logError.mockRestore();
  });

  it('keeps the code and the details of an ApiException', async () => {
    const response = await request(app.getHttpServer()).get('/with-code').expect(409);

    expect(response.body).toEqual({
      statusCode: 409,
      code: 'INSUFFICIENT_STOCK',
      message: 'Insufficient stock',
      details: { availableStock: 3 },
    });
  });

  it("chooses a code by the status code for NestJS's own exceptions", async () => {
    const notFound = await request(app.getHttpServer()).get('/without-code').expect(404);
    const unavailable = await request(app.getHttpServer()).get('/unavailable').expect(503);

    expect(notFound.body).toEqual({ statusCode: 404, code: 'NOT_FOUND', message: 'Nothing here' });
    expect(unavailable.body).toEqual({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      message: 'Try again.',
    });
  });

  it('covers a URL that no controller handles', async () => {
    const response = await request(app.getHttpServer()).get('/nope').expect(404);

    expect(response.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
  });

  it('covers a body that is not valid JSON', async () => {
    const response = await request(app.getHttpServer())
      .post('/body')
      .type('json')
      .send('{"sku":')
      .expect(400);

    expect(response.body).toMatchObject({ statusCode: 400, code: 'BAD_REQUEST' });
  });

  it('covers an error of Express: a body that is too large', async () => {
    const response = await request(app.getHttpServer())
      .post('/body')
      .send({ text: 'x'.repeat(200_000) })
      .expect(413);

    expect(response.body).toMatchObject({ statusCode: 413, code: 'PAYLOAD_TOO_LARGE' });
  });

  describe('an error nobody expected', () => {
    it('is a 500 that does not reveal the reason', async () => {
      const response = await request(app.getHttpServer()).get('/unexpected').expect(500);

      expect(response.body).toMatchObject({ statusCode: 500, code: 'INTERNAL_ERROR' });
      expect(response.text).not.toContain(SECRET);
    });

    it('is logged with its reason and where it happened', async () => {
      await request(app.getHttpServer()).get('/unexpected');

      const logged = inspect(logError.mock.calls);
      expect(logged).toContain(SECRET);
      expect(logged).toContain('FailingController.unexpected');
    });
  });

  it('does not log an error the client caused', async () => {
    await request(app.getHttpServer()).get('/without-code');

    expect(logError).not.toHaveBeenCalled();
  });
});
