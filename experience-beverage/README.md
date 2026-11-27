# Experience Beverage

Internal beverage ordering for two meeting-room tablets and one receiving desk. This is the first application in the Experience App Suite.

| Surface | URL |
|---|---|
| Ordering portal | http://192.168.6.237:9191 |
| Receiving portal | http://192.168.6.237:9292 |

PostgreSQL and the API stay on the Docker network. Each portal proxies `/api` to the backend. Only the receiving portal proxies Socket.IO.

## What you need

- Docker with Compose v2
- Ports 9191 and 9292 free on the server
- The server reachable by the tablets and the receiving PC at `192.168.6.237`

## First-time setup

From this folder:

```powershell
copy .env.example .env
```

Edit `.env` and replace every `replace-with` value. Use long passwords. Avoid `@`, `:`, and spaces in `POSTGRES_PASSWORD`.

```powershell
docker compose up -d --build
```

Then open the receiving portal, sign in, and in Settings:

1. Add the beverages the tablets should offer.
2. Open the ordering portal once on each tablet so it registers.
3. Match the tablet code shown on the tablet with the code in Settings.
4. Name tablet 1 `ARRI Conference` and assign room ARRI Conference.
5. Name tablet 2 `Executive Conference` and assign room Executive Meeting Room.

Until a tablet is assigned, it stays on the waiting screen. The room cannot be chosen from the ordering screen.

Seeded rooms are ARRI Conference (`arri`) and Executive Meeting Room (`executive`). The menu starts empty on purpose.

## Everyday operation

```powershell
docker compose up -d
docker compose ps
docker compose logs -f backend
docker compose stop
docker compose down
```

`docker compose down` keeps the database volume. `docker compose down -v` deletes every order, tablet, and menu item.

Orders are stored before the receiving desk is notified. Refreshing the desk reloads them from PostgreSQL. Times on screen are Asia/Kolkata. The database stores UTC.

## Backups

```powershell
docker compose exec -T postgres pg_dump -U beverage -d experience_beverage > beverage-backup.sql
```

Use the `POSTGRES_USER` and `POSTGRES_DB` values from `.env` if you changed them.

Restore into the existing database:

```powershell
docker compose stop backend ordering-portal receiving-portal
Get-Content beverage-backup.sql | docker compose exec -T postgres psql -U beverage -d experience_beverage
docker compose start backend ordering-portal receiving-portal
```

A clean restore is safer when the backup includes `DROP` statements from `pg_dump`. Stop the app first so nothing writes during the restore.

## Tablet notes

Each tablet stores its identity in the browser’s local storage. Do not clone a tablet image after that identity has been created, or both tablets will be the same device. Clearing the site data makes the tablet register as a new device, and it must be assigned again.

If a submit fails because the network blipped, use the same Review screen and submit again. The tablet reuses the submission key until the order is accepted.

## Deployment checklist

- `.env` exists only on the server and is not committed.
- `docker compose ps` shows all four services healthy.
- http://192.168.6.237:9191 opens on both tablets.
- http://192.168.6.237:9292 asks for the staff password.
- Each tablet code is assigned to the correct room.
- A test order from each room appears on the desk without a refresh.
- Marking an order delivered removes it from the queue and keeps it in History.
- After `docker compose restart`, the test orders are still in History.
