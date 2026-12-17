const clamp = (value) => Math.max(0, Math.min(1, value))
export const wrap = (value, count) => ((value % count) + count) % count

export function createPainter(canvas, count) {
  const context = canvas.getContext('2d')
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  const portrait = width <= height
  const density = Math.min(window.devicePixelRatio, 2, 2600 / Math.max(width, height))
  canvas.width = Math.round(width * density)
  canvas.height = Math.round(height * density)
  context.setTransform(density, 0, 0, density, 0, 0)

  const cx = width * (portrait ? 0.2 : 0.29)
  const cy = height * (portrait ? 0.52 : 0.5)
  const radius = width * (portrait ? 0.74 : 0.665)
  const radiusY = height * (portrait ? 0.46 : 0.825)
  const ratio = radiusY / radius
  const inner = radius * (portrait ? 0.49 : 0.625)
  const mid = (radius + inner) / 2
  const step = portrait ? 0.48 : Math.min(0.5, 0.29 + 0.061 * width / height)
  const gap = Math.min(radius, radiusY) * 0.012
  const outerAngle = step / 2 - Math.asin(gap / radius)
  const innerAngle = step / 2 - Math.asin(gap / inner)
  const slice = new Path2D()
  slice.arc(0, 0, radius, -outerAngle, outerAngle)
  slice.arc(0, 0, inner, innerAngle, -innerAngle, true)
  slice.closePath()

  function paintSlice(photo, offset, settled) {
    const angle = offset * step
    const focus = clamp(1 - Math.abs(offset))
    const highlight = settled * focus
    const zoom = 1 + 0.018 * focus + 0.09 * highlight
    const stretch = 1 + 0.055 * highlight
    context.save()
    context.translate(cx, cy)
    context.scale(1, ratio)
    context.rotate(angle)
    context.translate(mid, 0)
    context.scale(zoom, stretch)
    context.translate(-mid, 0)
    context.save()
    context.clip(slice)
    context.translate(mid, 0)

    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const span = Math.max(radius - inner * Math.cos(step / 2), 2 * radius * Math.sin(step / 2))
    const extent = Math.max(1 + (ratio - 1) * sin ** 2, 1 + (ratio - 1) * cos ** 2)
    const size = span * (extent + Math.abs((ratio - 1) * cos * sin)) * 1.06
    context.scale(1, zoom / stretch)
    context.rotate(-angle)
    context.scale(1, 1 / ratio)
    context.rotate(angle)
    if (photo.naturalWidth) {
      context.drawImage(photo, -size / 2, -size / 2, size, size)
    } else {
      context.fillStyle = '#204838'
      context.fillRect(-size, -size, size * 2, size * 2)
    }
    context.fillStyle = `rgba(2, 16, 12, ${(1 - focus) * (0.21 + 0.17 * settled)})`
    context.fillRect(-size, -size, size * 2, size * 2)
    context.restore()

    if (highlight > 0.01) {
      context.strokeStyle = `rgba(234, 199, 133, ${highlight})`
      context.lineWidth = portrait ? 1.2 : 1.6
      context.stroke(slice)
      context.beginPath()
      context.arc(0, 0, radius + Math.max(5, radius * 0.012), -step * 0.27, step * 0.27)
      context.stroke()
    }
    context.restore()
  }

  function draw(photos, turn, settled) {
    context.clearRect(0, 0, width, height)
    const center = Math.round(turn)
    const visible = Math.ceil(Math.PI / (2 * step))
    for (let i = -visible; i <= visible; i++) {
      if (i === 0 || Math.abs(i) > count / 2) continue
      const index = wrap(center + i, count)
      paintSlice(photos[index], center + i - turn, 0)
    }
    paintSlice(photos[wrap(center, count)], center - turn, settled)
  }

  function hitTest(event, turn) {
    const bounds = canvas.getBoundingClientRect()
    const x = (event.clientX - bounds.left - cx) / radius
    const y = (event.clientY - bounds.top - cy) / radiusY
    const distance = Math.hypot(x, y)
    if (x < 0 || distance < inner / radius - 0.025 || distance > 1.025) return null
    const item = Math.round(turn + Math.atan2(y, x) / step)
    return Math.abs(item - Math.round(turn)) <= count / 2 ? item : null
  }

  return { draw, hitTest, dragDistance: Math.max(85, Math.min(225, radiusY * step * 0.7)) }
}
