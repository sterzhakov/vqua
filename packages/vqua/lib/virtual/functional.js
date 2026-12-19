const Component = require('./Component')
const { queueLayoutEffects } = require('./layoutEffects')

let currentFrame = null
const contextScope = Symbol('Vqua context scope')
const contextDefaults = new WeakMap()

function createContext(defaultValue) {
  const context = {
    Provider: class ContextProvider extends Component {
      render() {
        return this.props.childs
      }

      passContext() {
        return {
          [contextScope]: {
            parent: this.parentContext[contextScope],
            context,
            value: this.props.value,
          },
        }
      }
    },
  }
  contextDefaults.set(context, defaultValue)
  return Object.freeze(context)
}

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

function useContext(context) {
  useSlot('context', () => ({}))
  if (!contextDefaults.has(context)) throw new TypeError('Expected a context created by createContext')

  let scope = currentFrame.instance.parentContext[contextScope]
  while (scope) {
    if (scope.context === context) return scope.value
    scope = scope.parent
  }
  return contextDefaults.get(context)
}

function useMemo(calculate, dependencies) {
  return useMemoizedValue('memo', calculate, dependencies)
}

function useCallback(callback, dependencies) {
  return useMemoizedValue('callback', () => callback, dependencies)
}

function useMemoizedValue(kind, calculate, dependencies) {
  const slot = useSlot(kind, () => ({ dependencies: undefined }))
  if (!changed(slot.dependencies, dependencies)) return slot.value

  const index = currentFrame.index - 1
  const value = calculate()
  currentFrame.slots[index] = {
    kind,
    value,
    dependencies: dependencies === undefined ? undefined : [...dependencies],
  }
  return value
}

function useEffect(setup, dependencies) {
  registerEffect('effect', setup, dependencies)
}

function useLayoutEffect(setup, dependencies) {
  registerEffect('layoutEffect', setup, dependencies)
}

function registerEffect(kind, setup, dependencies) {
  const slot = useSlot(kind, () => ({ ran: false, dependencies: undefined, cleanup: undefined }))
  currentFrame.effects[kind].push({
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
      const frame = {
        instance: this, index: 0, slots: this.slots ? this.slots.slice() : [],
        effects: { effect: [], layoutEffect: [] },
      }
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
      this.committedEffects = null

      for (const slot of this.slots) {
        if (slot.kind === 'effect' || slot.kind === 'layoutEffect') cleanupEffect(slot)
      }
    }

    scheduleEffects() {
      this.committedEffects = this.renderedEffects
      if (this.committedEffects.layoutEffect.length > 0) {
        queueLayoutEffects(this, () => this.flushEffects('layoutEffect'))
      }
      if (this.flushScheduled || this.committedEffects.effect.length === 0) return
      this.flushScheduled = true

      queueMicrotask(() => {
        this.flushScheduled = false
        this.flushEffects('effect')
      })
    }

    flushEffects(kind) {
      const effects = this.committedEffects
      if (!effects) return

      for (const { slot, setup, dependencies } of effects[kind]) {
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
    }
  }
}

module.exports = {
  functional, useState, useEffect, useRef, useLayoutEffect, useMemo, useCallback,
  createContext, useContext,
}
