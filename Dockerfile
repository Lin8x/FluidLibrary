# syntax=docker/dockerfile:1.7
# FluidLibrary server + web app. Multi-stage, distroless, amd64 + arm64.

# --- 1. Web app (architecture-independent, built once on the build machine) ---
FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS node
FROM --platform=$BUILDPLATFORM rust:1-bookworm AS web
COPY --from=node /usr/local /usr/local
ARG WASM_BINDGEN=0.2.130
RUN rustup target add wasm32-unknown-unknown \
 && curl -fsSL "https://github.com/wasm-bindgen/wasm-bindgen/releases/download/${WASM_BINDGEN}/wasm-bindgen-${WASM_BINDGEN}-x86_64-unknown-linux-musl.tar.gz" \
    | tar -xz --strip-components=1 -C /usr/local/bin "wasm-bindgen-${WASM_BINDGEN}-x86_64-unknown-linux-musl/wasm-bindgen" \
 && npm install -g pnpm@10.28.0
WORKDIR /src
COPY . .
RUN --mount=type=cache,target=/usr/local/cargo/registry --mount=type=cache,target=/src/target \
    cd web && pnpm install --frozen-lockfile && pnpm run build

# --- 2. Server binary (built for the target architecture) ---
FROM rust:1-bookworm AS server
WORKDIR /src
COPY . .
RUN --mount=type=cache,target=/usr/local/cargo/registry --mount=type=cache,target=/src/target \
    cargo build --release --locked -p fluidlibrary-server \
 && cp target/release/fluidlibrary-server /fluidlibrary-server \
 && mkdir -p /data-empty

# --- 3. rclone for backup destinations (static binary) ---
FROM rclone/rclone:1 AS rclone

# --- 4. Runtime: distroless, non-root, no shell ---
FROM gcr.io/distroless/cc-debian12:nonroot
LABEL org.opencontainers.image.title="FluidLibrary" \
      org.opencontainers.image.description="Self-hosted sync server and web app for FluidLibrary" \
      org.opencontainers.image.source="https://github.com/Lin8x/FluidLibrary" \
      org.opencontainers.image.licenses="Apache-2.0"
COPY --from=server /fluidlibrary-server /usr/local/bin/fluidlibrary-server
COPY --from=rclone /usr/local/bin/rclone /usr/local/bin/rclone
COPY --from=web /src/web/dist /app/web
# distroless has no shell: create the data dir owned by nonroot so the volume is writable.
COPY --from=server --chown=65532:65532 /data-empty /data
ENV FL_DATA_DIR=/data FL_WEB_DIR=/app/web FL_PORT=8080
VOLUME ["/data"]
EXPOSE 8080
USER nonroot
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD ["/usr/local/bin/fluidlibrary-server", "healthcheck"]
ENTRYPOINT ["/usr/local/bin/fluidlibrary-server"]
