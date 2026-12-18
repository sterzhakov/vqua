// Each updater synchronously derives a shallow patch from the accumulated state.
module.exports = (component, updates) => {
  const { node, state } = component
  if (!node || component.unmounted || updates.length === 0) return false

  let draft = { ...state }
  for (const update of updates) {
    draft = { ...draft, ...update(draft) }

    // A render or state update during calculation can invalidate the snapshot.
    if (component.unmounted || component.node !== node || component.state !== state) {
      return false
    }
  }

  return component.setState(draft)
}
