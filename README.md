# Dino Zoo Tycoon (`games.burks.pro/dino-zoo-tycoon/`)

A rounded-blocky 2.5D dinosaur zoo & egg-catching tycoon PWA built for iPad, phone, and desktop on `games.burks.pro`.

## Gameplay Highlights (`v1.3.0`)
- **20 Dedicated Species Enclosures (10 Herbivores West + 10 Carnivores East) with 4-Sided Fences:** Every one of the 20 dinosaurs has its own free, fully fenced enclosure. Empty enclosures stay visually clean inside, and walking up to their signpost displays `"Sorry, we haven't found this dino yet!"`.
- **Unlockable Exhibit Decorations:** Unlock **8 rounded-blocky Exhibit Items** (Lush Palm Tree, Dino Flower Patch, Mini Bubble Volcano, Glowing Amber Fossil, Dino Bouncy Ball, Sparkling Waterfall, Mossy Stone Arch, Golden Dino Statue) and place up to 4 inside any unlocked dinosaur enclosure!
- **Dinosaur Fainting & Extra-Food Revival:** Dinosaurs slowly get hungry; if a dino's belly hits 0, it faints and stops attracting park visitors until you feed it extra food all the way back to **100% full**, resetting it to normal!
- **Persistent 10-Second Visitor Checks (+2% Chance per Level):** Every 10 seconds (without resetting while you play), visitors have a **10% chance at Level 1 (+2% on every level up)** to arrive in waves that scale up with your unlocked species.
- **Max 3 per Enclosure, Selling & Full-Enclosure Hatch Sell:** Sell dinos from any enclosure or right from the Hatching Wheel if an enclosure is already full (`3/3`).
- **Wearable Dino Outfits for Regular & Custom Dinos:** Dress up both regular dinosaurs and your **Custom Dinos** in **9 Dino Outfits** (Bow Tie, Birthday Hat, Cool Shades, Pirate Bandana, Cozy Scarf, Mini Safari Hat, Royal Crown, Super Dino Cape) alongside expanded Zookeeper outfits, hats, and packs.
- **Off-Site Hatchery Lab & Randomized Wild Egg Grounds:** Travel via button to the clean Hatchery Lab (up to 6 Lab Pods + Shadow Wheel) or to procedurally randomized Wild Egg Grounds with upgradeable nets (Lv.1–5) and Egg Bag (up to 5 slots).

## Development

```bash
npm install
npm test
npm run lint
npm run build
```

## `games.burks.pro` Hub Deployment Snippets

### 1. `games-hub/docker-compose.yml`
```yaml
  dino-zoo-tycoon:
    build:
      context: ../dino-zoo-tycoon
      args:
        VITE_PARENT_WEBHOOK_URL: ${VITE_PARENT_WEBHOOK_URL:-}
        VITE_PARENT_EMAIL: ${VITE_PARENT_EMAIL:-}
        VITE_PARENT_PIN: ${VITE_PARENT_PIN:-1234}
    container_name: dino-zoo-tycoon
    restart: unless-stopped
    expose:
      - "80"
```

### 2. `games-hub/nginx/default.conf`
```nginx
location = /dino-zoo-tycoon {
    return 301 /dino-zoo-tycoon/;
}

location /dino-zoo-tycoon/ {
    proxy_pass http://dino-zoo-tycoon:80/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

### 3. `games-hub/landing-page` Card Entry
```json
{
  "slug": "dino-zoo-tycoon",
  "title": "Dino Zoo Tycoon",
  "href": "/dino-zoo-tycoon/",
  "icon": "🦕",
  "description": "Catch speckled dino eggs in randomized wild grounds, hatch 20 rounded-blocky dinos, dress them in outfits, decorate their enclosures, and grow your Dino Zoo!"
}
```
