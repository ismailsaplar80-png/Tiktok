const http = require("http");
const { Server } = require("socket.io");
const { WebcastPushConnection } = require("tiktok-live-connector");

const httpServer = http.createServer((req, res) => {
  res.writeHead(200);
  res.end("TikTok Canli Sunucu Aktif!");
});

const io = new Server(httpServer, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

io.on("connection", (socket) => {
  let tiktokBaglantisi = null;

  socket.on("yayina-baglan", (kullaniciAdi) => {
    if (tiktokBaglantisi) {
      tiktokBaglantisi.disconnect();
    }

    const temizAd = kullaniciAdi.replace("@", "").trim();
    tiktokBaglantisi = new WebcastPushConnection(temizAd);

    tiktokBaglantisi.connect()
      .then(() => {
        socket.emit("durum", { baglandi: true, mesaj: `@${temizAd} yayınına bağlanıldı!` });
      })
      .catch(() => {
        socket.emit("durum", { baglandi: false, mesaj: "Yayın bulunamadı veya kapalı." });
      });

    tiktokBaglantisi.on("follow", (data) => {
      socket.emit("canli-olay", {
        tip: "takip",
        isim: data.nickname
      });
    });

    tiktokBaglantisi.on("gift", (data) => {
      if (data.giftType === 1 && !data.repeatEnd) return;
      socket.emit("canli-olay", {
        tip: "hediye",
        isim: data.nickname,
        hediye: data.giftName,
        adet: data.repeatCount,
        jeton: data.diamondCount * data.repeatCount
      });
    });
  });

  socket.on("disconnect", () => {
    if (tiktokBaglantisi) tiktokBaglantisi.disconnect();
  });
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`Sunucu ${PORT} portunda çalışıyor...`);
});
 
