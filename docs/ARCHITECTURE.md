# Архитектура Vqua

Документ отражает предварительно подтверждённое чтением исходников состояние
версии 1.0.35. Детали будут уточняться во время аудита.

## Пакеты

- `vqua` — Virtual DOM, компоненты, reconciliation и обновление DOM.
- `dom2vqua` — преобразование существующего DOM в Vqua-узлы.
- `html2vqua` — преобразование HTML в Vqua-узлы.
- `vqua2string` — сериализация узлов в HTML.
- `vqua-router` — описание, подготовка и сопоставление маршрутов.
- `vqua-navigation` — клиентская навигация и выполнение action маршрута.
- `vqua-server` — HTTP-обвязка и серверный рендеринг.
- `vqua-interpolate` — интерполяция переменных в текстовых узлах.
- `vqua-boilerplate-ssr` и `vqua-todo-ssr` — демонстрационные приложения.

## Публичное ядро

`packages/vqua/index.js` экспортирует `Component`, `html` и `render`.

`Component.v()` создаёт template-описание классового компонента. Экземпляр хранит
`props`, `state`, `context`, `refs` и ссылку на live node. `setState()` синхронно
строит новое поддерево, вычисляет patch tree, обновляет DOM и запускает lifecycle
hooks. Batching в текущей реализации не обнаружен.

## Цикл клиентского рендера

1. `render()` добавляет служебный root template node.
2. `virtual/createTree` нормализует текстовые узлы, сопоставляет template/live nodes
   и создаёт или обновляет экземпляры компонентов.
3. `filterDomNodes()` убирает компонентные уровни из дерева, оставляя DOM-проекцию.
4. При первом рендере существующие дочерние DOM-узлы читаются через `dom2vqua`.
5. `patch/createTree` декорирует, сортирует и сопоставляет live/template DOM nodes.
6. `dom/updateTree` применяет рассчитанные действия к реальному DOM.
7. Для instance nodes вызываются hooks после создания DOM.

## SSR

`vqua-server/lib/responseSend.js` создаёт template component, строит live tree без
DOM hooks, фильтрует DOM-проекцию, сериализует её через `vqua2string`, передаёт
результат layout-функции и завершает HTTP-ответ.

## Известные архитектурные риски для проверки

- `vqua/lib/dom/render.js` напрямую требует `dom2vqua`, а `dom2vqua` зависит от
  `vqua`; Lerna подтверждает цикл графа пакетов.
- Истинная семантика hydration пока не отделена от чтения существующего DOM при
  первом `render()`.
- Корректность keyed reorder, пустых поддеревьев, lifecycle order и SSR escaping
  пока не подтверждена интеграционным аудитом.
- Производительность сортировки и сопоставления ещё не измерялась.

