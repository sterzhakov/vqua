# Ожидаемо падающие сценарии

Обновлено: 2026-12-18.

Эти сценарии зафиксированы как `xit`: они описывают желаемое поведение, но не
маскируются под проходящие characterization tests. Перед включением каждого теста
нужно отдельно исправить production-код и убедиться, что решение не ломает публичный
API.

## EF-001: компонент не может перейти от пустого вывода к DOM

- Тест: `Public API render pipeline transitions component output from empty to non-empty and back`.
- Файл: `packages/vqua/lib/__tests/publicApi.spec.js`.
- Воспроизведение: компонент сначала возвращает `null`, затем вызывает `setState` и
  начинает возвращать `div`.
- Результат: `TypeError` в `getParentNodes`, потому что `Component.setState` ищет
  parent chain через отсутствующий первый DOM-узел.
- Риск: критический; ломает условный UI и загрузочные состояния.

## EF-002: DOM-узел keyed-компонента пересоздаётся при reorder

- Тест: `Public API reconciliation preserves the dom node of a keyed component during reorder`.
- Файл: `packages/vqua/lib/__tests/reconciliation.spec.js`.
- Подтверждено: component instance и state сохраняются, но корневой DOM-узел
  компонента меняет identity.
- Риск: высокий; возможна потеря focus, selection и browser-owned state.

## EF-003: `key=0` не считается ключом

- Тест: `Public API reconciliation treats zero as a valid component and element key`.
- Файл: `packages/vqua/lib/__tests/reconciliation.spec.js`.
- Причина: `Component.v`, HTML helpers, `createTagNode` и sort helpers используют
  truthy checks.
- Риск: высокий; допустимое граничное значение не участвует в reconciliation.

## EF-004: event listener остаётся на удалённом DOM-узле

- Тест: `Public API lifecycle and resources removes event handlers from a detached node during unmount`.
- Файл: `packages/vqua/lib/__tests/lifecycle.spec.js`.
- Подтверждено: ref очищается, но сохранённая внешняя ссылка на удалённый DOM-узел
  всё ещё вызывает старый handler.
- Риск: средний; возможны удержание замыканий и нежелательные вызовы через внешние
  ссылки.

## EF-005: SSR не экранирует текст

- Тест: `Safe html serialization escapes text content`.
- Файл: `packages/vqua2string/lib/__tests/security.spec.js`.
- Подтверждено исходником: `convertText` возвращает `node.text` без escaping.
- Риск: критический; потенциальный XSS при сериализации недоверенных данных.

## EF-006: SSR не экранирует значения атрибутов

- Тест: `Safe html serialization escapes attribute values`.
- Файл: `packages/vqua2string/lib/__tests/security.spec.js`.
- Подтверждено исходником: `convertTag` вставляет значение в двойные кавычки без
  escaping.
- Риск: критический; значение может разорвать атрибут и добавить разметку/handler.

