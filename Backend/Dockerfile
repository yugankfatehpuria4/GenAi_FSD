# ─────────────────────────────────────────────────────────────────────────────
# Backend image: Node + Tectonic (LaTeX engine for the ATS resume pipeline).
#
# Tectonic is a single static binary, so it installs cleanly into a slim image —
# this is what makes the resume PDF feature portable off the developer's Mac.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:20-slim

# Runtime libs Tectonic needs, plus CA certs for its package downloads.
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      libfontconfig1 \
      libgraphite2-3 \
      libharfbuzz0b \
      libicu72 \
      libssl3 \
    && rm -rf /var/lib/apt/lists/*

# Install the Tectonic binary.
ARG TECTONIC_VERSION=0.15.0
RUN curl -fsSL "https://github.com/tectonic-typesetting/tectonic/releases/download/tectonic%40${TECTONIC_VERSION}/tectonic-${TECTONIC_VERSION}-x86_64-unknown-linux-gnu.tar.gz" \
      | tar -xz -C /usr/local/bin tectonic \
    && chmod +x /usr/local/bin/tectonic \
    && tectonic --version

WORKDIR /app

# Install dependencies first so Docker caches this layer across code changes.
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Warm Tectonic's font/package cache at build time so the first user request
# isn't slowed down by a cold download.
RUN printf '\\documentclass{article}\\begin{document}warmup\\end{document}' > /tmp/warm.tex \
    && tectonic /tmp/warm.tex --outdir=/tmp || true \
    && rm -f /tmp/warm.*

# Run as the unprivileged user that the node image already provides.
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
