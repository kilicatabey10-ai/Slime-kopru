```javascript
// SLIME LIVE STUDIO - TikTok Live WebSocket Köprü Sunucusu
const { WebcastPushConnection } = require('tiktok-live-connector');
const WebSocket = require('ws');
const http = require('http');

// 1. BURAYA TİKTOK KULLANICI ADINIZI YAZIN (Başında @ olmadan)
const TIKTOK_USERNAME = process.env.TIKTOK_USERNAME || 'pixelstudiof';
const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('SLIME LIVE STUDIO Kopru Sunucusu Calisiyor! (WebSocket aktif)');
});

const wss = new WebSocket.Server({ server });

function broadcast(payload) {
    const data = JSON.stringify(payload);
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(data);
        }
    });
}

wss.on('connection', (ws) => {
    console.log('Telefon / Slime Live Studio bağlandı!');
    ws.on('close', () => console.log('Bağlantı kapandı.'));
});

const tiktokLiveConnection = new WebcastPushConnection(TIKTOK_USERNAME);

function startTikTokConnection() {
    if (TIKTOK_USERNAME === 'pixelstudiof') {
        console.log('UYARI: Lütfen TIKTOK_USERNAME değerini kendi TikTok kullanıcı adınızla değiştirin.');
        return;
    }

    tiktokLiveConnection.connect()
        .then((state) => {
            console.log(`TikTok canlı yayınına bağlanıldı! Oda ID: ${state.roomId}`);
        })
        .catch((err) => {
            console.error('TikTok bağlantı hatası (10 saniye sonra tekrar denenecek):', err.message);
            setTimeout(startTikTokConnection, 10000);
        });
}

tiktokLiveConnection.on('chat', (data) => {
    console.log(`[YORUM] ${data.nickname}: ${data.comment}`);
    broadcast({
        type: 'comment',
        username: data.nickname || data.uniqueId || 'İZLEYİCİ',
        message: data.comment
    });
});

tiktokLiveConnection.on('like', (data) => {
    broadcast({
        type: 'like',
        count: data.likeCount || 1
    });
});

tiktokLiveConnection.on('streamEnd', () => {
    console.log('Yayın sona erdi.');
});

server.listen(PORT, () => {
    console.log(`Köprü sunucusu port ${PORT} üzerinde çalışıyor...`);
    startTikTokConnection();
});
```
