import Fastify from "fastify";
import { getConfig } from "./config";
import { getWorkloadData, getSprintComparison } from "./use-cases/getWorkloadData";
import { errorHandler } from "./plugins/errorHandler";
import { generateWorkloadTable, generateSprintComparisonTable } from "./templates/workloadTable";
import fastifyStatic from "@fastify/static";
import * as path from "path";

const config = getConfig();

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

fastify.get("/", async (request, reply) => {
  const workloadData = getWorkloadData();
  const html = generateWorkloadTable(workloadData);
  return reply.type("text/html").send(html);
});

fastify.get("/comparison", async (request, reply) => {
  const comparisonData = getSprintComparison();
  const html = generateSprintComparisonTable(comparisonData);
  return reply.type("text/html").send(html);
});

fastify.get("/health", async (request, reply) => {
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
