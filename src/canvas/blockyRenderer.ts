import {
  COSMETIC_ACCESSORIES,
  COSMETIC_HATS,
  COSMETIC_OUTFITS,
  DINO_BY_ID,
  NET_TIERS,
} from '../data/dinos'
import type {
  CosmeticAccessoryId,
  CosmeticHatId,
  CosmeticOutfitId,
  CustomDinoConfig,
  DinoFrame,
  DinoOutfitId,
  DinoSpecialFeature,
  EggSpeck,
  ExhibitDecorId,
  PlayerGender,
} from '../types/game'
import { drawCustomPlayer } from './playerRenderer'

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
  dinoOutfitId?: DinoOutfitId
  fainted?: boolean
}

export function drawBlockyDino(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: DrawDinoOptions,
): void {
  const scale = opts.scale ?? 1
  const facing = opts.facing ?? 1
  const fainted = Boolean(opts.fainted) && !opts.shadowOnly
  const walk = fainted ? 0 : (opts.walkPhase ?? 0)
  const bounce = fainted ? 0 : (opts.happyBounce ?? 0)
  const shadow = Boolean(opts.shadowOnly)
  const outfit = shadow ? 'none' : (opts.dinoOutfitId ?? 'none')

  const cMain = shadow ? '#0f172a' : opts.primaryColor
  const cSec = shadow ? '#0f172a' : opts.secondaryColor
  const cBelly = shadow ? '#0f172a' : opts.bellyColor
  const topHi = shadow ? undefined : 'rgba(255,255,255,0.24)'
  const botLo = shadow ? undefined : 'rgba(0,0,0,0.18)'

  ctx.save()
  ctx.translate(cx, cy - bounce)

  if (!shadow) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)'
    ctx.beginPath()
    ctx.ellipse(0, 22 * scale + bounce * 0.6, (fainted ? 28 : 24) * scale, 8 * scale, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.scale(facing * scale, scale)
  if (fainted) {
    ctx.translate(0, 12)
    ctx.rotate(-Math.PI * 0.48)
  }

  const legSwing = Math.sin(walk) * 3.8
  const frame = opts.frame
  const feature = opts.specialFeature ?? 'none'

  const bodyW =
    frame === 'tinyrex' || frame === 'coelophysis'
      ? 26
      : frame === 'trex' || frame === 'carno' || frame === 'giga' || frame === 'allo'
        ? 34
        : 31
  const bodyH = frame === 'longneck' || frame === 'whiplong' ? 22 : 21
  const bodyLeft = -bodyW / 2

  // 1. Back leg (deep 6px overlap inside torso so it never disconnects!)
  fillRoundedBlock(ctx, -12 - legSwing * 0.45, 2, 10, 20, 5, cSec, { bevelBottom: botLo })

  // 2. Tail (always overlaps 6px inside bodyLeft!)
  if (frame === 'ankylo' || feature === 'club_tail') {
    fillRoundedBlock(ctx, bodyLeft - 16, -4, 22, 10, 5, cMain, { bevelTop: topHi })
    fillRoundedBlock(ctx, bodyLeft - 24, -7, 14, 15, 7, cSec, {
      bevelTop: topHi,
      bevelBottom: botLo,
    })
  } else if (frame === 'whiplong' || frame === 'coelophysis') {
    fillRoundedBlock(ctx, bodyLeft - 24, -2, 30, 8.5, 4.2, cMain, {
      bevelTop: topHi,
      bevelBottom: botLo,
    })
  } else {
    fillRoundedBlock(ctx, bodyLeft - 14, -4, 20, 11, 5.5, cMain, {
      bevelTop: topHi,
      bevelBottom: botLo,
    })
  }

  // 3. Back plates / sail / ridge spines (always overlap 4–6px inside torso top y=-13!)
  if (frame === 'plates' || feature === 'back_plates') {
    fillRoundedBlock(ctx, -14, -22, 9, 13, 4, cSec, { bevelTop: topHi })
    fillRoundedBlock(ctx, -5, -25, 10, 16, 4.5, cSec, { bevelTop: topHi })
    fillRoundedBlock(ctx, 4, -21, 8, 12, 4, cSec, { bevelTop: topHi })
  } else if (frame === 'sail') {
    fillRoundedBlock(ctx, -15, -28, 26, 21, 10, cSec, { bevelTop: topHi })
  } else if (frame === 'giga') {
    fillRoundedBlock(ctx, -14, -19, 7, 10, 3.5, cSec)
    fillRoundedBlock(ctx, -6, -20, 7, 11, 3.5, cSec)
    fillRoundedBlock(ctx, 2, -19, 7, 10, 3.5, cSec)
  }

  // 4. Main Body Block
  fillRoundedBlock(ctx, bodyLeft, -13, bodyW, bodyH, 9, cMain, {
    bevelTop: topHi,
    bevelBottom: botLo,
  })

  if (!shadow) {
    fillRoundedBlock(ctx, bodyLeft + 5, -6, bodyW - 9, 12, 6, cBelly)
  }

  // Super Dino Cape draped over back!
  if (outfit === 'super_cape') {
    fillRoundedBlock(ctx, bodyLeft - 5, -12, bodyW * 0.72, 16, 7, '#dc2626', {
      bevelTop: 'rgba(255,255,255,0.22)',
      stroke: '#fbbf24',
      lineWidth: 1.8,
    })
  }

  // 5. Front leg (deep 6px overlap inside torso!)
  fillRoundedBlock(ctx, 3 + legSwing * 0.45, 2, 10, 20, 5, cMain, {
    bevelTop: topHi,
    bevelBottom: botLo,
  })

  // Anchor coordinates for Dino Outfits (hats, shades, bow tie, scarf)
  let headTopY = -26
  let headCenterX = 15
  let eyeX = 19
  let eyeY = -19.5
  let neckAnchorX = 10
  let neckAnchorY = -10

  // 6. Neck + Head + Arms (EVERY frame uses solid overlapping connectors!)
  if (frame === 'longneck' || frame === 'whiplong') {
    const neckH = frame === 'longneck' ? 28 : 24
    const neckX = frame === 'whiplong' ? 8 : 6
    // Neck deeply embedded down to y=-1 (12px inside body!)
    fillRoundedBlock(ctx, neckX, -10 - neckH, 11, neckH + 10, 5.5, cMain, { bevelTop: topHi })
    // Head overlaps top of neck by 5px
    const hY = -19 - neckH
    fillRoundedBlock(ctx, neckX - 1, hY, 20, 14, 6.5, cMain, {
      bevelTop: topHi,
      bevelBottom: botLo,
    })
    headTopY = hY
    headCenterX = neckX + 9
    eyeX = neckX + 12
    eyeY = hY + 6
    neckAnchorX = neckX + 5.5
    neckAnchorY = -10 - neckH + 10

    if (!shadow) {
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 2.3, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(eyeX + 0.7, eyeY - 0.7, 0.85, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (frame === 'trihorn') {
    // Solid neck bridge connecting body to frill & head
    fillRoundedBlock(ctx, 3, -16, 13, 15, 5, cMain)
    fillRoundedBlock(ctx, 4, -27, 14, 22, 7, cSec, { bevelTop: topHi })
    fillRoundedBlock(ctx, 8, -21, 22, 17, 7.5, cMain, { bevelTop: topHi, bevelBottom: botLo })
    // Rounded horns firmly rooted inside head!
    fillRoundedBlock(ctx, 20, -24, 12, 5, 2.5, shadow ? cMain : '#fef3c7')
    fillRoundedBlock(ctx, 25, -15, 8, 5, 2.5, shadow ? cMain : '#fef3c7')

    headTopY = -23
    headCenterX = 18
    eyeX = 20
    eyeY = -14
    neckAnchorX = 10
    neckAnchorY = -7

    if (!shadow) {
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 2.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(eyeX + 0.7, eyeY - 0.7, 0.85, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    const headY =
      frame === 'trex' || frame === 'carno' || frame === 'sail' || frame === 'giga' || frame === 'allo'
        ? -28
        : -25
    const headW =
      frame === 'giga'
        ? 29
        : frame === 'croc'
          ? 27
          : frame === 'trex' || frame === 'sail'
            ? 25
            : frame === 'allo'
              ? 24
              : 21
    const headH = frame === 'trex' || frame === 'giga' ? 19 : frame === 'croc' ? 15 : 16

    // SOLID NECK CONNECTOR BLOCK for EVERY single non-longneck dinosaur!
    // Spans from 6px inside head down to y=-2 (11px inside torso!) -> ZERO gaps ever!
    const neckTop = headY + headH - 6
    const neckHeight = Math.max(10, -2 - neckTop)
    fillRoundedBlock(ctx, 5, neckTop, 11, neckHeight, 5, cMain, { bevelTop: topHi })

    // Crest / Dome / Frill / Horns (all firmly overlapped into head!)
    if (frame === 'crest') {
      fillRoundedBlock(ctx, -2, headY - 6, 18, 9, 4.5, cSec, { bevelTop: topHi })
    } else if (frame === 'dome') {
      fillRoundedBlock(ctx, 7, headY - 8, 17, 13, 6.5, cSec, { bevelTop: topHi })
    } else if (frame === 'frill') {
      fillRoundedBlock(ctx, 2, headY + 2, 10, 16, 5, cSec)
      fillRoundedBlock(ctx, 10, headY - 7, 6, 10, 3, cSec)
      fillRoundedBlock(ctx, 17, headY - 6, 6, 9, 3, cSec)
    } else if (frame === 'carno' || frame === 'allo' || feature === 'crown_spikes') {
      fillRoundedBlock(ctx, 9, headY - 6, 6, 10, 3, cSec)
      fillRoundedBlock(ctx, 16, headY - 5, 6, 9, 3, cSec)
    } else if (
      frame === 'raptor' ||
      frame === 'sprinter' ||
      frame === 'coelophysis' ||
      feature === 'feathered_crest'
    ) {
      fillRoundedBlock(ctx, 4, headY - 5, 13, 8, 4, cSec)
    }

    // Main blocky head
    fillRoundedBlock(ctx, 5, headY, headW, headH, 7.5, cMain, {
      bevelTop: topHi,
      bevelBottom: botLo,
    })

    // Arms / Claws / Thumb Spike (all firmly rooted inside body!)
    if (frame === 'claws') {
      fillRoundedBlock(ctx, 10, -6, 14, 7, 3.5, cSec)
      fillRoundedBlock(ctx, 20, -7, 9, 3.2, 1.6, shadow ? cMain : '#fef08a')
      fillRoundedBlock(ctx, 21, -4.5, 9, 3.2, 1.6, shadow ? cMain : '#fef08a')
      fillRoundedBlock(ctx, 20, -2, 8, 3.2, 1.6, shadow ? cMain : '#fef08a')
    } else if (frame === 'iguanodon') {
      fillRoundedBlock(ctx, 10, -4, 12, 7, 3.5, cSec)
      fillRoundedBlock(ctx, 18, -9, 5, 8, 2.5, shadow ? cMain : '#fef3c7')
    } else if (
      frame === 'trex' ||
      frame === 'raptor' ||
      frame === 'tinyrex' ||
      frame === 'carno' ||
      frame === 'allo' ||
      frame === 'giga' ||
      frame === 'croc'
    ) {
      fillRoundedBlock(ctx, 10, -5, 10, 6.5, 3, cSec)
    }

    headTopY = headY
    headCenterX = 5 + headW * 0.48
    eyeX = frame === 'croc' ? 17 : 18.5
    eyeY = headY + 6.5
    neckAnchorX = 11
    neckAnchorY = neckTop + neckHeight * 0.45

    if (!shadow) {
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.arc(eyeX, eyeY, 2.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(eyeX + 0.8, eyeY - 0.8, 0.9, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // 7. Render Equipped Dino Outfits!
  if (outfit === 'bowtie') {
    fillRoundedBlock(ctx, neckAnchorX - 6, neckAnchorY - 2, 7, 6, 3, '#ef4444')
    fillRoundedBlock(ctx, neckAnchorX + 2, neckAnchorY - 2, 7, 6, 3, '#ef4444')
    fillRoundedBlock(ctx, neckAnchorX - 1, neckAnchorY - 1.5, 5, 5, 2.5, '#fef08a')
  } else if (outfit === 'scarf') {
    fillRoundedBlock(ctx, neckAnchorX - 7, neckAnchorY - 2, 16, 6, 3, '#06b6d4')
    fillRoundedBlock(ctx, neckAnchorX - 3, neckAnchorY - 2, 4, 6, 1.5, '#fef08a')
    fillRoundedBlock(ctx, neckAnchorX + 2, neckAnchorY + 2, 5, 10, 2.5, '#06b6d4')
  } else if (outfit === 'shades') {
    fillRoundedBlock(ctx, eyeX - 6, eyeY - 3, 12, 6, 2.5, '#0f172a', {
      stroke: '#38bdf8',
      lineWidth: 1.2,
    })
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.fillRect(eyeX - 3.5, eyeY - 1.5, 3, 1.5)
  } else if (outfit === 'pirate') {
    fillRoundedBlock(ctx, headCenterX - 9, headTopY - 2, 18, 6, 3, '#dc2626')
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(headCenterX - 4, headTopY + 1, 1.4, 0, Math.PI * 2)
    ctx.arc(headCenterX + 3, headTopY + 1, 1.4, 0, Math.PI * 2)
    ctx.fill()
    // Cute pirate eyepatch over eye
    fillRoundedBlock(ctx, eyeX - 3, eyeY - 2.8, 6.5, 5.5, 2.5, '#0f172a')
  } else if (outfit === 'party_hat') {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(headCenterX, headTopY - 14)
    ctx.lineTo(headCenterX + 7, headTopY + 1)
    ctx.lineTo(headCenterX - 7, headTopY + 1)
    ctx.closePath()
    ctx.fillStyle = '#ec4899'
    ctx.fill()
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(headCenterX, headTopY - 14, 3.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  } else if (outfit === 'ranger_hat') {
    fillRoundedBlock(ctx, headCenterX - 11, headTopY - 2, 22, 4, 2, '#92400e')
    fillRoundedBlock(ctx, headCenterX - 7, headTopY - 9, 14, 8, 4, '#fde68a', {
      bevelTop: 'rgba(255,255,255,0.35)',
    })
  } else if (outfit === 'crown') {
    fillRoundedBlock(ctx, headCenterX - 8, headTopY - 6, 16, 7.5, 2.5, '#fbbf24', {
      stroke: '#b45309',
      lineWidth: 1.4,
    })
    fillRoundedBlock(ctx, headCenterX - 7, headTopY - 10, 4, 5, 2, '#fbbf24')
    fillRoundedBlock(ctx, headCenterX - 2, headTopY - 11, 4, 6, 2, '#fbbf24')
    fillRoundedBlock(ctx, headCenterX + 3, headTopY - 10, 4, 5, 2, '#fbbf24')
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    ctx.arc(headCenterX, headTopY - 2.5, 2, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

export function getRenderOptionsForDino(
  speciesId: string,
  customConfig?: CustomDinoConfig,
  dinoOutfitId?: DinoOutfitId,
): DrawDinoOptions {
  if (customConfig) {
    return {
      frame: customConfig.frame,
      primaryColor: customConfig.primaryColor,
      secondaryColor: customConfig.secondaryColor,
      bellyColor: customConfig.bellyColor,
      scale: 1.12,
      specialFeature: customConfig.specialFeature,
      dinoOutfitId: dinoOutfitId ?? 'none',
    }
  }
  const sp = DINO_BY_ID[speciesId] ?? DINO_BY_ID.parasaurolophus
  return {
    frame: sp.frame,
    primaryColor: sp.primaryColor,
    secondaryColor: sp.secondaryColor,
    bellyColor: sp.bellyColor,
    scale: sp.sizeScale,
    dinoOutfitId: dinoOutfitId ?? 'none',
  }
}

export interface DrawHumanOptions {
  gender: PlayerGender
  skinTone?: string
  hairColor?: string
  hatId?: CosmeticHatId
  outfitId?: CosmeticOutfitId
  accessoryId?: CosmeticAccessoryId
  shirtColor?: string
  walkPhase?: number
  facing?: 1 | -1
  scale?: number
  netLevel?: number
  netSwingProgress?: number
  hasFoodContainer?: boolean
  isVip?: boolean
}

export function drawBlockyHuman(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: DrawHumanOptions,
): void {
  if (!opts.isVip && !opts.hasFoodContainer && !opts.shirtColor) {
    drawCustomPlayer(ctx, cx, cy, {
      gender: opts.gender,
      skinTone: opts.skinTone,
      hairColor: opts.hairColor,
      hatId: opts.hatId,
      outfitId: opts.outfitId,
      accessoryId: opts.accessoryId,
      walkPhase: opts.walkPhase,
      facing: opts.facing,
      scale: opts.scale,
      netLevel: opts.netLevel,
      netSwingProgress: opts.netSwingProgress,
    })
    return
  }

  const scale = opts.scale ?? 1
  const facing = opts.facing ?? 1
  const walk = opts.walkPhase ?? 0
  const legOffset = Math.sin(walk) * 4.5

  const outfit = opts.outfitId
    ? (COSMETIC_OUTFITS.find((o) => o.id === opts.outfitId) ?? COSMETIC_OUTFITS[0])
    : null
  const hat = opts.hatId ? COSMETIC_HATS.find((h) => h.id === opts.hatId) : null
  const acc = opts.accessoryId
    ? COSMETIC_ACCESSORIES.find((a) => a.id === opts.accessoryId)
    : null

  const torsoColor = opts.isVip
    ? '#f59e0b'
    : outfit
      ? outfit.primaryColor
      : (opts.shirtColor ?? '#3b82f6')
  const trimColor = opts.isVip ? '#7c3aed' : outfit ? outfit.accentColor : '#1e3a8a'
  const skinColor = opts.skinTone ?? '#fed7aa'
  const hairColor = opts.hairColor ?? (opts.gender === 'girl' ? '#7c2d12' : '#451a03')

  ctx.save()
  ctx.translate(cx, cy)

  ctx.fillStyle = opts.isVip ? 'rgba(245, 158, 11, 0.38)' : 'rgba(15, 23, 42, 0.22)'
  ctx.beginPath()
  ctx.ellipse(0, 20 * scale, 15 * scale, 6 * scale, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.scale(facing * scale, scale)

  // Backpacks / Capes
  if (acc && acc.id !== 'none') {
    if (acc.id === 'gold_cape') {
      fillRoundedBlock(ctx, -18, -11, 11, 24, 5, acc.primaryColor, {
        stroke: acc.accentColor,
        lineWidth: 1.5,
      })
    } else if (acc.id === 'jetpack') {
      fillRoundedBlock(ctx, -19, -12, 10, 18, 4.5, acc.primaryColor, {
        bevelTop: 'rgba(255,255,255,0.35)',
      })
      fillRoundedBlock(ctx, -17, 5, 6, 5, 2.5, acc.accentColor)
    } else {
      fillRoundedBlock(ctx, -18, -10, 10, 16, 4.5, acc.primaryColor, {
        bevelBottom: 'rgba(0,0,0,0.2)',
      })
      fillRoundedBlock(ctx, -17, -6, 8, 5, 2.5, acc.accentColor)
    }
  }

  // Legs
  fillRoundedBlock(ctx, -9, 6 + legOffset * 0.5, 8, 13, 4, '#334155', {
    bevelBottom: 'rgba(0,0,0,0.25)',
  })
  fillRoundedBlock(ctx, 1, 6 - legOffset * 0.5, 8, 13, 4, '#475569', {
    bevelBottom: 'rgba(0,0,0,0.25)',
  })

  // Torso
  fillRoundedBlock(ctx, -11, -12, 22, 20, 7, torsoColor, {
    bevelTop: 'rgba(255,255,255,0.25)',
    bevelBottom: 'rgba(0,0,0,0.18)',
  })
  fillRoundedBlock(ctx, -10, 2, 20, 4.5, 2, trimColor)
  if (outfit && (outfit.id === 'labcoat' || outfit.id === 'medic' || outfit.id === 'cyber')) {
    fillRoundedBlock(ctx, -3, -11, 6, 13, 3, trimColor)
  }

  // Back arm
  fillRoundedBlock(ctx, -15, -10 - legOffset * 0.35, 6, 14, 3, torsoColor)

  // Head
  fillRoundedBlock(ctx, -10, -30, 20, 19, 7.5, skinColor, {
    bevelTop: 'rgba(255,255,255,0.26)',
    bevelBottom: 'rgba(0,0,0,0.08)',
  })

  // Boy vs Girl rounded-blocky hair
  if (opts.gender === 'girl') {
    fillRoundedBlock(ctx, -14, -25, 6, 13, 3, hairColor)
    fillRoundedBlock(ctx, -10, -32, 20, 7, 3.5, hairColor)
  } else {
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
    if (hat.id === 'safari' || hat.id === 'fedora' || hat.id === 'cowboy') {
      const brimW = hat.id === 'cowboy' ? 32 : 28
      fillRoundedBlock(ctx, -brimW / 2, -31, brimW, 4.5, 2.2, hat.accentColor)
      fillRoundedBlock(ctx, -10, -39, 20, 10, 4.5, hat.primaryColor, {
        bevelTop: 'rgba(255,255,255,0.3)',
      })
    } else if (hat.id === 'snapback') {
      fillRoundedBlock(ctx, -10, -37, 20, 8, 4, hat.primaryColor)
      fillRoundedBlock(ctx, 2, -32, 13, 4, 2, hat.accentColor)
    } else if (hat.id === 'beanie') {
      fillRoundedBlock(ctx, -11, -38, 22, 10, 5, hat.primaryColor)
      fillRoundedBlock(ctx, -11, -31, 22, 4, 2, hat.accentColor)
      fillRoundedBlock(ctx, -4, -42, 8, 6, 3, hat.accentColor)
    } else if (hat.id === 'goggles') {
      fillRoundedBlock(ctx, -11, -33, 22, 5, 2.5, hat.accentColor)
      fillRoundedBlock(ctx, -7, -35, 8, 7, 3.5, hat.primaryColor, {
        stroke: '#ffffff',
        lineWidth: 1.2,
      })
      fillRoundedBlock(ctx, 2, -35, 8, 7, 3.5, hat.primaryColor, {
        stroke: '#ffffff',
        lineWidth: 1.2,
      })
    } else if (hat.id === 'hardhat') {
      fillRoundedBlock(ctx, -12, -39, 24, 11, 5.5, hat.primaryColor, {
        bevelTop: 'rgba(255,255,255,0.35)',
      })
      fillRoundedBlock(ctx, -13, -31, 27, 4, 2, hat.accentColor)
    } else if (hat.id === 'tricera') {
      fillRoundedBlock(ctx, -11, -38, 22, 9, 4.5, hat.primaryColor)
      fillRoundedBlock(ctx, 7, -41, 8, 4, 2, '#fef3c7')
      fillRoundedBlock(ctx, -6, -42, 7, 5, 2.5, hat.accentColor)
    } else if (hat.id === 'trex_hood') {
      fillRoundedBlock(ctx, -11, -40, 24, 12, 5, hat.primaryColor, {
        bevelTop: 'rgba(255,255,255,0.28)',
      })
      fillRoundedBlock(ctx, 6, -34, 9, 4, 2, '#ffffff')
      fillRoundedBlock(ctx, -13, -36, 5, 8, 2.5, hat.accentColor)
    } else if (hat.id === 'vip_tophat') {
      fillRoundedBlock(ctx, -13, -31, 26, 4, 2, hat.accentColor)
      fillRoundedBlock(ctx, -9, -44, 18, 14, 4, hat.primaryColor, {
        bevelTop: 'rgba(255,255,255,0.35)',
      })
    }
  }

  // Front arm
  fillRoundedBlock(ctx, 8, -10 + legOffset * 0.35, 6, 14, 3, torsoColor)

  // Visitor carrying Food Container
  if (opts.hasFoodContainer) {
    fillRoundedBlock(ctx, 6, -5, 14, 13, 4, '#14b8a6', {
      bevelTop: 'rgba(255,255,255,0.3)',
      stroke: '#0f766e',
      lineWidth: 1.5,
    })
    fillRoundedBlock(ctx, 5, -7, 16, 4, 2, '#fde047')
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(13, 1.5, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Zookeeper Net in hand
  if (opts.netLevel && opts.netLevel >= 1) {
    const net = NET_TIERS.find((n) => n.level === opts.netLevel) ?? NET_TIERS[0]
    const swing = opts.netSwingProgress ?? 0
    ctx.save()
    ctx.translate(14, -2)
    ctx.rotate(0.42 + swing * 1.15)
    fillRoundedBlock(ctx, -2, -26, 4.5, 28, 2, net.handleColor)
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)'
  ctx.beginPath()
  ctx.ellipse(0, radiusY * 0.95, radiusX * 0.9, radiusY * 0.28, 0, 0, Math.PI * 2)
  ctx.fill()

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

  ctx.save()
  buildEggPath()
  ctx.clip()

  ctx.fillStyle = 'rgba(203, 213, 225, 0.45)'
  ctx.beginPath()
  ctx.ellipse(radiusX * 0.28, radiusY * 0.25, radiusX * 0.85, radiusY * 0.9, 0, 0, Math.PI * 2)
  ctx.fill()

  for (const s of specks) {
    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.arc(s.nx * radiusX, s.ny * radiusY, Math.max(2, s.r * radiusX), 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
  ctx.beginPath()
  ctx.ellipse(-radiusX * 0.32, -radiusY * 0.35, radiusX * 0.18, radiusY * 0.28, -0.35, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  buildEggPath()
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 2.2
  ctx.stroke()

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
    ctx.strokeStyle = rimColor
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.ellipse(0, radiusY * 0.82, w * 1.02, radiusY * 0.32, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  ctx.restore()
}

export function drawExhibitDecoration(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  decorId: ExhibitDecorId,
  nowMs: number,
): void {
  ctx.save()
  ctx.translate(cx, cy)

  if (decorId === 'palm_tree') {
    fillRoundedBlock(ctx, -4, -14, 8, 22, 4, '#92400e')
    fillRoundedBlock(ctx, -18, -24, 18, 10, 5, '#16a34a', { bevelTop: '#4ade80' })
    fillRoundedBlock(ctx, 0, -24, 18, 10, 5, '#15803d', { bevelTop: '#4ade80' })
    fillRoundedBlock(ctx, -10, -30, 20, 10, 5, '#22c55e', { bevelTop: '#86efac' })
  } else if (decorId === 'flowers') {
    fillRoundedBlock(ctx, -14, -3, 28, 10, 5, '#15803d')
    const petals = [
      [-8, -5, '#f43f5e'],
      [0, -8, '#facc15'],
      [8, -4, '#ec4899'],
    ] as const
    for (const [px, py, col] of petals) {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(px, py, 4.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(px, py, 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (decorId === 'mini_volcano') {
    fillRoundedBlock(ctx, -16, -6, 32, 16, 8, '#57534e', { bevelBottom: '#292524' })
    fillRoundedBlock(ctx, -11, -16, 22, 14, 6, '#78716c')
    const glow = 0.75 + Math.sin(nowMs * 0.007) * 0.25
    fillRoundedBlock(ctx, -7, -18, 14, 7, 3.5, `rgba(249, 115, 22, ${glow})`)
    ctx.fillStyle = '#fde047'
    ctx.beginPath()
    ctx.arc(Math.sin(nowMs * 0.005) * 3, -22 - ((nowMs * 0.015) % 8), 2.3, 0, Math.PI * 2)
    ctx.fill()
  } else if (decorId === 'amber_fossil') {
    fillRoundedBlock(ctx, -12, -16, 24, 24, 9, '#f59e0b', {
      bevelTop: '#fde68a',
      stroke: '#92400e',
      lineWidth: 2,
    })
    fillRoundedBlock(ctx, -6, -9, 12, 10, 4, '#fef3c7')
  } else if (decorId === 'bouncy_ball') {
    const bounce = Math.abs(Math.sin(nowMs * 0.005)) * 5
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)'
    ctx.beginPath()
    ctx.ellipse(0, 7, 10, 4, 0, 0, Math.PI * 2)
    ctx.fill()
    fillRoundedBlock(ctx, -10, -13 - bounce, 20, 20, 10, '#ef4444', {
      bevelTop: 'rgba(255,255,255,0.35)',
    })
    fillRoundedBlock(ctx, -10, -6 - bounce, 20, 6, 3, '#fde047')
  } else if (decorId === 'waterfall') {
    fillRoundedBlock(ctx, -16, -18, 32, 26, 9, '#64748b', { bevelTop: '#94a3b8' })
    fillRoundedBlock(ctx, -7, -16, 14, 24, 5, '#38bdf8')
    fillRoundedBlock(ctx, -12, 3, 24, 9, 4.5, '#7dd3fc')
  } else if (decorId === 'stone_arch') {
    fillRoundedBlock(ctx, -16, -18, 9, 26, 4, '#78716c')
    fillRoundedBlock(ctx, 7, -18, 9, 26, 4, '#78716c')
    fillRoundedBlock(ctx, -18, -22, 36, 10, 5, '#a8a29e', { bevelTop: '#22c55e' })
  } else if (decorId === 'gold_trophy') {
    fillRoundedBlock(ctx, -10, 0, 20, 8, 4, '#92400e')
    fillRoundedBlock(ctx, -8, -18, 16, 18, 7, '#fbbf24', {
      bevelTop: '#fef08a',
      stroke: '#b45309',
      lineWidth: 1.5,
    })
  }

  ctx.restore()
}

