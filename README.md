# ADS_FB_Manager (ADS FB Project)

Modular Meta / Facebook Ads automation platform with a dedicated user bot portal (`apps/web`) and admin backoffice (`apps/admin`).

## Structure

- `apps/web` — User & Bot Portal (Port `3004`)
- `apps/admin` — Admin Backoffice (Port `3005`)
- `docker-compose.yml` — MariaDB (`3307`), Web (`3004`), Admin (`3005`)

## Quick Start

```bash
docker compose up -d --build
```
