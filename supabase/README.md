# KeepyAI Web Push — сервер тестовой PWA

Реальный Web Push (VAPID + AES128GCM) для Safari/iPhone, Chromium и Firefox. Серверный маршрут **keepyai-push** принимает JSON POST. Создание подписки и системное разрешение остаются на iPhone. Установка тестовой PWA должна быть через Safari → «На экран Домой» и HTTPS; запрос разрешения запускается по нажатию. Для iOS требуется 16.4+.

## Установка администратором

1. Используй тестовый Supabase проект. Из корня репозитория после связи CLI с проектом примени `supabase db push` либо самостоятельно выполни проверенную миграцию `migrations/202612160001_keepyai_push.sql`. Она создаёт отдельную закрытую схему; не добавляй её в exposed schemas.
2. Создай одну VAPID пару в доверенной локальной среде (например, `npx --yes web-push@3.6.7 generate-vapid-keys`). **Не меняй ключи между обновлениями:** после ротации старые устройства должны переподписаться. Только public key уходит в фронтенд. Private key держи в секретах Edge Function; VAPID subject — настоящий mailto: контакт оператора или HTTPS, не localhost. Сгенерируй отдельный случайный секрет диспетчера: `openssl rand -hex 32`.
3. Установи Edge Function secrets: `KEEPYAI_VAPID_PUBLIC_KEY`, `KEEPYAI_VAPID_PRIVATE_KEY`, `KEEPYAI_VAPID_SUBJECT`, `KEEPYAI_PUSH_CRON_SECRET` (тот самый секрет диспетчера) и `KEEPYAI_PUSH_ALLOWED_ORIGINS` (через запятую, только origin: например `https://example.github.io`, без `/repo`). Проектные `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` предоставляет runtime Supabase. Не отправляй service role, VAPID private key или cron secret в GitHub Pages/клиент. Убедись, что URL и ключи относятся к тому же проекту, где пользователи входят.
4. Опубликуй Edge Function отдельным осознанным действием: `supabase functions deploy keepyai-push --no-verify-jwt`. Этот флаг нужен для Cron, а не для отключения защиты: обработчик проверяет реальный пользовательский JWT через Auth API и отдельный секрет диспетчера для dispatch. Браузер никогда не вызывает dispatch.
5. В **Vault** создай секреты: `keepyai_project_url` (точно `https://<project-ref>.supabase.co`, без слеша) и `keepyai_push_cron_secret` (то же значение, что у Edge Function). Примени `setup-push-cron.sql` от postgres. Название задания `keepyai-push-dispatch`, каждый минутный тик; для остановки `select cron.unschedule('keepyai-push-dispatch');`. Метаданные запросов и доступ к Vault должны оставаться доступными только администратору/доверенным системным ролям.
6. Проверь test на реальном iPhone после подписки, затем поставь напоминание на будущую минуту, закрой PWA, дождись системного уведомления и проверь другой аккаунт. Планирование минутное; push провайдер и iOS могут задержать или отклонить уведомление. Ответ test **значит принято шлюзом**, не факт показа пользователю.

## Правила API

- `subscribe` с `subscription` (endpoint, p256dh, auth); не более четырёх устройств на аккаунт. Существующий endpoint не перехватывается другим аккаунтом; при смене аккаунта сначала отписать старый и получить новую подписку.
- `unsubscribe` с `endpoint`: удаляет расписание и подписку **только у владельца**, идемпотентно.
- `test` с `endpoint`, `body`: прямой запрос провайдеру. Интервал минимум 15 секунд на устройство, не более 4 попыток на аккаунт в минуту. 410 означает, что прежняя подписка больше недействительна.
- `sync` с `endpoint`, `reminders:[{id,at,body}]`: заменяет всё расписание устройства. До 24 записей, окно 14 дней, UTC ISO, id до 128 ASCII символов. Текст до 160 Unicode символов / 480 байт. Передавай обезличенную реплику для экрана блокировки, не название личной задачи.
- Клиентские ошибки возвращают `{ok:false,code}` с HTTP 4xx/5xx; успех `{ok:true}`.

Очередь берёт ограниченный batch с атомарным lease и повторяет временный отказ до трёх раз. Переотправка возможна при падении между приёмом шлюзом и записью ответа; гарантии exactly-once нет. Отписка/пересохранение не может отменить то, что уже отправляется провайдеру. Не используйте для срочных или гарантированных уведомлений. В штатном режиме функция не логирует секреты, подписки или сообщения.

## Проверка

`deno check` для обработчика, `deno test supabase/functions/keepyai-push/validation_test.ts` из корня. SQL-тест `PGLITE_MODULE=/path/to/node_modules/@electric-sql/pglite/dist/index.js node supabase/tests/push-db.mjs` локально запускает миграцию в реальном PostgreSQL engine без реальных пользователей. Cron/Vault/Supabase и доставка Apple требуют отдельной живой проверки.

Официальные инструкции: [Supabase: Edge Functions и Auth](https://supabase.com/docs/guides/functions/auth), [Supabase Cron](https://supabase.com/docs/guides/functions/schedule-functions), [WebKit: Web Push на iOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
