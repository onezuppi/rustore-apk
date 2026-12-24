# rustore-apk

Скилл для Claude Code и Codex: поиск приложений в RuStore и скачивание APK без телефона и adb. Только встроенные модули Node.js 22.2+.

## Установка

Нужны git и Node.js 22.2+.

Claude Code:

```powershell
git clone https://github.com/onezuppi/rustore-apk "$HOME\.claude\skills\rustore-apk"
```

Codex:

```powershell
git clone https://github.com/onezuppi/rustore-apk "$HOME\.codex\skills\rustore-apk"
```

Обновление: `git pull` в папке скилла.

Без git, через [skillpm](https://skillpm.dev/) (пакет [rustore-apk](https://www.npmjs.com/package/rustore-apk) в npm). Выполните в папке проекта.

Если в папке нет `package.json`, сначала создайте его. Иначе npm установит пакет в родительскую папку, и skillpm не найдет скилл.

```powershell
npm init -y
```

```powershell
npx skillpm install rustore-apk
```

Скилл установится в `.agents/skills/rustore-apk` этого проекта и подключится к найденным агентам.

После установки начните новую сессию и напишите, например: "скачай APK приложения X из RuStore".

## Запуск вручную

```powershell
node scripts/rustore-apk.mjs search --query "банк"
```

```powershell
node scripts/rustore-apk.mjs download --package <packageName> --out downloads
```

Все опции: `node scripts/rustore-apk.mjs --help`.

Команда `download` проверяет размер и XXH64, считает sha256 и пишет `rustore-result.json`.

## Сертификат Минцифры

API RuStore использует сертификат от `Russian Trusted Root CA`. Node.js ему по умолчанию не доверяет.

- Файл: `certs/russian_trusted_root_ca.crt`.
- Источник: https://gu-st.ru/content/lending/russian_trusted_root_ca_pem.crt
- SHA-256: `D2:6D:2D:02:31:B7:C3:9F:92:CC:73:85:12:BA:54:10:35:19:E4:40:5D:68:B5:BD:70:3E:97:88:CA:8E:CF:31`
- Действует до 27.02.2032.

Скрипт доверяет этому корню только в своих соединениях. Системное хранилище он не меняет. Разрешен только https.

Проверить отпечаток:

```powershell
openssl x509 -in certs/russian_trusted_root_ca.crt -noout -fingerprint -sha256
```

## Структура

| Путь | Назначение |
|---|---|
| `SKILL.md` | инструкция для агента |
| `agents/openai.yaml` | название скилла в интерфейсе Codex |
| `scripts/rustore-apk.mjs` | точка входа |
| `scripts/lib/` | аргументы, TLS, HTTP, API, поиск, скачивание, XXH64 |
| `tests/` | тесты без обращения к сети |

## Тесты

```powershell
npm test
```

## Ограничения

- Скрипт повторяет запросы мобильного клиента RuStore. API может измениться без предупреждения.
- Из Google Play APK не скачиваются.

## Оговорка

Неофициальный проект. Он не связан с RuStore и VK и не одобрен ими. Права на приложения и APK принадлежат их владельцам. Соблюдайте условия RuStore и лицензии приложений.

## Лицензия

MIT, см. [LICENSE](LICENSE). Лицензия не относится к сертификату в `certs/`.
