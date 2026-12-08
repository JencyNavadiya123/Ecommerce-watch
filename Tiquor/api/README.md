# Tiquor PHP + MySQL API

A tiny PHP API that serves the watch catalogue from MySQL, so the React app can
fetch products instead of importing `src/data/products.js`.

## Files
| File | Purpose |
|------|---------|
| `schema.sql`   | Creates the `tiquor` database + `products` table. Run once. |
| `seed.sql`     | 127 `INSERT`s generated from `products.js`. Run after schema. |
| `config.php`   | DB credentials, allowed CORS origins, admin token. **Edit this.** |
| `db.php`       | Shared connection + CORS + JSON helpers. |
| `products.php` | Public read API (list / filter / single). |
| `admin.php`    | Create / update / delete (needs `X-Admin-Token` header). |

## Setup (XAMPP on Windows)

1. **Start** Apache + MySQL in the XAMPP control panel.
2. **Create + seed the database.** In phpMyAdmin → SQL tab, paste and run
   `schema.sql`, then `seed.sql`.
   (Or from a shell: `mysql -u root < schema.sql && mysql -u root tiquor < seed.sql`.)
3. **Publish the API.** Copy this `api/` folder into XAMPP's web root, e.g.
   `C:\xampp\htdocs\tiquor-api\`.  *(You can also keep it here in the repo and
   copy on change, or point an Apache alias at it.)*
4. **Open** `config.php` and set a real `admin_token`. Defaults assume XAMPP's
   `root` user with no password.

## Try it

```
http://localhost/tiquor-api/products.php                 # all products (JSON)
http://localhost/tiquor-api/products.php?brand=Timex      # filter by brand
http://localhost/tiquor-api/products.php?gender=women
http://localhost/tiquor-api/products.php?slug=expedition-blue
```

### Admin (write) examples — send the token header

```bash
# create
curl -X POST http://localhost/tiquor-api/admin.php \
  -H "X-Admin-Token: change-me-please" -H "Content-Type: application/json" \
  --data '{"brand":"Timex","name":"New Diver","type":"Blue dial","mrp":50000,"price":35000,"image":"timex-blue","gender":"men"}'

# update
curl -X PUT "http://localhost/tiquor-api/admin.php?slug=new-diver" \
  -H "X-Admin-Token: change-me-please" -H "Content-Type: application/json" \
  --data '{"price":32000}'

# delete
curl -X DELETE "http://localhost/tiquor-api/admin.php?slug=new-diver" \
  -H "X-Admin-Token: change-me-please"
```

## Connecting the React app (next step)

1. Add to the Vite project's `.env`:
   ```
   VITE_API_URL=http://localhost/tiquor-api
   ```
2. In `ShopContext.jsx`, fetch `${VITE_API_URL}/products.php` on mount and share
   `products` / `loading` / `error`; components read products from `useShop()`
   instead of importing `src/data/products.js`.

The API returns each product already shaped like the frontend objects
(`id` = slug, `credit` decoded), so the `brand`, `price`, `image`-filename and
`gender` logic in the app keeps working — only the *source* of the array changes.
Note: `image` is still just the filename; the app builds the real path with
`SITE.productImagePath` and decides `fit` from the `.jpg`/`.png` extension, as it
does today.
