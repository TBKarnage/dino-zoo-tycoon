# Dino Zoo Tycoon (`games.burks.pro/dino-zoo-tycoon/`)

A rounded-blocky 2.5D dinosaur zoo & egg-catching tycoon PWA built for iPad, phone, and desktop on `games.burks.pro`.

## Gameplay Highlights (`v1.1.0`)
- **Expanded Zookeeper Wardrobe:** Choose Boy or Girl Ranger, customize skin tone & hair color, and preview/unlock **10 outfits, 10 hats, and 6 backpacks & capes** live!
- **2-Wing Spacious Dino Zoo & Purchasable Exhibits:** Expand across **🌿 West Wing — Herbivore Valley** and **🥩 East Wing — Carnivore Canyon** with **12 total exhibit pits** (2 starter pits + 10 purchasable plots).
- **20 Dinosaur Species:** Hatch 10 Herbivores and 10 Carnivores across **Common, Rare, Epic, Legendary, and Mythic** tiers (including new species like Iguanodon, Coelophysis, Dilophosaurus, Pachycephalosaurus, Baryonyx, Allosaurus, Diplodocus, and Giganotosaurus).
- **Dinosaur Hunger & Full Lock:** Dinosaurs gradually get hungry—toss **Veggies** to herbivores or **Meat** to carnivores to fill their hunger meter. Once dinos are full, feeding is locked until they work up an appetite again!
- **Dedicated Hatchery Incubator Lab:** Walk into the gleaming science lab at the north end of the zoo (or tap **🧪 Hatchery Lab**) to warm eggs across up to **6 Lab Incubator Pods** and spin the *Price is Right*-style **Dino Shadow Wheel**.
- **Randomized Wild Egg Nesting Grounds & Upgradeable Egg Bag:** Every visit to the Wild Egg Area procedurally randomizes the biome, foliage, and wild egg locations. Upgrade your net (Lv.1–Lv.5) and expand your Egg Inventory Bag from **3 up to 5 slots**!
- **Balanced Visitors & VIP High Rollers:** Guests stroll at a balanced tycoon pace, container-carrying guests pay extra to feed hungry dinos, and rare **VIP** high rollers drop pocket cash as they walk.
- **Custom Dino Creator Lab:** Unlocking all 20 species opens the Custom Dino Lab with preset visitor ticket options.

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
  "description": "Catch mystery speckled eggs in randomized wild grounds, hatch 20 rounded-blocky dinos in your Hatchery Lab, and expand Herbivore Valley & Carnivore Canyon!"
}
```
