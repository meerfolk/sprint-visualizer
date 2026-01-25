import Fastify from "fastify";
import { getConfig } from "./config";
import { getSprintComparison } from "./use-cases/getWorkloadData";
import { errorHandler } from "./plugins/errorHandler";
import { generateSprintComparisonTable } from "./templates/workloadTable";
import fastifyStatic from "@fastify/static";
import * as path from "path";
import { BunS3StorageService } from "./infrastructure/s3/bun-s3-storage-service";

const config = getConfig();
const storageService = new BunS3StorageService(config.s3Config);

const fastify = Fastify({
  logger: {
    level: config.logLevel,
  },
});

errorHandler(fastify);

// Register static file serving
fastify.register(fastifyStatic, {
  root: path.join(process.cwd(), "public"),
  prefix: "/",
});

fastify.get("/", async (_request, reply) => {
  const comparisonData = await getSprintComparison(storageService);
  const html = generateSprintComparisonTable(comparisonData);
  return reply.type("text/html").send(html);
});

fastify.get("/health", async () => {
  return { status: "ok", timestamp: new Date().toISOString() };
});


const start = async () => {
  try {
    await fastify.listen({ port: config.port, host: config.host });
    console.log(`Server is running on http://${config.host}:${config.port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
