# Worker de surveillance (VPS)

Vérifie des fiches produit toutes les ~10 min et alerte sur Discord/Telegram quand un produit passe en stock.
Ne donne que la dispo **en ligne** de la page, pas le stock d'un rayon.

## Installation (Oracle VPS, Ubuntu)
```bash
sudo apt install -y nodejs git   # Node 18+ requis
sudo git clone <URL du dépôt> /opt/zidalno-manager && cd /opt/zidalno-manager/worker
cp watchlist.example.json watchlist.json   # mets tes vraies URLs
cat > .env <<'ENV'
DISCORD_WEBHOOK_URL=
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
INTERVAL_MIN=10
ENV
chmod 600 .env
node watch.mjs            # test à la main (Ctrl+C pour arrêter)
sudo cp zidalno-watch.service /etc/systemd/system/
sudo systemctl enable --now zidalno-watch && journalctl -u zidalno-watch -f
```
Ajuste `User=` et les chemins dans le `.service` si besoin.

## Alertes Telegram
1. Sur Telegram, ouvre **@BotFather** → `/newbot` → copie le token.
2. Envoie `/start` à ton nouveau bot.
3. `TELEGRAM_BOT_TOKEN=<token> node telegram-setup.mjs` affiche ton `TELEGRAM_CHAT_ID`.
4. Mets les deux valeurs dans `.env`, puis `node --env-file=.env watch.mjs --test` (Node 20+) : tu dois recevoir « ✅ Test Zidalno ».
   Si l'envoi échoue, le log indique pourquoi (token invalide, chat_id incorrect, bot jamais démarré…). Le token n'est jamais écrit dans les logs.
5. Pour un groupe : ajoute le bot au groupe, écris un message dedans, relance `telegram-setup.mjs` (l'id d'un groupe est négatif).

Une alerte part quand un produit passe de rupture/inconnu à **en stock** ou **peu de stock**, une seule fois par retour en stock.

## Alertes Discord
1. Dans ton serveur Discord : **Paramètres du salon → Intégrations → Webhooks → Nouveau webhook**, puis « Copier l'URL du webhook ».
2. Mets-la dans `.env` : `DISCORD_WEBHOOK_URL=...` (cette URL est un secret : quiconque la possède peut poster dans ton salon).
3. `node --env-file=.env watch.mjs --test` doit poster « ✅ Test Zidalno » dans le salon.
L'alerte est un encart vert avec le titre cliquable vers la fiche et le prix. Discord et Telegram peuvent être actifs en même temps.

## À savoir
- Les IP de datacenter (Oracle compris) sont souvent bloquées par les sites anti-bot : tu verras `HTTP 403` dans les logs. Rien n'est alors alerté.
- Garde un intervalle raisonnable (≥ 5 min) pour ne pas te faire bannir.
