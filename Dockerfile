FROM oven/bun:1.3.6 AS builder
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production
COPY . .
RUN bun run build
RUN bun build --compile --target bun src/index.ts --outfile sprint-visualizer

FROM debian:bookworm-slim AS runner
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=builder /app/sprint-visualizer /app/sprint-visualizer
COPY --from=builder /app/public /app/public
EXPOSE 3000
CMD ["./sprint-visualizer"]
