import { COSMETIC_HATS, COSMETIC_OUTFITS, DINO_BY_ID, NET_TIERS } from '../data/dinos'
import type {
  CosmeticHatId,
  CosmeticOutfitId,
  CustomDinoConfig,
  DinoFrame,
  DinoSpecialFeature,
  EggSpeck,
  PlayerGender,
} from '../types/game'

export function fillRoundedBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  options?: {
    bevelTop?: string
    bevelBottom?: string
    stroke?: string
    lineWidth?: number
  },
): void {
  const radius = Math.max(2, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2))
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, radius)
  ctx.fillStyle = fill
  ctx.fill()

  if (options?.bevelBottom) {
    ctx.save()
    ctx.clip()
    ctx.fillStyle = options.bevelBottom
    ctx.fillRect(x, y + h - Math.max(3, h * 0.2), w, Math.max(3, h * 0.2))
    ctx.restore()
  }

  if (options?.bevelTop) {
    ctx.save()
    ctx.clip()
    ctx.fillStyle = options.bevelTop
    ctx.fillRect(x, y, w, Math.max(2.5, h * 0.16))
    ctx.restore()
  }

  if (options?.stroke) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, radius)
    ctx.strokeStyle = options.stroke
    ctx.lineWidth = options.lineWidth ?? 2
    ctx.stroke()
  }
  ctx.restore()
}

export interface DrawDinoOptions {
  frame: DinoFrame
  primaryColor: string
  secondaryColor: string
  bellyColor: string
  scale?: number
  facing?: 1 | -1
  walkPhase?: number
  happyBounce?: number
  shadowOnly?: boolean
  specialFeature?: DinoSpecialFeature
}

export function drawBlockyDino(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: DrawDinoOptions,
): void {
  const scale = opts.scale ?? 1
  const facing = opts.facing ?? 1
  const walk = opts.walkPhase ?? 0
  const bounce = opts.happyBounce ?? 0
  const shadow = Boolean(opts.shadowOnly)

  const cMain = shadow ? '#0f172a' : opts.primaryColor
  const cSec = shadow ? '#0f172a' : opts.secondaryColor
  const cBelly = shadow ? '#0f172a' : opts.bellyColor
  const topHi = shadow ? undefined : 'rgba(255,255,255,0.24)'
  const botLo = shadow ? undefined : 'rgba(0,0,0,0.18)'

  ctx.save()
  ctx.translate(cx, cy - bounce)

  // Soft ground oval shadow (skip inside wheel slice silhouette)
  if (!shadow) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)'
    ctx.beginPath()
    ctx.ellipse(0, 22 * scale + bounce * 0.6, 24 * scale, 8 * scale, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.scale(facing * scale, scale)

  const legSwing = Math.sin(walk) * 4
  const frame = opts.frame
  const feature = opts.specialFeature ?? 'none'

  // Back leg
  fillRoundedBlock(ctx, -12 - legSwing * 0.5, 6, 10, 16, 5, cSec, { bevelBottom: botLo })
  // Tail
  if (frame === 'ankylo' || feature === 'club_tail') {
    fillRoundedBlock(ctx, -30, -4, 18, 10, 5, cMain, { bevelTop: topHi })
    fillRoundedBlock(ctx, -38, -7, 13, 15, 7, cSec, { bevelTop: topHi, bevelBottom: botLo })
  } else {
    fillRoundedBlock(ctx, -28, -2, 18, 11, 5.5, cMain, { bevelTop: topHi, bevelBottom: botLo })
  }

  // Back plates / sail features
  if (frame === 'plates' || feature === 'back_plates') {
    fillRoundedBlock(ctx, -14, -22, 9, 12, 4, cSec, { bevelTop: topHi })
    fillRoundedBlock(ctx, -3, -25, 10, 14, 4.5, cSec, { bevelTop: topHi })
    fillRoundedBlock(ctx, 8, -21, 8, 11, 4, cSec, { bevelTop: topHi })
  } else if (frame === 'sail') {
    fillRoundedBlock(ctx, -16, -28, 28, 20, 10, cSec, { bevelTop: topHi })
  }

  // Body block
  const bodyW = frame === 'tinyrex' ? 24 : frame === 'trex' || frame === 'carno' ? 32 : 30
  const bodyH = frame === 'longneck' ? 22 : 21
  fillRoundedBlock(ctx, -bodyW / 2, -13, bodyW, bodyH, 9, cMain, {
    bevelTop: topHi,
    bevelBottom: botLo,
  })

  // Belly patch
  if (!shadow) {
    fillRoundedBlock(ctx, -bodyW / 2 + 5, -6, bodyW - 8, 12, 6, cBelly)
  }

  // Front leg
  fillRoundedBlock(ctx, 3 + legSwing * 0.5, 6, 10, 16, 5, cMain, {
    bevelTop: topHi,
    bevelBottom: botLo,
  })

  // Neck + Head variations by rounded-blocky dino frame
  if (frame === 'longneck') {
    fillRoundedBlock(ctx, 6, -36, 11, 28, 5.5, cMain, { bevelTop: topHi })
    fillRoundedBlock(ctx, 5, -45, 19, 14, 7, cMain, { bevelTop: topHi, bevelBottom: botLo })
    if (!shadow) {
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.arc(17, -39, 2.3, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (frame === 'trihorn') {
    // Shield frill
    fillRoundedBlock(ctx, 4, -27, 14, 22, 7, cSec, { bevelTop: topHi })
    // Head
    fillRoundedBlock(ctx, 8, -21, 22, 17, 7.5, cMain, { bevelTop: topHi, bevelBottom: botLo })
    // Rounded horns!
    fillRoundedBlock(ctx, 21, -25, 11, 5, 2.5, shadow ? cMain : '#fef3c7')
    fillRoundedBlock(ctx, 26, -15, 7, 5, 2.5, shadow ? cMain : '#fef3c7')
    if (!shadow) {
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.arc(20, -14, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    const headY = frame === 'trex' || frame === 'carno' || frame === 'sail' ? -29 : -26
    const headW = frame === 'trex' ? 25 : frame === 'sail' ? 26 : 20
    const headH = frame === 'trex' ? 19 : 16

    // Crest / Horns / Plume
    if (frame === 'crest') {
      fillRoundedBlock(ctx, -2, headY - 7, 18, 8, 4, cSec, { bevelTop: topHi })
    } else if (frame === 'carno' || feature === 'crown_spikes') {
      fillRoundedBlock(ctx, 9, headY - 7, 6, 9, 3, cSec)
      fillRoundedBlock(ctx, 16, headY - 6, 6, 8, 3, cSec)
    } else if (frame === 'raptor' || frame === 'sprinter' || feature === 'feathered_crest') {
      fillRoundedBlock(ctx, 4, headY - 6, 12, 7, 3.5, cSec)
    }

    // Main blocky head
    fillRoundedBlock(ctx, 6, headY, headW, headH, 7.5, cMain, {
      bevelTop: topHi,
      bevelBottom: botLo,
    })

    // Tiny cute arms or giant peaceful claws
    if (frame === 'claws') {
      fillRoundedBlock(ctx, 11, -6, 14, 6, 3, cSec)
      fillRoundedBlock(ctx, 21, -9, 9, 3.5, 1.7, shadow ? cMain : '#fef08a')
      fillRoundedBlock(ctx, 21, -4, 9, 3.5, 1.7, shadow ? cMain : '#fef08a')
    } else if (frame === 'trex' || frame === 'raptor' || frame === 'tinyrex' || frame === 'carno') {
      fillRoundedBlock(ctx, 11, -5, 9, 6, 3, cSec)
    }

    if (!shadow) {
      // Cute eye + highlight
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.arc(19, headY + 6.5, 2.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(19.8, headY + 5.7, 0.9, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.restore()
}

export function getRenderOptionsForDino(
  speciesId: string,
  customConfig?: CustomDinoConfig,
): DrawDinoOptions {
  if (customConfig) {
    return {
      frame: customConfig.frame,
      primaryColor: customConfig.primaryColor,
      secondaryColor: customConfig.secondaryColor,
      bellyColor: customConfig.bellyColor,
      scale: 1.15,
      specialFeature: customConfig.specialFeature,
    }
  }
  const sp = DINO_BY_ID[speciesId] ?? DINO_BY_ID.parasaurolophus
  return {
    frame: sp.frame,
    primaryColor: sp.primaryColor,
    secondaryColor: sp.secondaryColor,
    bellyColor: sp.bellyColor,
    scale: sp.sizeScale,
  }
}

export interface DrawHumanOptions {
  gender: PlayerGender
  hatId?: CosmeticHatId
  outfitId?: CosmeticOutfitId
  shirtColor?: string
  hairColor?: string
  walkPhase?: number
  facing?: 1 | -1
  scale?: number
  netLevel?: number // If set, character holds their net!
  netSwingProgress?: number // 0..1
  hasFoodContainer?: boolean // Visitor carrying dino food container!
  isVip?: boolean // VIP High Roller!
}

export function drawBlockyHuman(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: DrawHumanOptions,
): void {
  const scale = opts.scale ?? 1
  const facing = opts.facing ?? 1
  const walk = opts.walkPhase ?? 0
  const legOffset = Math.sin(walk) * 4.5

  const outfit = opts.outfitId
    ? (COSMETIC_OUTFITS.find((o) => o.id === opts.outfitId) ?? COSMETIC_OUTFITS[0])
    : null
  const hat = opts.hatId ? COSMETIC_HATS.find((h) => h.id === opts.hatId) : null

  const torsoColor = opts.isVip
    ? '#f59e0b'
    : outfit
      ? outfit.primaryColor
      : (opts.shirtColor ?? '#3b82f6')
  const trimColor = opts.isVip
    ? '#7c3aed'
    : outfit
      ? outfit.accentColor
      : '#1e3a8a'
  const hairColor = opts.hairColor ?? (opts.gender === 'girl' ? '#7c2d12' : '#451a03')

  ctx.save()
  ctx.translate(cx, cy)

  // Ground shadow
  ctx.fillStyle = opts.isVip ? 'rgba(245, 158, 11, 0.38)' : 'rgba(15, 23, 42, 0.22)'
  ctx.beginPath()
  ctx.ellipse(0, 20 * scale, 15 * scale, 6 * scale, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.scale(facing * scale, scale)

  // Legs (rounded-blocky boots)
  fillRoundedBlock(ctx, -9, 6 + legOffset * 0.5, 8, 13, 4, '#334155', {
    bevelBottom: 'rgba(0,0,0,0.25)',
  })
  fillRoundedBlock(ctx, 1, 6 - legOffset * 0.5, 8, 13, 4, '#475569', {
    bevelBottom: 'rgba(0,0,0,0.25)',
  })

  // Torso (rounded block)
  fillRoundedBlock(ctx, -11, -12, 22, 20, 7, torsoColor, {
    bevelTop: 'rgba(255,255,255,0.25)',
    bevelBottom: 'rgba(0,0,0,0.18)',
  })
  // Belt / Vest detail
  fillRoundedBlock(ctx, -10, 2, 20, 4.5, 2, trimColor)

  // Back arm
  fillRoundedBlock(ctx, -15, -10 - legOffset * 0.35, 6, 14, 3, torsoColor)

  // Head (rounded-blocky cube with zero sharp corners!)
  fillRoundedBlock(ctx, -10, -30, 20, 19, 7.5, '#fed7aa', {
    bevelTop: 'rgba(255,255,255,0.28)',
    bevelBottom: 'rgba(0,0,0,0.08)',
  })

  // Boy vs Girl rounded-blocky hair
  if (opts.gender === 'girl') {
    // Side rounded ponytail + bangs
    fillRoundedBlock(ctx, -14, -25, 6, 13, 3, hairColor)
    fillRoundedBlock(ctx, -10, -32, 20, 7, 3.5, hairColor)
  } else {
    // Chunky boy explorer hair block
    fillRoundedBlock(ctx, -10, -32, 20, 6.5, 3.2, hairColor)
  }

  // Face / VIP Sunglasses
  if (opts.isVip) {
    fillRoundedBlock(ctx, -4, -23, 13, 5, 2.5, '#0f172a')
    fillRoundedBlock(ctx, -8, -38, 16, 8, 4, '#fbbf24', { stroke: '#92400e', lineWidth: 1.5 })
  } else {
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(0, -21, 1.8, 0, Math.PI * 2)
    ctx.arc(6, -21, 1.8, 0, Math.PI * 2)
    ctx.fill()
    // Rosy cheek
    if (opts.gender === 'girl') {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.35)'
      ctx.beginPath()
      ctx.arc(-2, -17.5, 2.2, 0, Math.PI * 2)
      ctx.arc(7.5, -17.5, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Hat cosmetics
  if (hat) {
    if (hat.id === 'safari' || hat.id === 'fedora') {
      fillRoundedBlock(ctx, -14, -31, 28, 4.5, 2.2, hat.accentColor)
      fillRoundedBlock(ctx, -10, -38, 20, 9, 4.5, hat.primaryColor, {
        bevelTop: 'rgba(255,255,255,0.3)',
      })
    } else if (hat.id === 'snapback') {
      fillRoundedBlock(ctx, -10, -37, 20, 8, 4, hat.primaryColor)
      fillRoundedBlock(ctx, 2, -32, 13, 4, 2, hat.accentColor)
    } else if (hat.id === 'tricera') {
      fillRoundedBlock(ctx, -11, -38, 22, 9, 4.5, hat.primaryColor)
      fillRoundedBlock(ctx, 7, -41, 8, 4, 2, '#fef3c7')
      fillRoundedBlock(ctx, -6, -42, 7, 5, 2.5, hat.accentColor)
    } else if (hat.id === 'vip_tophat') {
      fillRoundedBlock(ctx, -13, -31, 26, 4, 2, hat.accentColor)
      fillRoundedBlock(ctx, -9, -44, 18, 14, 4, hat.primaryColor, {
        bevelTop: 'rgba(255,255,255,0.35)',
      })
    }
  }

  // Front arm
  fillRoundedBlock(ctx, 8, -10 + legOffset * 0.35, 6, 14, 3, torsoColor)

  // Visitor carrying Food Container!
  if (opts.hasFoodContainer) {
    fillRoundedBlock(ctx, 6, -5, 14, 13, 4, '#14b8a6', {
      bevelTop: 'rgba(255,255,255,0.3)',
      stroke: '#0f766e',
      lineWidth: 1.5,
    })
    // Container lid + leaf/treat dot
    fillRoundedBlock(ctx, 5, -7, 16, 4, 2, '#fde047')
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(13, 1.5, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Zookeeper Net in hand (held out cleanly to the front so face & hat stay clear!)
  if (opts.netLevel && opts.netLevel >= 1) {
    const net = NET_TIERS.find((n) => n.level === opts.netLevel) ?? NET_TIERS[0]
    const swing = opts.netSwingProgress ?? 0
    ctx.save()
    ctx.translate(14, -2)
    ctx.rotate(0.42 + swing * 1.15)
    // Handle
    fillRoundedBlock(ctx, -2, -26, 4.5, 28, 2, net.handleColor)
    // Net Rim + Soft Rounded Bag
    ctx.strokeStyle = net.rimColor
    ctx.lineWidth = 3
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.beginPath()
    ctx.roundRect(-9, -40, 18, 16, 8)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  ctx.restore()

  // Floating VIP label above head (unflipped so text always reads left-to-right!)
  if (opts.isVip) {
    ctx.save()
    const bob = Math.sin(Date.now() * 0.006) * 3
    const bx = cx
    const by = cy - 52 * scale + bob
    fillRoundedBlock(ctx, bx - 20, by - 10, 40, 18, 7, '#fbbf24', {
      stroke: '#78350f',
      lineWidth: 2,
    })
    ctx.fillStyle = '#451a03'
    ctx.font = '900 11px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('VIP', bx, by)
    ctx.restore()
  }
}

export function drawSpeckledEgg(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radiusX: number,
  radiusY: number,
  specks: EggSpeck[],
  options?: {
    wobbleRad?: number
    netOverlay?: { rimColor: string; meshColor: string }
  },
): void {
  ctx.save()
  ctx.translate(cx, cy)
  if (options?.wobbleRad) {
    ctx.rotate(options.wobbleRad)
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)'
  ctx.beginPath()
  ctx.ellipse(0, radiusY * 0.95, radiusX * 0.9, radiusY * 0.28, 0, 0, Math.PI * 2)
  ctx.fill()

  // Egg silhouette path (slightly narrower top than bottom)
  const buildEggPath = () => {
    ctx.beginPath()
    ctx.moveTo(0, -radiusY)
    ctx.bezierCurveTo(
      radiusX * 0.85,
      -radiusY * 0.95,
      radiusX * 1.08,
      radiusY * 0.15,
      radiusX * 0.78,
      radiusY * 0.78,
    )
    ctx.bezierCurveTo(
      radiusX * 0.45,
      radiusY * 1.05,
      -radiusX * 0.45,
      radiusY * 1.05,
      -radiusX * 0.78,
      radiusY * 0.78,
    )
    ctx.bezierCurveTo(
      -radiusX * 1.08,
      radiusY * 0.15,
      -radiusX * 0.85,
      -radiusY * 0.95,
      0,
      -radiusY,
    )
    ctx.closePath()
  }

  buildEggPath()
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  // Clip specks inside white shell
  ctx.save()
  buildEggPath()
  ctx.clip()

  // Soft 3D shading on right/bottom edge
  ctx.fillStyle = 'rgba(203, 213, 225, 0.45)'
  ctx.beginPath()
  ctx.ellipse(radiusX * 0.28, radiusY * 0.25, radiusX * 0.85, radiusY * 0.9, 0, 0, Math.PI * 2)
  ctx.fill()

  // Colored specks!
  for (const s of specks) {
    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.arc(s.nx * radiusX, s.ny * radiusY, Math.max(2, s.r * radiusX), 0, Math.PI * 2)
    ctx.fill()
  }

  // Gloss highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
  ctx.beginPath()
  ctx.ellipse(-radiusX * 0.32, -radiusY * 0.35, radiusX * 0.18, radiusY * 0.28, -0.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Crisp soft outline
  buildEggPath()
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2.2
  ctx.stroke()

  // Optional shaking net draped over the egg!
  if (options?.netOverlay) {
    const { rimColor } = options.netOverlay
    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.lineWidth = 2
    const w = radiusX * 1.35
    const h = radiusY * 1.25
    ctx.beginPath()
    ctx.roundRect(-w, -h * 0.9, w * 2, h * 1.85, 16)
    ctx.fillStyle = 'rgba(254, 249, 195, 0.24)'
    ctx.fill()
    // Mesh criss-cross lines
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath()
      ctx.moveTo(i * (w * 0.42), -h * 0.85)
      ctx.lineTo(i * (w * 0.42), h * 0.9)
      ctx.stroke()

      ctx.beginPath()
      ctx.moveTo(-w * 0.95, i * (h * 0.36))
      ctx.lineTo(w * 0.95, i * (h * 0.36))
      ctx.stroke()
    }
    // Net hoop rim at base
    ctx.strokeStyle = rimColor
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.ellipse(0, radiusY * 0.82, w * 1.02, radiusY * 0.32, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  ctx.restore()
}
