import React, { useRef, useState } from 'react'

interface VirtualJoystickProps {
  onMove: (dx: number, dy: number) => void
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove }) => {
  const baseRef = useRef<HTMLDivElement | null>(null)
  const pointerIdRef = useRef<number | null>(null)
  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  })

  const maxRadius = 36

  const updateVector = (clientX: number, clientY: number) => {
    const el = baseRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const rawX = clientX - cx
    const rawY = clientY - cy
    const dist = Math.hypot(rawX, rawY)

    if (dist < 4) {
      setKnob({ x: 0, y: 0, active: true })
      onMove(0, 0)
      return
    }

    const clamped = Math.min(dist, maxRadius)
    const nx = rawX / dist
    const ny = rawY / dist
    const strength = clamped / maxRadius
    setKnob({ x: nx * clamped, y: ny * clamped, active: true })
    onMove(nx * strength, ny * strength)
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return
    pointerIdRef.current = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    updateVector(e.clientX, e.clientY)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return
    updateVector(e.clientX, e.clientY)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return
    pointerIdRef.current = null
    setKnob({ x: 0, y: 0, active: false })
    onMove(0, 0)
  }

  return (
    <div
      id="virtual-joystick"
      ref={baseRef}
      className={`joystick-base ${knob.active ? 'active' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Movement Joystick"
      role="application"
    >
      <div className="joystick-ring-marks" />
      <div
        className="joystick-knob"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  )
}
