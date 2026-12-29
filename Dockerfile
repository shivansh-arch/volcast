# Packs everything volcast needs into one image, so it runs the same way on every computer.
#   docker build -t volcast .
#   docker run -p 8000:80 volcast
# Then open http://localhost:8000

# Stage 1: build the page. It needs Node, but only here. We keep just the finished files.
FROM node:24-slim AS page
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web .
RUN npm run build

# Stage 2: the server. This is the image that runs.
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_NO_CACHE=1

# The packages come first. They rarely change, so Docker can reuse this step next time.
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

# Then our own code and the page.
COPY README.md ./
COPY src src
RUN uv sync --locked --no-dev
COPY --from=page /web/dist web/dist

# Download last month's prices now, so that the first visitor doesn't have to wait for them.
RUN .venv/bin/python -m volcast.save_prices

# 0.0.0.0 lets people in from outside the container. 80 is the usual port for a website.
ENV HOST=0.0.0.0 PORT=80
CMD [".venv/bin/volcast"]
