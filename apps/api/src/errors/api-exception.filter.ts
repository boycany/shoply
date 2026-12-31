import { Catch } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

/**
 * Turns every error into an ErrorResponse. See ADR 0008.
 *
 * TODO(5-1): for now this is still NestJS's own filter, with its own formats.
 */
@Catch()
export class ApiExceptionFilter extends BaseExceptionFilter {}
