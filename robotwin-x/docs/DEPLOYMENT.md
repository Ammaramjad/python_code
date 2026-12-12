# Deployment notes

Target sketch: the Synology DS1525+ serves the static web bundle and the API on the LAN. An RTX 4080 SUPER workstation would run training jobs later. Nothing in this repository connects to that GPU.

`docker-compose.yml` publishes the web UI on port 8080 and binds Postgres, Redis, and the API to `127.0.0.1`. Put a TLS reverse proxy on the NAS in front of the web port only. Do not forward DSM (5000/5001), Postgres 5432, Redis 6379, or the API to the public internet.

Secrets belong in an env file (`POSTGRES_PASSWORD`), not in the compose file. The development API still uses SQLite even inside its container (`RTX_DB`). Applying `deploy/schema.sql` is left to the Postgres image entrypoint when that service is started; the API will not read Postgres until a later change says so.

This environment did not build or run the containers.
