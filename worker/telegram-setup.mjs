// Trouve ton chat_id Telegram.
// 1) Crée un bot avec @BotFather et copie le token.  2) Envoie un message à ton bot (ou /start).
// 3) Lance :  TELEGRAM_BOT_TOKEN=... node telegram-setup.mjs
const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) { console.error('Définis TELEGRAM_BOT_TOKEN.'); process.exit(1); }
const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
const data = await res.json();
if (!data.ok) { console.error('Token refusé par Telegram :', data.description); process.exit(1); }
const chats = new Map();
for (const u of data.result) { const c = (u.message || u.channel_post || u.my_chat_member)?.chat; if (c) chats.set(c.id, c); }
if (chats.size === 0) { console.error("Aucun message trouvé. Envoie d'abord /start à ton bot, puis relance."); process.exit(1); }
for (const c of chats.values()) console.log(`TELEGRAM_CHAT_ID=${c.id}   (${c.type}${c.first_name ? ', ' + c.first_name : ''}${c.title ? ', ' + c.title : ''})`);
