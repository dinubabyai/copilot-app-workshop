import type { Request } from 'express';
import type { ZodType, ZodTypeDef } from 'zod';
import { badRequest } from '../utils/errors.js';

export function parse<T>(schema: ZodType<T, ZodTypeDef, unknown>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw badRequest(
      'Request validation failed',
      result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    );
  }
  return result.data;
}

export const parseQuery = <T>(schema: ZodType<T, ZodTypeDef, unknown>, req: Request) => parse(schema, req.query);
export const parseBody = <T>(schema: ZodType<T, ZodTypeDef, unknown>, req: Request) => parse(schema, req.body);
export const parseParams = <T>(schema: ZodType<T, ZodTypeDef, unknown>, req: Request) => parse(schema, req.params);
