# Dino Zoo Tycoon (`games.burks.pro/dino-zoo-tycoon/`)

A rounded-blocky 2.5D dinosaur zoo & egg-catching tycoon PWA built for iPad, phone, and desktop on `games.burks.pro`.

## Gameplay Highlights
- **Choose Your Zookeeper & Wardrobe:** Start as a Boy or Girl Ranger and preview/unlock hats & outfits live.
- **Wild Egg Nesting Grounds & Upgradeable Nets:** Travel away from the park to catch mystery white eggs with randomized colored specks. Upgrade your net (Lv.1–Lv.5) to raise catch rates—higher-tier hidden dinosaurs are tougher to catch!
- **3-Slot Egg Bag & Incubators:** Hold up to 3 waiting eggs when your incubators are full (automatically locks the Egg Area button at `3/3`), and buy up to 4 Incubator Pods.
- **Price-is-Right Dino Shadow Wheel Cutscene:** When the top-screen alert announces an egg is ready, walk to the incubator to spin a pegged wheel showing **only dinosaur shadows**, revealing your dino and its **1–5 Star Rating** (**Common, Rare, Epic, Legendary, Mythic**).
- **Sunken Fenced Exhibit Pits, Signs & Diet Feeding:** Read each dinosaur's signpost name & real paleontology fact, and toss **Veggies** to vegetarians or **Meat** to carnivores.
- **Visitors, Container Feeders & VIP High Rollers:** Park guests pay per exhibit visited, guests carrying food containers pay extra to feed dinos, and rare **VIP** high rollers spend big while dropping cash bills from their pockets for you to pick up!
- **Level-Scaled Egg Rarity & Custom Dino Lab:** Level 1 cannot find high-tier dinos like T-Rex; leveling up lowers Common odds (and at very high levels, lowers Rare odds). Unlocking all 12 species opens the **Custom Dino Lab** with preset visitor ticket options.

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
  "description": "Catch mystery speckled eggs with your net, spin the shadow wheel to hatch Common to Mythic blocky dinos, and welcome VIP visitors!"
}
```
