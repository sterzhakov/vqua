const entities = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}

module.exports = (value, attribute = false) => {
  const pattern = attribute ? /[&<>"]/g : /[&<>]/g
  return String(value).replace(pattern, character => entities[character])
}
