const Component = require('./Component')

let currentFrame = null

function useSlot(kind, create) {
  const frame = currentFrame
  if (!frame) throw new Error('Hooks must be called while rendering a functional component')

  const index = frame.index++
  let slot = frame.slots[index]

  if (!slot) {
    if (frame.instance.slots) throw new Error('Hook order changed between renders')
    slot = frame.slots[index] = { kind, ...create(frame.instance, index) }
  }

  if (slot.kind !== kind) throw new Error('Hook order changed between renders')

  return slot
}

function useState(initial) {
  const slot = useSlot('state', (instance, index) => {
    const initialValue = typeof initial === 'function' ? initial() : initial
    const read = () => Object.hasOwn(instance.state, index) ? instance.state[index] : initialValue

    return {
      read,
      set(value) {
        if (instance.disposed) return
        if (currentFrame) throw new Error('Cannot update hook state while rendering')

        const previous = read()
        const next = typeof value === 'function' ? value(previous) : value

        if (!Object.is(previous, next)) instance.setState({ [index]: next })
      },
    }
  })

  return [slot.read(), slot.set]
}

function useRef(initialValue) {
  return useSlot('ref', () => ({ ref: { current: initialValue } })).ref
}

function useEffect(setup, dependencies) {
  const slot = useSlot('effect', () => ({ ran: false, dependencies: undefined, cleanup: undefined }))
  currentFrame.effects.push({
    slot,
    setup,
    dependencies: dependencies === undefined ? undefined : [...dependencies],
  })
}

function changed(previous, next) {
  return previous === undefined || next === undefined ||
    previous.length !== next.length ||
    next.some((value, index) => !Object.is(value, previous[index]))
}

function cleanupEffect(slot) {
  const cleanup = slot.cleanup
  slot.cleanup = undefined
  slot.ran = false
  if (cleanup) cleanup()
}

function functional(view) {
  return class FunctionalComponent extends Component {
    render() {
      const previousFrame = currentFrame
      const frame = { instance: this, index: 0, slots: this.slots || [], effects: [] }
      currentFrame = frame

      try {
        const template = view(this.props, this.context)
        if (frame.index !== frame.slots.length) throw new Error('Hook order changed between renders')
        this.slots = frame.slots
        this.renderedEffects = frame.effects
        return template
      } finally {
        currentFrame = previousFrame
      }
    }

    afterMount() { this.scheduleEffects() }
    afterUpdate() { this.scheduleEffects() }

    beforeUnmount() {
      this.disposed = true
      this.committedEffects = []

      for (const slot of this.slots) {
        if (slot.kind === 'effect') cleanupEffect(slot)
      }
    }

    scheduleEffects() {
      this.committedEffects = this.renderedEffects
      if (this.flushScheduled || this.committedEffects.length === 0) return
      this.flushScheduled = true

      queueMicrotask(() => {
        this.flushScheduled = false
        const effects = this.committedEffects

        for (const { slot, setup, dependencies } of effects) {
          if (this.disposed || this.committedEffects !== effects) break
          if (slot.ran && !changed(slot.dependencies, dependencies)) continue

          cleanupEffect(slot)
          if (this.disposed || this.committedEffects !== effects) break

          slot.ran = true
          slot.dependencies = dependencies
          const cleanup = setup()

          if (typeof cleanup === 'function') {
            if (this.disposed) cleanup()
            else slot.cleanup = cleanup
          }
        }
      })
    }
  }
}

module.exports = { functional, useState, useEffect, useRef }
