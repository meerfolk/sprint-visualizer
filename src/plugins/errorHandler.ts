import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
}

function createAppError(
  message: string,
  statusCode: number = 500,
  code?: string
): AppError {
  const error = new Error(message) as AppError;
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

export function errorHandler(fastify: FastifyInstance) {
  // Set a custom error handler
  fastify.setErrorHandler((error: AppError, request: FastifyRequest, reply: FastifyReply) => {
    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';

    // Log the error
    fastify.log.error({
      message: 'Error occurred',
      error: error.message,
      stack: error.stack,
      url: request.url,
      method: request.method,
      statusCode
    });

    // Send error response
    reply.status(statusCode).send({
      error: {
        message,
        code: error.code || 'INTERNAL_ERROR',
        statusCode
      }
    });
  });

  // Set a not found handler
  fastify.setNotFoundHandler((request: FastifyRequest, reply: FastifyReply) => {
    reply.status(404).send({
      error: {
        message: 'Route not found',
        code: 'ROUTE_NOT_FOUND',
        statusCode: 404
      }
    });
  });
}

export { createAppError };