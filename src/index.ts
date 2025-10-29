import Fastify from "fastify";
import { getConfig } from "./config";
import { getWorkloadData } from "./use-cases/getWorkloadData";
import { errorHandler } from "./plugins/errorHandler";
import { generateWorkloadTable } from "./templates/workloadTable";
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
  return reply.sendFile("index.html");
});

fastify.get("/health", async (request, reply) => {
  return { status: "ok", timestamp: new Date().toISOString() };
});

fastify.get("/workload", async (request, reply) => {
  const showChanges = (request.query as any)?.showChanges === "true";
  const workloadData = getWorkloadData(showChanges);

  // Check if it's an HTMX request
  const isHtmxRequest = request.headers["hx-request"] === "true";

  if (isHtmxRequest) {
    // Return HTML for HTMX
    return generateWorkloadTable(workloadData);
  }

  // Return JSON for regular requests
  return workloadData;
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
