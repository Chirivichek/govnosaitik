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
3. В политиках замените `admin@example.com` на email заказчика/админа.
   Для нескольких админов укажите их списком: `('a@mail.com', 'b@mail.com')`.

Что делает SQL:

- создаёт таблицу `public.site_content` (`id`, `data jsonb`, `updated_at`);
- разрешает публичное чтение (сайт доступен всем);
- разрешает `insert`/`update` только авторизованным пользователям с email из политики;
- создаёт строку `id = 1` с пустым `data = '{}'` (сайт использует fallback).

## 4. Создайте аккаунт администратора

1. Откройте **Authentication → Users**.
2. Нажмите **Add user → Create new user**.
3. Укажите email и пароль администратора.
4. Включите **Auto Confirm User** (или подтвердите email вручную), чтобы вход работал сразу.
5. Убедитесь, что этот же email указан в RLS-политиках из `site_content.sql`.

Регистрации на сайте нет — новые аккаунты админов создаются только вручную в Supabase.
OAuth-провайдеры не нужны: вход работает по email и паролю.

## 5. Проверка

1. Запустите `npm run dev`.
2. Откройте `http://localhost:5173/admin`.
3. Введите email и пароль администратора и нажмите «Войти».
4. Заполните поля и нажмите «Сохранить изменения».
5. Откройте `http://localhost:5173/` — контент обновится.

Если при сохранении появляется «Нет прав доступа», значит email аккаунта
не совпадает с email в политиках `site_content_admin_insert`/`site_content_admin_update`.

## Структура данных

Поле `data` хранит JSON, полностью совпадающий по структуре с `VTuberConfig`
из `frontend/src/data/vtuberConfig.ts`:

```json
{
  "profile": { "name": "...", "nickname": "...", "slogan": "...", "greeting": "...", "avatarImage": "...", "artImage": "..." },
  "socials": [{ "id": "twitch", "name": "Twitch", "url": "...", "color": "#9146ff", "icon": "twitch" }],
  "about": {
    "lore": ["..."],
    "facts": ["..."],
    "traits": { "debutDate": "...", "birthday": "...", "height": "...", "fanName": "...", "favoriteGames": ["..."], "hashtags": ["..."] }
  },
  "schedule": [{ "day": "Понедельник", "time": "19:00", "title": "...", "game": "...", "status": "planned" }],
  "contacts": { "email": "...", "managerTag": "..." }
}
```
