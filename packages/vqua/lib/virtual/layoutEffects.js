const pending = new Map()
let flushing = false

function queueLayoutEffects(instance, flush) {
  pending.set(instance, flush)
}

function flushLayoutEffects() {
  if (flushing || pending.size === 0) return
  flushing = true
  const updates = new Map()

  try {
    for (const [instance, flush] of pending) {
      pending.delete(instance)
      const count = (updates.get(instance) || 0) + 1
      if (count > 50) throw new Error('Too many updates from a layout effect')
      updates.set(instance, count)
      flush()
    }
  } finally {
    pending.clear()
    flushing = false
  }
}

module.exports = { queueLayoutEffects, flushLayoutEffects }
