import {
  COSMETIC_ACCESSORIES,
  COSMETIC_HATS,
  COSMETIC_OUTFITS,
  NET_TIERS,
} from '../data/dinos'
import type {
  CosmeticAccessoryId,
  CosmeticHatId,
  CosmeticOutfitId,
  PlayerGender,
} from '../types/game'

export interface DrawCustomPlayerOptions {
  gender: PlayerGender
  skinTone?: string
  hairColor?: string
  hatId?: CosmeticHatId
  outfitId?: CosmeticOutfitId
  accessoryId?: CosmeticAccessoryId
  walkPhase?: number
  facing?: 1 | -1
  scale?: number
  netLevel?: number
  netSwingProgress?: number
}

const OUTLINE = '#1e293b'

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return [r, g, b]
  }
  const num = parseInt(clean.slice(0, 6), 16)
  if (Number.isNaN(num)) return [200, 200, 200]
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

/** Positive amount lightens toward white; negative amount darkens toward black. */
function shadeHex(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex)
  if (amount >= 0) {
    return `rgb(${clampByte(r + (255 - r) * amount)}, ${clampByte(g + (255 - g) * amount)}, ${clampByte(b + (255 - b) * amount)})`
  }
  const f = 1 + amount
  return `rgb(${clampByte(r * f)}, ${clampByte(g * f)}, ${clampByte(b * f)})`
}

function roundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  opts?: {
    stroke?: string
    lineWidth?: number
    highlightTop?: boolean
    shadowBottom?: boolean
  },
): void {
  const rad = Math.max(1.5, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2))
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, rad)
  ctx.fillStyle = fill
  ctx.fill()

  if (opts?.highlightTop) {
    ctx.save()
    ctx.clip()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)'
    ctx.fillRect(x, y, w, Math.max(2.2, h * 0.18))
    ctx.restore()
  }

  if (opts?.shadowBottom) {
    ctx.save()
    ctx.clip()
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)'
    ctx.fillRect(x, y + h - Math.max(2.5, h * 0.2), w, Math.max(2.5, h * 0.2))
    ctx.restore()
  }

  if (opts?.stroke !== undefined ? opts.stroke : OUTLINE) {
    const strokeCol = opts?.stroke ?? OUTLINE
    if (strokeCol) {
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, rad)
      ctx.strokeStyle = strokeCol
      ctx.lineWidth = opts?.lineWidth ?? 1.4
      ctx.stroke()
    }
  }
  ctx.restore()
}

interface OutfitPalette {
  torso: string
  trim: string
  pants: string
  boots: string
  bootSole: string
  sleeve: string
}

function getOutfitPalette(outfitId: CosmeticOutfitId): OutfitPalette {
  const item = COSMETIC_OUTFITS.find((o) => o.id === outfitId) ?? COSMETIC_OUTFITS[0]
  switch (outfitId) {
    case 'khaki':
      return {
        torso: item.primaryColor,
        trim: item.accentColor,
        pants: '#4d5d3b',
        boots: '#78350f',
        bootSole: '#451a03',
        sleeve: '#f5e6c8',
      }
    case 'camo':
      return {
        torso: item.primaryColor,
        trim: item.accentColor,
        pants: '#1e3a2f',
        boots: '#5c4033',
        bootSole: '#292524',
        sleeve: '#166534',
      }
    case 'ocean':
      return {
        torso: item.primaryColor,
        trim: '#38bdf8',
        pants: '#0f172a',
        boots: '#0e7490',
        bootSole: '#22d3ee',
        sleeve: '#0369a1',
      }
    case 'labcoat':
      return {
        torso: item.primaryColor,
        trim: item.accentColor,
        pants: '#334155',
        boots: '#1e293b',
        bootSole: '#94a3b8',
        sleeve: '#f1f5f9',
      }
    case 'medic':
      return {
        torso: item.primaryColor,
        trim: item.accentColor,
        pants: '#0f766e',
        boots: '#f8fafc',
        bootSole: '#cbd5e1',
        sleeve: '#0d9488',
      }
    case 'amber_tech':
      return {
        torso: '#1e293b',
        trim: item.primaryColor,
        pants: '#0f172a',
        boots: '#334155',
        bootSole: '#f59e0b',
        sleeve: '#334155',
      }
    case 'volcano':
      return {
        torso: item.primaryColor,
        trim: item.accentColor,
        pants: '#292524',
        boots: '#451a03',
        bootSole: '#f97316',
        sleeve: '#991b1b',
      }
    case 'arctic':
      return {
        torso: item.primaryColor,
        trim: item.accentColor,
        pants: '#1e3a8a',
        boots: '#475569',
        bootSole: '#e0f2fe',
        sleeve: '#3b82f6',
      }
    case 'cyber':
      return {
        torso: item.primaryColor,
        trim: item.accentColor,
        pants: '#0f172a',
        boots: '#1e293b',
        bootSole: '#22d3ee',
        sleeve: '#1e293b',
      }
    case 'royal':
      return {
        torso: item.primaryColor,
        trim: item.accentColor,
        pants: '#312e81',
        boots: '#4c1d95',
        bootSole: '#facc15',
        sleeve: '#5b21b6',
      }
  }
}

function drawBackAccessory(
  ctx: CanvasRenderingContext2D,
  accId: CosmeticAccessoryId,
  walkPhase: number,
  bobY: number,
): void {
  if (accId === 'none') return
  const acc = COSMETIC_ACCESSORIES.find((a) => a.id === accId)
  if (!acc) return

  ctx.save()
  ctx.translate(0, bobY)

  if (accId === 'gold_cape') {
    const sway = Math.sin(walkPhase) * 2.2
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(-8, -11)
    ctx.quadraticCurveTo(-22 - sway * 0.4, 2, -23 - sway, 17)
    ctx.quadraticCurveTo(-15 - sway * 0.5, 20, -6, 15)
    ctx.lineTo(-4, -10)
    ctx.closePath()
    ctx.fillStyle = acc.primaryColor
    ctx.fill()
    ctx.strokeStyle = acc.accentColor
    ctx.lineWidth = 2
    ctx.stroke()

    // Gold hem & clasp
    ctx.strokeStyle = OUTLINE
    ctx.lineWidth = 1.2
    ctx.stroke()
    roundedBox(ctx, -10, -12, 6, 4.5, 2, acc.accentColor)
    ctx.restore()
  } else if (accId === 'jetpack') {
    // Twin rocket thrusters
    roundedBox(ctx, -20, -11, 11, 17, 4, '#cbd5e1', { highlightTop: true })
    roundedBox(ctx, -18, -15, 7, 5, 2.5, acc.accentColor)
    roundedBox(ctx, -20, -8, 11, 4, 1.5, acc.primaryColor)
    // Nozzle
    roundedBox(ctx, -18, 5, 7, 4, 1.5, '#475569')
    // Animated exhaust flame
    const flicker = 0.75 + Math.abs(Math.sin(performance.now() * 0.02)) * 0.45
    ctx.fillStyle = '#f97316'
    ctx.beginPath()
    ctx.moveTo(-17.5, 9)
    ctx.lineTo(-14.5, 9 + 7 * flicker)
    ctx.lineTo(-11.5, 9)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.moveTo(-16.2, 9)
    ctx.lineTo(-14.5, 9 + 4 * flicker)
    ctx.lineTo(-12.8, 9)
    ctx.closePath()
    ctx.fill()
  } else if (accId === 'egg_satchel') {
    // Emerald incubator pack with clear dome & speckled egg inside
    roundedBox(ctx, -19, -11, 11, 16, 4.5, acc.primaryColor, {
      highlightTop: true,
      shadowBottom: true,
    })
    // Window frame
    roundedBox(ctx, -18, -8, 9, 10, 4.5, '#e0f2fe', { stroke: '#047857', lineWidth: 1.2 })
    // Mini speckled egg inside
    ctx.fillStyle = '#fef9c3'
    ctx.beginPath()
    ctx.ellipse(-13.5, -3, 3.2, 4, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#10b981'
    ctx.beginPath()
    ctx.arc(-14.5, -4, 0.9, 0, Math.PI * 2)
    ctx.arc(-12.5, -2, 0.8, 0, Math.PI * 2)
    ctx.fill()
    // Top handle
    roundedBox(ctx, -16, -13.5, 5, 3, 1.5, acc.accentColor)
  } else if (accId === 'fossil_pack') {
    // Amber specimen case with brass latches & glowing amber gem
    roundedBox(ctx, -19, -11, 11, 16, 3.5, acc.primaryColor, {
      highlightTop: true,
      shadowBottom: true,
    })
    roundedBox(ctx, -18, -7, 9, 4, 1.5, acc.accentColor)
    // Glowing amber gem
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(-13.5, 1, 2.2, 0, Math.PI * 2)
    ctx.fill()
  } else {
    // Explorer Backpack
    roundedBox(ctx, -19, -11, 11, 16, 4.5, acc.primaryColor, {
      highlightTop: true,
      shadowBottom: true,
    })
    // Rolled sleeping mat on top
    roundedBox(ctx, -19, -14.5, 11, 4.5, 2.2, '#f59e0b', { highlightTop: true })
    // Pocket & gold buckle
    roundedBox(ctx, -18, -5, 9, 7, 3, shadeHex(acc.primaryColor, -0.15))
    roundedBox(ctx, -15, -6, 3.5, 2.5, 1, acc.accentColor)
  }

  ctx.restore()
}

function drawLegsAndBoots(
  ctx: CanvasRenderingContext2D,
  palette: OutfitPalette,
  gender: PlayerGender,
  legSwing: number,
): void {
  const backY = 6 + legSwing * 0.45
  const frontY = 6 - legSwing * 0.45

  // Back leg & boot
  roundedBox(ctx, -9, backY, 8, 9, 3, shadeHex(palette.pants, -0.15))
  roundedBox(ctx, -9.5, backY + 7, 9, 6, 3, shadeHex(palette.boots, -0.15))
  roundedBox(ctx, -9.5, backY + 11, 9.5, 2.5, 1.2, palette.bootSole)

  // Front leg & boot
  roundedBox(ctx, 1, frontY, 8, 9, 3, palette.pants, { highlightTop: true })
  roundedBox(ctx, 0.5, frontY + 7, 9.5, 6, 3, palette.boots, { highlightTop: true })
  roundedBox(ctx, 0.5, frontY + 11, 10, 2.5, 1.2, palette.bootSole)

  // Subtle boot cuff / lace accent
  if (gender === 'girl') {
    roundedBox(ctx, 0.5, frontY + 6.5, 9, 2.2, 1, shadeHex(palette.trim, 0.15))
  }
}

function drawTorsoAndDetails(
  ctx: CanvasRenderingContext2D,
  outfitId: CosmeticOutfitId,
  palette: OutfitPalette,
  gender: PlayerGender,
  bobY: number,
): void {
  ctx.save()
  ctx.translate(0, bobY)

  // Main torso block
  roundedBox(ctx, -11, -12, 22, 20, 6.5, palette.torso, {
    highlightTop: true,
    shadowBottom: true,
  })

  // Girl tunic flare / hem accent
  if (gender === 'girl') {
    roundedBox(ctx, -12, 4, 24, 5, 2.5, shadeHex(palette.torso, -0.1))
  }

  // Outfit-specific custom art details
  if (outfitId === 'khaki') {
    // Cream shirt V-neck & safari vest pockets
    roundedBox(ctx, -4, -12, 8, 7, 2, '#fef3c7', { stroke: OUTLINE, lineWidth: 1 })
    roundedBox(ctx, -9, -4, 6, 5.5, 1.5, '#b45309')
    roundedBox(ctx, 3, -4, 6, 5.5, 1.5, '#b45309')
    // Belt + gold buckle
    roundedBox(ctx, -11, 2.5, 22, 4, 1.5, palette.trim)
    roundedBox(ctx, -2.5, 2, 5, 5, 1.2, '#fbbf24')
  } else if (outfitId === 'camo') {
    // Camo patches
    roundedBox(ctx, -8, -8, 6, 4.5, 2, '#4ade80', { stroke: '' })
    roundedBox(ctx, 2, -5, 7, 5, 2, '#14532d', { stroke: '' })
    roundedBox(ctx, -6, -1, 5, 4, 2, '#84cc16', { stroke: '' })
    // Tactical strap + belt
    roundedBox(ctx, -11, 2.5, 22, 4, 1.5, '#14532d')
    roundedBox(ctx, 3, -9, 5, 5, 2.5, '#86efac')
  } else if (outfitId === 'ocean') {
    // Wave stripe & silver zipper
    roundedBox(ctx, -11, -4, 22, 5, 2, palette.trim)
    roundedBox(ctx, -1.5, -11, 3, 14, 1.5, '#e2e8f0')
    roundedBox(ctx, -11, 2.5, 22, 3.8, 1.5, '#0f172a')
  } else if (outfitId === 'labcoat') {
    // Blue shirt + tie + coat lapels + pocket pens
    roundedBox(ctx, -4, -12, 8, 15, 2, '#e0f2fe', { stroke: '#94a3b8', lineWidth: 1 })
    roundedBox(ctx, -1.5, -11, 3, 10, 1.2, palette.trim)
    roundedBox(ctx, 4, -5, 5, 5.5, 1.5, '#e2e8f0')
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(5, -7, 1.5, 3)
    ctx.fillStyle = '#3b82f6'
    ctx.fillRect(7, -7, 1.5, 3)
  } else if (outfitId === 'medic') {
    // Stethoscope + heart-cross badge
    ctx.strokeStyle = '#1e293b'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(0, -8, 6.5, 0.1, Math.PI - 0.1)
    ctx.stroke()
    ctx.fillStyle = '#e2e8f0'
    ctx.beginPath()
    ctx.arc(0, -1.5, 2.3, 0, Math.PI * 2)
    ctx.fill()
    // White pocket with red cross
    roundedBox(ctx, 3.5, -5, 6, 5.5, 1.5, '#ffffff')
    ctx.fillStyle = '#f43f5e'
    ctx.fillRect(5.7, -4, 1.6, 3.5)
    ctx.fillRect(4.8, -3.1, 3.4, 1.6)
  } else if (outfitId === 'amber_tech') {
    // Glowing hexagonal amber core + shoulder armor
    roundedBox(ctx, -11, 2.5, 22, 4, 1.5, palette.trim)
    roundedBox(ctx, -4.5, -8, 9, 8, 3, '#f59e0b', { stroke: '#fef08a', lineWidth: 1.4 })
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(0, -4, 2.2, 0, Math.PI * 2)
    ctx.fill()
  } else if (outfitId === 'volcano') {
    // Molten gold chest vents & heavy belt
    roundedBox(ctx, -8, -8, 16, 3, 1.5, '#fbbf24')
    roundedBox(ctx, -6, -3, 12, 3, 1.5, '#f97316')
    roundedBox(ctx, -11, 2.5, 22, 4.5, 1.5, '#292524')
    roundedBox(ctx, -2.5, 2, 5, 5, 1.2, '#fbbf24')
  } else if (outfitId === 'arctic') {
    // Fluffy white fur trim at collar & hem + snowflake clasp
    roundedBox(ctx, -10, -13, 20, 5, 2.5, '#f8fafc')
    roundedBox(ctx, -11, 3, 22, 4.5, 2.2, '#f8fafc')
    roundedBox(ctx, -2.5, -6, 5, 5, 2.5, '#e0f2fe')
  } else if (outfitId === 'cyber') {
    // Neon cyan chest core & circuit stripes
    roundedBox(ctx, -10, -7, 20, 2.5, 1.2, '#22d3ee')
    roundedBox(ctx, -4, -9, 8, 7, 3, '#0891b2', { stroke: '#67e8f9', lineWidth: 1.4 })
    roundedBox(ctx, -11, 2.5, 22, 4, 1.5, '#0f172a')
    roundedBox(ctx, -2, 3, 4, 3, 1, '#22d3ee')
  } else if (outfitId === 'royal') {
    // Gold sash & jeweled medallion + ermine collar
    roundedBox(ctx, -10, -12.5, 20, 4.5, 2.2, '#fef9c3')
    ctx.save()
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(-8, -10)
    ctx.lineTo(8, 4)
    ctx.stroke()
    ctx.restore()
    roundedBox(ctx, -3, -5, 6, 6, 3, '#facc15')
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    ctx.arc(0, -2, 1.6, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

function drawHeadAndHair(
  ctx: CanvasRenderingContext2D,
  gender: PlayerGender,
  skinTone: string,
  hairColor: string,
  bobY: number,
): void {
  ctx.save()
  ctx.translate(0, bobY)

  const hairDark = shadeHex(hairColor, -0.22)
  const hairLight = shadeHex(hairColor, 0.25)

  // Back hair layer for girl (flowing locks / ponytail behind head)
  if (gender === 'girl') {
    roundedBox(ctx, -14.5, -26, 8, 17, 4, hairDark, { highlightTop: true })
    roundedBox(ctx, -13.5, -27, 6, 6, 3, '#f43f5e') // cute hair tie
  }

  // Neck connector
  roundedBox(ctx, -4, -14, 8, 5, 2, shadeHex(skinTone, -0.12), { stroke: '' })

  // Back ear
  roundedBox(ctx, -12.5, -23, 5, 6, 2.5, shadeHex(skinTone, -0.1))

  // Main rounded-blocky head
  roundedBox(ctx, -10.5, -31, 21, 20, 8, skinTone, {
    highlightTop: true,
    shadowBottom: true,
  })

  // Expressive face
  // Eyebrows
  ctx.strokeStyle = hairDark
  ctx.lineWidth = 1.6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-2.5, -24.5)
  ctx.lineTo(1, -25)
  ctx.moveTo(4.5, -25)
  ctx.lineTo(8, -24.5)
  ctx.stroke()

  // Eyes with white specular highlight
  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.ellipse(-0.5, -21, 2, 2.5, 0, 0, Math.PI * 2)
  ctx.ellipse(6.2, -21, 2, 2.5, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(0.1, -21.9, 0.85, 0, Math.PI * 2)
  ctx.arc(6.8, -21.9, 0.85, 0, Math.PI * 2)
  ctx.fill()

  // Eyelashes for girl
  if (gender === 'girl') {
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(-2.2, -22.5)
    ctx.lineTo(-3.4, -23.5)
    ctx.moveTo(7.9, -22.5)
    ctx.lineTo(9.1, -23.5)
    ctx.stroke()
  }

  // Cute rosy cheeks
  ctx.fillStyle = gender === 'girl' ? 'rgba(244, 63, 94, 0.38)' : 'rgba(244, 63, 94, 0.24)'
  ctx.beginPath()
  ctx.ellipse(-3, -17.5, 2.3, 1.4, 0, 0, Math.PI * 2)
  ctx.ellipse(8.2, -17.5, 2.3, 1.4, 0, 0, Math.PI * 2)
  ctx.fill()

  // Cheerful smile
  ctx.strokeStyle = '#7c2d12'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(3, -17.5, 2.8, 0.15, Math.PI - 0.15)
  ctx.stroke()

  // Front hair & bangs
  if (gender === 'girl') {
    roundedBox(ctx, -11, -33.5, 22, 8.5, 4, hairColor, { highlightTop: true })
    // Side-swept bangs
    roundedBox(ctx, -10.5, -28, 7, 5.5, 2.5, hairColor)
    roundedBox(ctx, 2, -28.5, 8.5, 4.5, 2.2, hairColor)
    // Hair shine
    roundedBox(ctx, -5, -31.5, 9, 2, 1, hairLight, { stroke: '' })
  } else {
    roundedBox(ctx, -11, -33.5, 22, 8, 4, hairColor, { highlightTop: true })
    // Spiky / tousled front tufts
    roundedBox(ctx, -9, -28.5, 6, 4.5, 2, hairColor)
    roundedBox(ctx, -2, -29, 7, 4.5, 2, hairColor)
    roundedBox(ctx, 5, -28.5, 5.5, 4, 2, hairColor)
    // Hair shine
    roundedBox(ctx, -4, -31.5, 8, 2, 1, hairLight, { stroke: '' })
  }

  ctx.restore()
}

function drawHat(
  ctx: CanvasRenderingContext2D,
  hatId: CosmeticHatId | undefined,
  bobY: number,
): void {
  if (!hatId) return
  const hat = COSMETIC_HATS.find((h) => h.id === hatId)
  if (!hat) return

  ctx.save()
  ctx.translate(0, bobY)

  if (hatId === 'safari') {
    // Pith helmet with leather band & gold paw emblem
    roundedBox(ctx, -15, -32, 30, 5, 2.5, hat.primaryColor, { shadowBottom: true })
    roundedBox(ctx, -11, -41, 22, 11, 5.5, hat.primaryColor, { highlightTop: true })
    roundedBox(ctx, -11, -34, 22, 3, 1, hat.accentColor)
    roundedBox(ctx, -2, -37.5, 5, 4, 2, '#fbbf24')
  } else if (hatId === 'snapback') {
    // Red cap, white front panel, curved bill
    roundedBox(ctx, -11, -39, 22, 10, 5, hat.primaryColor, { highlightTop: true })
    roundedBox(ctx, 0, -38, 10, 7, 3, hat.accentColor)
    roundedBox(ctx, 2, -32.5, 14, 4, 2, shadeHex(hat.primaryColor, -0.2))
    // Cute dino crest dot
    ctx.fillStyle = '#10b981'
    ctx.beginPath()
    ctx.arc(5, -34.5, 2, 0, Math.PI * 2)
    ctx.fill()
  } else if (hatId === 'beanie') {
    // Cozy ribbed beanie + pom-pom
    roundedBox(ctx, -11.5, -39.5, 23, 11, 5.5, hat.primaryColor, { highlightTop: true })
    roundedBox(ctx, -12, -32.5, 24, 5, 2.5, hat.accentColor)
    // Knit rib lines
    ctx.strokeStyle = hat.accentColor
    ctx.lineWidth = 1.3
    ctx.beginPath()
    ctx.moveTo(-4, -38.5)
    ctx.lineTo(-4, -33)
    ctx.moveTo(4, -38.5)
    ctx.lineTo(4, -33)
    ctx.stroke()
    // Pom-pom
    roundedBox(ctx, -4.5, -44.5, 9, 6.5, 3.2, '#f8fafc')
  } else if (hatId === 'goggles') {
    // Strap + twin reflective sky-blue goggles
    roundedBox(ctx, -11.5, -34, 23, 5, 2, hat.accentColor)
    roundedBox(ctx, -7, -36.5, 8.5, 7.5, 3.5, hat.primaryColor, {
      stroke: '#e2e8f0',
      lineWidth: 1.5,
    })
    roundedBox(ctx, 2, -36.5, 8.5, 7.5, 3.5, hat.primaryColor, {
      stroke: '#e2e8f0',
      lineWidth: 1.5,
    })
    // Lens glare
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillRect(-5, -35, 3, 1.8)
    ctx.fillRect(4, -35, 3, 1.8)
  } else if (hatId === 'fedora') {
    // Pinched brown fedora + amber ribbon + feather
    roundedBox(ctx, -15, -32, 30, 4.5, 2.2, shadeHex(hat.primaryColor, -0.15))
    roundedBox(ctx, -10, -40, 20, 10, 4, hat.primaryColor, { highlightTop: true })
    roundedBox(ctx, -10, -34.5, 20, 3, 1, hat.accentColor)
    // Feather tuck
    roundedBox(ctx, -11, -43, 4, 8, 2, '#ef4444')
  } else if (hatId === 'cowboy') {
    // Wide canyon brim + braided gold rope + star badge
    roundedBox(ctx, -17, -32, 34, 4.5, 2.2, hat.primaryColor)
    roundedBox(ctx, -10.5, -41, 21, 11, 4.5, hat.primaryColor, { highlightTop: true })
    roundedBox(ctx, -10.5, -34.5, 21, 3, 1, hat.accentColor)
    roundedBox(ctx, 0, -37.5, 4.5, 4.5, 1.5, '#fbbf24')
  } else if (hatId === 'hardhat') {
    // Yellow builder helmet + top ridge + glowing headlamp
    roundedBox(ctx, -12, -40, 24, 11, 5.5, hat.primaryColor, { highlightTop: true })
    roundedBox(ctx, -3, -42, 6, 4, 2, hat.accentColor)
    roundedBox(ctx, -12.5, -32, 26, 4, 2, hat.accentColor)
    // Headlamp
    roundedBox(ctx, 6, -37, 6, 5, 2, '#fef08a', { stroke: '#334155', lineWidth: 1.2 })
  } else if (hatId === 'tricera') {
    // Plush Triceratops hood with frill & 3 horns
    roundedBox(ctx, -14, -42, 10, 12, 5, hat.accentColor)
    roundedBox(ctx, -11.5, -39, 23, 10, 4.5, hat.primaryColor, { highlightTop: true })
    // Brow horns + nose horn
    roundedBox(ctx, 6, -42, 8, 3.8, 1.8, '#fef3c7')
    roundedBox(ctx, 10, -35, 6, 3.5, 1.7, '#fef3c7')
    // Cute plush eyes
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(3, -35.5, 1.7, 0, Math.PI * 2)
    ctx.fill()
  } else if (hatId === 'trex_hood') {
    // Plush T-Rex hood with white teeth along brow & dino eyes
    roundedBox(ctx, -12, -41, 25, 12, 5, hat.primaryColor, { highlightTop: true })
    roundedBox(ctx, -13, -37, 5, 8, 2.5, hat.accentColor)
    // Teeth along front brim
    ctx.fillStyle = '#ffffff'
    for (let tx = 0; tx <= 8; tx += 4) {
      ctx.beginPath()
      ctx.moveTo(tx, -30)
      ctx.lineTo(tx + 2, -26.5)
      ctx.lineTo(tx + 4, -30)
      ctx.closePath()
      ctx.fill()
    }
    // Dino eye on hood
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(4, -36.5, 2.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(4.5, -36.5, 1.2, 0, Math.PI * 2)
    ctx.fill()
  } else if (hatId === 'vip_tophat') {
    // Tall golden top hat with royal purple band & diamond
    roundedBox(ctx, -14, -32, 28, 4.5, 2, hat.primaryColor)
    roundedBox(ctx, -9.5, -46, 19, 15, 3.5, hat.primaryColor, { highlightTop: true })
    roundedBox(ctx, -9.5, -35.5, 19, 4, 1, hat.accentColor)
    roundedBox(ctx, -2, -35.5, 5, 4, 1, '#38bdf8')
  }

  ctx.restore()
}

function drawZookeeperNet(
  ctx: CanvasRenderingContext2D,
  netLevel: number,
  swingProgress: number,
): void {
  const net = NET_TIERS.find((n) => n.level === netLevel) ?? NET_TIERS[0]
  ctx.save()
  ctx.translate(14, -2)
  ctx.rotate(0.4 + swingProgress * 1.15)

  // Handle
  roundedBox(ctx, -2.2, -26, 4.8, 28, 2.2, net.handleColor, { highlightTop: true })

  // Woven mesh bag
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)'
  ctx.strokeStyle = net.rimColor
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.roundRect(-9.5, -41, 19, 16, 8)
  ctx.fill()
  ctx.stroke()

  // Inner mesh lines
  ctx.save()
  ctx.clip()
  ctx.strokeStyle = net.meshColor || 'rgba(148, 163, 184, 0.7)'
  ctx.lineWidth = 1
  for (let i = -6; i <= 6; i += 4) {
    ctx.beginPath()
    ctx.moveTo(i, -41)
    ctx.lineTo(i, -25)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-9, -35)
  ctx.lineTo(9, -35)
  ctx.moveTo(-9, -30)
  ctx.lineTo(9, -30)
  ctx.stroke()
  ctx.restore()

  ctx.restore()
}

export function drawCustomPlayer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  opts: DrawCustomPlayerOptions,
): void {
  const scale = opts.scale ?? 1
  const facing = opts.facing ?? 1
  const walk = opts.walkPhase ?? 0
  const legSwing = Math.sin(walk) * 4.5
  const bobY = Math.abs(Math.sin(walk)) * -1.4

  const outfitId: CosmeticOutfitId = opts.outfitId ?? 'khaki'
  const palette = getOutfitPalette(outfitId)
  const skinTone = opts.skinTone ?? '#fed7aa'
  const hairColor = opts.hairColor ?? (opts.gender === 'girl' ? '#7c2d12' : '#451a03')

  ctx.save()
  ctx.translate(cx, cy)

  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)'
  ctx.beginPath()
  ctx.ellipse(0, 20 * scale, 15.5 * scale, 6 * scale, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.scale(facing * scale, scale)

  // 1. Back accessory (backpack, egg carrier, fossil case, jetpack, cape)
  drawBackAccessory(ctx, opts.accessoryId ?? 'none', walk, bobY)

  // 2. Back arm (animated opposite to front leg)
  ctx.save()
  ctx.translate(-12, -8 + bobY)
  ctx.rotate(-legSwing * 0.06)
  roundedBox(ctx, -3, -2, 6, 12, 3, shadeHex(palette.sleeve, -0.15))
  roundedBox(ctx, -2.5, 8.5, 5, 4.5, 2.2, shadeHex(skinTone, -0.1))
  ctx.restore()

  // 3. Legs & boots
  drawLegsAndBoots(ctx, palette, opts.gender, legSwing)

  // 4. Torso & outfit details
  drawTorsoAndDetails(ctx, outfitId, palette, opts.gender, bobY)

  // 5. Head, expressive face, & hair
  drawHeadAndHair(ctx, opts.gender, skinTone, hairColor, bobY)

  // 6. Equipped hat
  drawHat(ctx, opts.hatId, bobY)

  // 7. Front arm + hand
  ctx.save()
  ctx.translate(11, -8 + bobY)
  ctx.rotate(legSwing * 0.06)
  roundedBox(ctx, -3, -2, 6, 12, 3, palette.sleeve, { highlightTop: true })
  roundedBox(ctx, -2.5, 8.5, 5, 4.5, 2.2, skinTone)
  ctx.restore()

  // 8. Zookeeper Net (when hunting wild eggs)
  if (opts.netLevel && opts.netLevel >= 1) {
    drawZookeeperNet(ctx, opts.netLevel, opts.netSwingProgress ?? 0)
  }

  ctx.restore()
}
