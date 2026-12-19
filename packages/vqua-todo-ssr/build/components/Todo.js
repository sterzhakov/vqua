const { functional, html, useState } = require('vqua')

module.exports = functional(function Todo() {
  const [tasks, setTasks] = useState(() => [
    { name: '111', id: 1, completed: false },
    { name: '222', id: 2, completed: false },
    { name: '333', id: 3, completed: false },
  ])
  const { a, br, button, div, form, h1, input, s } = html

  function addTask(event) {
    event.preventDefault()
    const field = event.currentTarget.elements.namedItem('task')
    const name = field.value.trim()
    if (!name) return

    setTasks(previous => {
      const id = previous.reduce((largest, task) => Math.max(largest, task.id), 0) + 1
      return [{ id, name, completed: false }, ...previous]
    })
    field.value = ''
  }

  return div({},
    h1({}, 'Todo app'),
    form({ onSubmit: addTask },
      input({ name: 'task', placeholder: 'todo name' }),
      button({ type: 'submit' }, 'Add')
    ),
    br(),
    tasks.map(task => div({ key: task.id },
      a({
        href: '#todo__item__toggle',
        onClick: event => {
          event.preventDefault()
          setTasks(previous => previous.map(item =>
            item.id === task.id ? { ...item, completed: !item.completed } : item
          ))
        },
      }, task.completed ? s({}, task.name) : task.name),
      a({
        href: '#todo__item__delete',
        onClick: event => {
          event.preventDefault()
          setTasks(previous => previous.filter(item => item.id !== task.id))
        },
      }, '[x]'),
      br()
    ))
  )
})
