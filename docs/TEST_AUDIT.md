# Аудит тестового покрытия Vqua

Дата аудита: 2026-12-18.

После аудита добавлены 20 проходящих public/integration scenarios и 6 отдельных
pending regression scenarios. Их состояние описано в `docs/EXPECTED_FAILURES.md`.

## Область и метод

Аудит выполнен по 84 исходным `*.spec.js` и 263 сценариям восьми библиотечных
пакетов. Для каждого сценария проверялись не только название, но и уровень вызова:
публичный entry point, интеграция нескольких подсистем или отдельная внутренняя
функция.

Количественное покрытие снято временным `c8@10.1.3` поверх команды
`npm run test:legacy-promises`. `c8` не добавлен в зависимости проекта. Из расчёта
исключены тестовые файлы; учитывались `packages/*/lib/**/*.js` и package entry points.
Запуск содержит одно известное падающее ожидание, поэтому числа являются baseline,
а не quality gate.

## Количественное покрытие исходников

| Пакет | Файлов | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|---:|
| `dom2vqua` | 4 | 92.59% | 90.48% | 100% | 92.59% |
| `html2vqua` | 5 | 100% | 97.78% | 100% | 100% |
| `vqua` | 54 | 97.75% | 91.91% | 97.70% | 97.75% |
| `vqua-interpolate` | 4 | 100% | 92.11% | 100% | 100% |
| `vqua-navigation` | 1 | 96.77% | 100% | 76.92% | 96.77% |
| `vqua-router` | 15 | 100% | 100% | 100% | 100% |
| `vqua-server` | 9 | 93.68% | 94.59% | 100% | 93.68% |
| `vqua2string` | 5 | 100% | 100% | 100% | 100% |
| **Итого** | **97** | **97.71%** | **93.63%** | **96.67%** | **97.71%** |

Высокое line coverage создают подробные unit-тесты внутренних функций. Оно не
подтверждает сохранение состояния и DOM identity при реальном reconciliation,
безопасность SSR, корректность hydration или стабильность публичного API.

Наиболее заметные непокрытые ветви находятся в `vqua-server/responseSend`,
`vqua-server/createConfig`, `vqua/dom/updateTree/updateCallback`, обработке
неподдерживаемых DOM-узлов и отдельных ветвях unmount/reorder. Два пустых файла,
`htmlDomToVirtual.js` и `virtualToHtmlString.js`, c8 показывает как 0%, но это не
функциональный пробел покрытия.

## Уровень существующих тестов

- Сильная сторона: небольшие чистые функции reconciliation, маршрутизации,
  преобразования узлов и DOM actions покрыты подробно.
- Есть интеграция HTTP-сервера с реальным локальным socket: actions, redirect,
  errors, static files и простой SSR.
- Есть несколько DOM-интеграций `render`/`setState`/context/ref, но они импортируют
  внутренние файлы `vqua`, а не корневой публичный API.
- У `vqua` нет отдельного suite, который импортирует `{ Component, html, render }`
  из `require('vqua')` и проверяет полный цикл нескольких обновлений.
- Большинство проверок keys, lifecycle, refs и patch actions тестируют внутреннее
  представление, а не наблюдаемое поведение приложения.

## Шкала риска и приоритета

- **Критический** — возможны XSS, потеря состояния/DOM или поломка hydration.
- **Высокий** — регрессия основного пользовательского потока трудно обнаруживается.
- **Средний** — локальная регрессия заметна, но затрагивает ограниченный контракт.
- **Низкий** — поведение хорошо локализовано или уже достаточно покрыто.
- **P0** — необходимо до рефакторинга ядра; **P1** — до исправления дефектов;
  **P2** — до модернизации пакета; **P3** — дополнительное укрепление.

## Функциональная матрица

| Функциональность | Существующие проверки | Недостающее покрытие | Риск | Приоритет | Предлагаемый сценарий |
|---|---|---|---|---|---|
| Публичный API `vqua` | Entry point загружается косвенно из других пакетов | Нет focused suite через `require('vqua')` | Высокий | P0 | Импортировать только публичные exports, отрендерить компонент и обновить его |
| Первичный рендеринг | `dom/render.spec`, `Component.spec` проверяют DOM и ref | Нет проверки публичного API с типичными props/events | Средний | P1 | Counter через `{ Component, html, render }`, DOM и click |
| Повторный `render()` | Внутренний `createTree` строится из старого дерева | Нет двух последовательных вызовов `render(root, live, template)` | Высокий | P0 | Сохранить live tree, повторно вызвать `render`, проверить DOM и instance |
| Обновление props | `isNeedUpdate.spec` обновляет child props через state родителя | Нет top-level props update и DOM-результата при повторном render | Высокий | P0 | `Greeting(name)` от `guest` к `user`, проверить instance и текст |
| Обновление state | Базовый `setState` и ветки `isNeedUpdate` покрыты | Нет смешанного обновления нескольких полей и callback-контракта | Средний | P1 | Частичный state merge, DOM, lifecycle args и callback (если это контракт) |
| Последовательные `setState` | Нет | Не определена синхронная семантика двух/трёх вызовов | Высокий | P0 | Три последовательных обновления, итоговый state/DOM и число lifecycle вызовов |
| Добавление элементов | Actions/patch/update callback тестируются отдельно | Нет добавления через публичный компонент | Высокий | P0 | State меняет список 1→3; проверить порядок, DOM identity старого элемента |
| Удаление элементов | Delete action, ref removal и unmount internals покрыты | Нет удаления через полный render pipeline | Высокий | P0 | Список 3→1; проверить DOM, hooks, refs и отсутствие старого listener |
| Перестановка элементов | `sortNodes`, reorder helpers и patch tree покрыты unit-тестами | Нет фактической DOM-перестановки | Критический | P0 | Переставить `[a,b,c]` в `[c,a,b]`, сравнить порядок и DOM references |
| State keyed-компонентов | Key pairing проверяется только на объектах узлов | Нет проверки сохранения component instance/state | Критический | P0 | Stateful rows с keys, изменить state одной строки, переставить и проверить instance |
| Идентичность DOM | Есть unit-проверки `isSameNode` в DOM actions/update callback | Нет identity assertion после реального rerender/reorder | Критический | P0 | Сохранить ссылки на элементы до update и сравнить после props/keyed reorder |
| Замена компонентов | `isNodeForUnmount` покрывает пары типов/классов | Нет интеграции ClassA→ClassB через render | Высокий | P1 | Заменить класс, проверить новый instance, DOM, unmount старого и mount нового |
| Вложенные компоненты | Context, instance refs и create tree покрывают вложенность | Мало проверок совместного обновления нескольких уровней | Средний | P1 | Parent→Middle→Leaf, обновить props/context/state и проверить каждый уровень |
| Вложенные массивы | Нормализация `createTextNodes` и flatten покрыты unit-тестами | Нет render через публичный API | Средний | P1 | Вернуть глубоко вложенные массивы tags/text/null и проверить DOM-порядок |
| Пустое→непустое→пустое | Есть только `createNodes([])` | Полный переход отсутствует | Критический | P0 | Компонент возвращает `null`, затем tag/list, затем `null`; проверить hooks и DOM |
| `null` и `undefined` | Встречаются в normalization/count/sort unit-тестах | Нет прямого component render результата | Высокий | P0 | Компоненты отдельно возвращают `null`, `undefined`, массив с ними и обновляются |
| Граничные `key` | Проверены положительные numeric keys | Нет `0`, `''`, `null`, `undefined`, одинаковых и смешанных keys | Критический | P0 | Зафиксировать желаемую семантику; отдельно duplicate keys и `key=0` |
| Lifecycle methods | Каждый hook и часть автоматических вызовов покрыты | Нет полного порядка parent/child на mount/update/unmount | Высокий | P0 | Записывать timeline всех hooks для двух уровней и сравнить точный порядок |
| `isNeedUpdate=false` | Props/state/context и next values покрыты | Нет проверки DOM identity и отсутствия child hooks | Средний | P1 | Заблокировать update и проверить неизменные DOM/instance/lifecycle counts |
| Context | Pass/rewrite/update и injection покрыты интеграционно | Нет удаления значения, нескольких consumers и публичного rerender | Средний | P1 | Обновить/удалить context field и проверить выбранные `injectContext` keys |
| Refs | DOM ref, instance ref, add/remove internals покрыты | Нет полного жизненного цикла ref при reorder/replace/unmount | Высокий | P0 | Mount→move→replace→unmount; проверить ссылки после каждого шага |
| Event handlers | Add/remove/update проверены на одном DOM node | Нет cleanup после rerender/unmount и замены callback | Высокий | P0 | Клик до/после смены handler и после удаления; старый callback не вызывается |
| Unmount | Unit hooks и `beforeUnmount once` в live tree покрыты | Нет end-to-end удаления DOM subtree с nested components | Высокий | P0 | Удалить nested subtree и проверить порядок/кратность hooks, refs и events |
| Базовый SSR | Два HTTP-сценария проверяют точный HTML и layout | Нет сложных props, context, arrays, null и error path renderer | Средний | P1 | SSR типичного дерева со всеми видами узлов и status/layout variants |
| Безопасная SSR-сериализация | Нет | Text и attributes возвращаются без escaping в текущем source | Критический | P0 | `<>&"'` в text/attribute, URL/event-like props; ожидать безопасный HTML |
| Hydration | Нет | Ветка первого `render` читает существующий DOM, но не проверена | Критический | P0 | Вставить SSR HTML, вызвать client render, проверить reuse DOM и events |
| Несовпадение hydration | Нет | Не определена политика mismatch | Высокий | P1 | Различающиеся tag/text/attrs/server children; зафиксировать replace/reconcile |
| Совпадение server/client HTML | SSR и client render проверяются раздельно | Нет parity test | Критический | P0 | Один component tree: `vqua2string` против DOM `outerHTML`, затем hydration |
| Router matching | 24 подробных unit-сценария: paths, params, matchers, scope | Нет query/encoded segments/trailing slash contract | Средний | P2 | Табличные public API cases для encoding, slash, query/hash |
| Client navigation | Redirect, next, cache, duplicate path и action покрыты | Unknown route даёт unhandled rejection; нет malformed cache/action rejection | Высокий | P1 | Ожидать явный resolve/reject для not found, invalid cache и thrown action |
| HTTP server | Actions, sync/async error, files, not found, redirect, SSR покрыты | Component layout branch и часть config defaults не исполняются | Средний | P2 | Отдельный `componentLayout`, missing config, layout/render exception |
| Static files | Успех, route fallback и нормализованный `../` URL проверены | Нет явной проверки выхода за `publicPath`, MIME fallback, stream error | Высокий | P1 | Реальный traversal payload не должен читать файл вне public root |
| `dom2vqua` | Element/text tree и attributes покрыты | Unsupported/comment nodes и пустые collections частично не покрыты | Средний | P2 | Comment, document fragment, empty NodeList, boolean/form properties |
| `html2vqua` | Tags, text whitespace, null mapping и attributes покрыты | Malformed HTML, entities, comments и script/style text отсутствуют | Средний | P2 | Таблица malformed/entities/comments/raw-text и round-trip ожидания |
| `vqua2string` | Basic nested tags, text, event omission и void tag покрыты | Escaping, boolean/null attrs, style/class edge cases, invalid node отсутствуют | Критический | P0 | Табличная serializer suite, включая security payloads |
| Interpolation | Nested node replacement и merge strings покрыты | Missing variables, falsy values, repeated/escaped markers | Средний | P2 | `0`, `false`, `''`, absent/deep path, adjacent placeholders |

## Дополнительные наблюдения из исходников

Это не объявленные дефекты; до исправления им нужны characterization/regression tests.

- `Component.v`, `createTagNode` и key helpers определяют наличие key через truthy
  checks. Поэтому `key=0` и `key=''` требуют отдельного решения и теста.
- `Component.setState(newState, callback)` принимает callback, но в прочитанной
  реализации callback не вызывается. Нужно установить, был ли это публичный контракт.
- `vqua2string` напрямую вставляет text и attribute values в HTML. До теста с
  согласованной escaping-политикой это считается подтверждённым риском, но не
  исправляемым в рамках аудита.
- Первый `render` преобразует существующие DOM children через `dom2vqua`, что похоже
  на основу hydration, однако reuse/mismatch semantics тестами не определены.
- Navigation для неизвестного маршрута разыменовывает результат `matchRoutes` как
  route; это воспроизводится как unhandled rejected Promise в текущем baseline.

## Рекомендуемый порядок этапа 3

1. **Public render characterization:** initial/repeat render, props, state, nested
   arrays, null/undefined и empty transitions.
2. **Identity/reconciliation:** add/delete/reorder, keyed component state, DOM
   identity и key boundaries.
3. **Lifecycle resources:** точный порядок hooks, refs, handlers и nested unmount.
4. **SSR/hydration security:** escaping, server/client parity, matching и mismatch
   hydration.
5. **Navigation/server edges:** unknown route Promise, cache/action errors, static
   traversal и component layout.
6. После P0/P1 — дополнительные converter/interpolation/router edge cases.

Каждый блок следует добавлять отдельно. Characterization текущего поведения нужно
отделять от тестов желаемого поведения; ожидаемо падающие проверки фиксировать явно
до изменения production-кода.

## Выполнено на этапе 3

- Public API initial/repeat render, props и последовательный state.
- Nested arrays, `null`/`undefined`, root и component empty transitions.
- Keyed add/delete/reorder, instance state и DOM identity.
- Component replacement и `isNeedUpdate=false`.
- Lifecycle order, refs и event handler replacement/cleanup.
- Matching/mismatching hydration и server/client HTML parity.
- SSR escaping expectations как отдельные pending security tests.
- Старый boolean comparator fixture исправлен; rejected Promise navigation теперь
  явно проверяется и не остаётся unhandled.

