# Deploy KINGNO1.COM on AWS Lightsail

This deployment runs the static website, booking API, and PostgreSQL together
on a Lightsail Linux instance. Caddy serves the site, proxies `/api/` to the
API, and obtains HTTPS certificates after DNS points at the server.

## Before deploying

1. Create an Ubuntu Lightsail instance and attach a static IP.
2. In its networking settings, allow inbound TCP ports 22, 80, and 443.
3. Point the `kingno1.com` and `www.kingno1.com` DNS A records to that static IP.
4. Install Docker Engine and the Docker Compose plugin on the instance.
5. Clone this repository onto the instance.
6. From the repository root, copy `deploy/aws/.env.example` to `deploy/aws/.env`.
   Replace every placeholder. Keep `.env` private and do not commit it.
7. Choose an SMTP account for booking notifications. Replit's connected Gmail
   service is not available on AWS; both booking and route-rate emails use the
   SMTP settings in `.env`. The recipient remains the configured KINGNO1
   booking inbox.

Use URL-safe letters and numbers in `POSTGRES_PASSWORD`, since the password is
also included in the PostgreSQL connection URL.

## Start the services

From the repository root on the Lightsail server:

```sh
docker compose --env-file deploy/aws/.env -f deploy/aws/docker-compose.yml up -d --build
```

Check service status and logs:

```sh
docker compose --env-file deploy/aws/.env -f deploy/aws/docker-compose.yml ps
docker compose --env-file deploy/aws/.env -f deploy/aws/docker-compose.yml logs -f api web
```

After DNS has propagated, verify:

- `https://kingno1.com/`
- `https://kingno1.com/api/healthz`
- A booking enquiry and a route-rate request, including receipt of both emails

## Notes

- PostgreSQL data is held in the `postgres_data` Docker volume. Back it up
  regularly before updating or replacing the instance.
- The SQL initializer runs only when the PostgreSQL volume is first created.
- The current Replit database is not copied automatically; export and import
  any existing booking records separately before switching production traffic.
- The Lightsail instance must remain running for this single-server setup.
