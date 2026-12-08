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

## À savoir
- Les IP de datacenter (Oracle compris) sont souvent bloquées par les sites anti-bot : tu verras `HTTP 403` dans les logs. Rien n'est alors alerté.
- Garde un intervalle raisonnable (≥ 5 min) pour ne pas te faire bannir.
