# Настройка Supabase и админ-панели

## 1. Создайте проект

1. Зарегистрируйтесь на [supabase.com](https://supabase.com) и создайте новый проект.
2. Откройте **Project Settings → API** и скопируйте:
   - **Project URL**
   - **anon / public key**

## 2. Заполните `.env`

В `frontend/.env` замените заглушки:

```env
VITE_SUPABASE_URL=https://ваш-проект.supabase.co
VITE_SUPABASE_ANON_KEY=ваш-anon-key
```

После изменения `.env` перезапустите `npm run dev`.
Пока значения не заполнены, сайт работает на данных из `src/data/vtuberConfig.ts`,
а `/admin` показывает инструкцию.

## 3. Создайте таблицу и RLS-политики

1. Откройте **SQL Editor** в Supabase.
2. Вставьте и выполните содержимое [`site_content.sql`](./site_content.sql).
3. Убедитесь, что в политиках указан email заказчика/админа.
   В текущем файле он уже подставлен; для нескольких админов укажите их списком:
   `('a@mail.com', 'b@mail.com')`.

Что делает SQL:

- создаёт таблицу `public.site_content` (`id`, `data jsonb`, `updated_at`);
- разрешает публичное чтение (сайт доступен всем);
- разрешает `insert`/`update` только авторизованным пользователям с email из политики;
- создаёт строку `id = 1` с пустым `data = '{}'` (сайт использует fallback);
- создаёт публичный бакет `artworks` для галереи и баннеров донатов, а также политики загрузки/удаления файлов.

## 4. Бакет `artworks` для галереи и донатов

Скрипт `site_content.sql` уже создаёт бакет и RLS-политики для `storage.objects`.
Если проект настраивался до появления галереи или донатов, повторно выполните SQL — блок
`Storage: публичный бакет artworks` добавит недостающее.

Что должно получиться в **Storage**:

- бакет **`artworks`** с публичным доступом на чтение;
- загрузка (`insert`), обновление и удаление — только для авторизованных
  пользователей с email из политик.

Админка загружает файлы через `supabase.storage.from('artworks').upload(...)`
и получает публичную ссылку через `getPublicUrl(...)`. Арты галереи лежат в
корне бакета по датам (`YYYY-MM-DD/...`), баннеры донатных панелей — в подпапке
`donations/YYYY-MM-DD/...`. Ограничение на стороне клиента — 10 МБ и форматы
PNG/JPG/WebP/GIF/AVIF. Лимит размера самого бакета при необходимости настройте
в **Storage → Settings**.

## 5. Создайте аккаунт администратора

1. Откройте **Authentication → Users**.
2. Нажмите **Add user → Create new user**.
3. Укажите email и пароль администратора.
4. Включите **Auto Confirm User** (или подтвердите email вручную), чтобы вход работал сразу.
5. Убедитесь, что этот же email указан в RLS-политиках из `site_content.sql`.

Регистрации на сайте нет — новые аккаунты админов создаются только вручную в Supabase.
OAuth-провайдеры не нужны: вход работает по email и паролю.

## 6. Проверка

1. Запустите `npm run dev`.
2. Откройте `http://localhost:5173/admin`.
3. Введите email и пароль администратора и нажмите «Войти».
4. Переключите вкладки «Главная и Лор», «Галерея артов», «Плитки соцсетей»,
   «Донаты», «Расписание» и проверьте редактирование.
5. Во вкладке «Галерея артов» загрузите изображение и нажмите
   «Сохранить изменения» — арт появится на `http://localhost:5173/gallery`.
6. Во вкладке «Донаты» добавьте панель, загрузите баннер (файл попадёт в
   `artworks/donations/...`) и сохраните — панель появится на `/donate`.
7. Проверьте публичные страницы `/`, `/gallery`, `/socials`, `/donate`, `/stream`.

Если при сохранении появляется «Нет прав доступа», значит email аккаунта
не совпадает с email в политиках `site_content_admin_insert`/`site_content_admin_update`
или в политиках бакета `artworks`.

## Структура данных

Поле `data` хранит JSON, полностью совпадающий по структуре с `VTuberConfig`
из `frontend/src/data/vtuberConfig.ts`:

```json
{
  "profile": { "name": "...", "nickname": "...", "slogan": "...", "greeting": "...", "avatarImage": "...", "artImage": "..." },
  "socials": [
    {
      "id": "twitch",
      "name": "Twitch",
      "url": "...",
      "description": "Что выходит на платформе",
      "color": "#9146ff",
      "icon": "twitch"
    }
  ],
  "about": {
    "lore": ["..."],
    "facts": ["..."],
    "traits": { "debutDate": "...", "birthday": "...", "height": "...", "fanName": "...", "favoriteGames": ["..."], "hashtags": ["..."] }
  },
  "schedule": [{ "day": "Понедельник", "time": "19:00", "title": "...", "game": "...", "status": "planned" }],
  "gallery": [
    { "id": "uuid", "title": "Название арта", "description": "Описание", "imageUrl": "https://.../storage/v1/object/public/artworks/..." }
  ],
  "donations": [
    { "id": "uuid", "title": "DonationAlerts", "description": "Условия поддержки", "imageUrl": "https://.../storage/v1/object/public/artworks/donations/...", "url": "https://...", "badge": "Основной" }
  ],
  "contacts": { "email": "...", "managerTag": "..." }
}
```
