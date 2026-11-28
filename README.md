# Dino Zoo Tycoon (`games.burks.pro/dino-zoo-tycoon/`)

A rounded-blocky 2.5D dinosaur zoo & egg-catching tycoon PWA built for iPad, phone, and desktop on `games.burks.pro`.

## Gameplay Highlights (`v1.2.0`)
- **20 Dedicated Species Enclosures (10 Herbivores West + 10 Carnivores East):** Every one of the 20 dinosaurs has its own free, pre-built enclosure—no exhibit purchasing required! Walking up to an empty enclosure's signpost displays `"Sorry, we haven't found this dino yet!"`.
- **Max 3 Dinos per Enclosure & Selling:** Each enclosure holds up to 3 of its species. Sell dinos directly from any enclosure (double-tap confirm), and if you hatch a duplicate when its enclosure is already full (`3/3`), sell it right from the Hatching Wheel for bonus cash!
- **Wearable Dino Outfits & Expanded Zookeeper Wardrobe:** Dress up your dinosaurs in **9 fun outfits** (Bow Tie, Birthday Hat, Cool Shades, Pirate Bandana, Cozy Scarf, Mini Safari Hat, Royal Crown, Super Dino Cape) alongside Boy/Girl Rangers, Skin Tones, Hair Colors, **10 Outfits, 10 Hats, and 6 Packs & Capes**.
- **Off-Site Hatchery Lab (Button Travel):** Visit the dedicated science lab via the **`🧪 Go to Hatchery Lab`** button to incubate eggs in up to 6 Lab Pods and spin the *Price is Right*-style **Dino Shadow Wheel**.
- **Randomized Wild Egg Grounds & Upgradeable Egg Bag (Up to 5 Slots):** Every visit randomizes the biome, foliage, and wild egg nest positions. Upgrade your catching net (Lv.1–5) and Egg Bag up to 5 slots.
- **Relaxed Hunger System & Full Lock:** Dinosaurs gradually get hungry; once full, feeding is locked until they get hungry again.
- **30-Second Scaled Visitor Waves & VIP High Rollers:** A new wave of park guests arrives every **30 seconds**, growing larger the more unique dinosaurs you unlock!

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
  "description": "Catch speckled dino eggs in randomized wild grounds, hatch 20 rounded-blocky dinos in your Hatchery Lab, dress them in outfits, and grow your Dino Zoo!"
}
```
