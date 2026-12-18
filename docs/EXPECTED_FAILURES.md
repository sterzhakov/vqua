# Ожидаемо падающие сценарии

Обновлено: 2026-12-18.

Статус сценариев этапа 3. Исправленные проверки включены в обычный запуск.

## EF-001. Переход от пустого вывода к DOM

Исправлено в `7149687`. `setState` определяет родительский DOM и позицию по
самому компоненту. Тест проверяет вставку и удаление между соседями.

- Тест: `Public API render pipeline transitions component output from empty to non-empty and back`.
- Файл: `packages/vqua/lib/__tests/publicApi.spec.js`.
- Воспроизведение: компонент сначала возвращает `null`, затем вызывает `setState` и
  начинает возвращать `div`.
- До исправления возникал `TypeError` в `getParentNodes`, потому что `Component.setState` искал
  parent chain через отсутствующий первый DOM-узел.
- Риск: критический; ломает условный UI и загрузочные состояния.

## EF-002. Сохранение DOM-корней компонента при перестановке

Исправлено. DOM-проекция сопоставляет корни без явного ключа по экземпляру ближайшего
компонента с ключом и по позиции внутри него. Тесты проверяют несколько корней
и локальное обновление состояния после перестановки.

- Тест: `Public API reconciliation preserves the dom node of a keyed component during reorder`.
- Файл: `packages/vqua/lib/__tests/reconciliation.spec.js`.
- Раньше экземпляр и состояние сохранялись, а соответствие DOM-узлов терялось.
- Риск: высокий; возможна потеря focus, selection и browser-owned state.

## EF-003. Ключ `0`

Исправлено в `ef2638c`. Тест проверяет ключ в компоненте, перестановку
DOM-элемента и значение его `data-vqua-key`.

- Тест: `Public API reconciliation treats zero as a valid component and element key`.
- Файл: `packages/vqua/lib/__tests/reconciliation.spec.js`.
- Причина была в том, что `Component.v`, HTML helpers, `createTagNode` и sort helpers использовали
  truthy checks.
- Риск: высокий; допустимое граничное значение не участвует в reconciliation.

## EF-004: event listener остаётся на удалённом DOM-узле

Открыто. Тест остаётся `xit`, пока не согласован контракт очистки.

- Тест: `Public API lifecycle and resources removes event handlers from a detached node during unmount`.
- Файл: `packages/vqua/lib/__tests/lifecycle.spec.js`.
- Подтверждено: ref очищается, но сохранённая внешняя ссылка на удалённый DOM-узел
  всё ещё вызывает старый handler.
- Риск: средний; возможны удержание замыканий и нежелательные вызовы через внешние
  ссылки.

## EF-005. Экранирование текста при SSR

Исправлено в `8ea89c4`.

- Тест: `Safe html serialization escapes text content`.
- Файл: `packages/vqua2string/lib/__tests/security.spec.js`.
- До исправления `convertText` возвращал исходный текст.
- Риск: критический; потенциальный XSS при сериализации недоверенных данных.

## EF-006. Экранирование значений атрибутов при SSR

Исправлено в `8ea89c4`. Проверки охватывают HTML-текст и обычные атрибуты
в двойных кавычках. URL, CSS, JavaScript и динамические имена требуют
отдельных правил для своего контекста.

- Тест: `Safe html serialization escapes attribute values`.
- Файл: `packages/vqua2string/lib/__tests/security.spec.js`.
- До исправления `convertTag` вставлял значение в двойные кавычки без
  escaping.
- Риск: критический; значение может разорвать атрибут и добавить разметку/handler.

