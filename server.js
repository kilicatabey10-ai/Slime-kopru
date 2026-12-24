// SLIME LIVE STUDIO - TikTok Live WebSocket Köprü Sunucusu
const http = require('http');

const TIKTOK_USERNAME = (process.env.TIKTOK_USERNAME || '').trim();
const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('SLIME LIVE STUDIO Kopru Sunucusu Calisiyor! (WebSocket aktif)');
});

let WebSocket;
let wss = null;
try {
    WebSocket = require('ws');
    wss = new WebSocket.Server({ server });
    wss.on('connection', (ws) => {
        console.log('Telefon / Slime Live Studio baglandi!');
        ws.on('close', () => console.log('Baglanti kapandi.'));
    });
} catch (err) {
    console.error('ws modulu yuklenemedi:', err.message);
}

function broadcast(payload) {
    if (!wss) return;
    const data = JSON.stringify(payload);
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(data);
        }
    });
}

let WebcastPushConnection = null;
try {
    ({ WebcastPushConnection } = require('tiktok-live-connector'));
} catch (err) {
    console.error('tiktok-live-connector yuklenemedi:', err.message);
}

let tiktokLiveConnection = null;

function startTikTokConnection() {
    if (!WebcastPushConnection) {
        console.log('TikTok baglanti kutuphanesi hazir degil, sadece WebSocket sunucusu calisiyor.');
        return;
    }

    if (!TIKTOK_USERNAME || TIKTOK_USERNAME === 'kullanici_adinizi_yazin') {
        console.log('UYARI: TIKTOK_USERNAME tanimli degil. Canli yayin dinleme beklemede.');
        return;
    }

    if (!tiktokLiveConnection) {
        tiktokLiveConnection = new WebcastPushConnection(TIKTOK_USERNAME);

        tiktokLiveConnection.on('chat', (data) => {
            console.log(`[YORUM] ${data.nickname}: ${data.comment}`);
            broadcast({
                type: 'comment',
                username: data.nickname || data.uniqueId || 'IZLEYICI',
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
            console.log('Yayin sona erdi.');
        });
    }

    tiktokLiveConnection.connect()
        .then((state) => {
            console.log(`TikTok canli yayinina baglanildi! Oda ID: ${state.roomId}`);
        })
        .catch((err) => {
            console.error('TikTok baglanti hatasi (10 saniye sonra tekrar denenecek):', err.message);
            setTimeout(startTikTokConnection, 10000);
        });
}

server.listen(PORT, () => {
    console.log(`Kopru sunucusu port ${PORT} uzerinde calisiyor...`);
    startTikTokConnection();
});
