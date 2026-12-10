const express = require("express");
const app = express();

// アクセスログ
app.use((req, res, next) => {
    console.log(`[REQUEST] ${req.method} ${req.path}`);

    res.on("finish", () => {
        console.log(
            `[RESPONSE] ${req.method} ${req.path} ${res.statusCode}`
        );
    });

    next();
});

app.use(express.json({ limit: "8kb" }));


// 起動確認用
app.get("/", (req, res) => {
    res.send("Discord Manager is running!");
});


// チャンネル情報の更新
app.post("/channel", async (req, res) => {

    // GASからのアクセスを認証
    if (
        !process.env.API_KEY ||
        req.headers["x-api-key"] !== process.env.API_KEY
    ) {
        console.log("[AUTH] 認証失敗");

        return res.status(401).json({
            error: "Unauthorized"
        });
    }

    console.log("[AUTH] 認証成功");

    try {
        const { name, topic } = req.body || {};

        // パラメータのチェック
        if (
            typeof name !== "string" ||
            typeof topic !== "string" ||
            name.length < 1 ||
            name.length > 100 ||
            topic.length > 1024
        ) {
            return res.status(400).json({
                error: "Invalid name or topic"
            });
        }

        const channelId = process.env.CHANNEL_ID;
        const token = process.env.BOT_TOKEN;

        if (!channelId || !token) {
            throw new Error("環境変数が設定されていません。");
        }

        const url =
            `https://discord.com/api/v10/channels/${channelId}`;

        const headers = {
            "Authorization": `Bot ${token}`,
            "Content-Type": "application/json",
            "User-Agent":
                `DiscordBot (${process.env.RENDER_EXTERNAL_URL}, 1.0)`
        };

        // 現在のチャンネル情報を取得
        console.log("[DISCORD] GET 開始");

        const current = await fetch(url, { headers });

        logDiscordResponse("GET", current);

        if (!current.ok) {
            const body = await current.text();

            console.log("[DISCORD] GET Error:", body);

            return res.status(current.status).send(body);
        }

        const channel = await current.json();
        const payload = {};

        // 変更がある項目のみ更新
        if (channel.name !== name) {
            payload.name = name;
        }

        if (channel.topic !== topic) {
            payload.topic = topic;
        }

        // 変更がない場合
        if (Object.keys(payload).length === 0) {
            console.log("[DISCORD] 変更なし");

            return res.json({
                message: "No changes"
            });
        }

        // チャンネル情報の更新
        console.log("[DISCORD] PATCH 開始");
        console.log(
            "[DISCORD] 更新対象:",
            Object.keys(payload)
        );

        const response = await fetch(url, {
            method: "PATCH",
            headers: headers,
            body: JSON.stringify(payload)
        });

        logDiscordResponse("PATCH", response);

        const body = await response.text();

        if (!response.ok) {
            console.log("[DISCORD] PATCH Error:", body);
        } else {
            console.log("[DISCORD] チャンネル更新成功！");
        }

        res.status(response.status).send(body);

    } catch (error) {
        console.error("[ERROR]", error);

        res.status(500).json({
            error: error.message
        });
    }
});


// Discord APIのレスポンスログ
function logDiscordResponse(method, response) {

    console.log(
        `[DISCORD] ${method} Status:`,
        response.status
    );

    const headerNames = [
        "retry-after",
        "x-ratelimit-global",
        "x-ratelimit-scope",
        "x-ratelimit-limit",
        "x-ratelimit-remaining",
        "x-ratelimit-reset-after",
        "cf-ray",
        "server"
    ];

    headerNames.forEach(name => {
        console.log(
            `[DISCORD] ${method} ${name}:`,
            response.headers.get(name)
        );
    });
}


// サーバー起動
app.listen(
    process.env.PORT || 10000,
    "0.0.0.0",
    () => {
        console.log("Discord Manager started!");
    }
);