const express = require("express");
const app = express();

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
        return res.status(401).json({
            error: "Unauthorized"
        });
    }

    try {
        const { name, topic } = req.body;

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

        const url =
            `https://discord.com/api/v10/channels/${channelId}`;

        const headers = {
            "Authorization": `Bot ${token}`,
            "Content-Type": "application/json",
            "User-Agent":
                `DiscordBot (${process.env.RENDER_EXTERNAL_URL}, 1.0)`
        };

        // 現在のチャンネル情報を取得
        const current = await fetch(url, { headers });
        console.log("Discord API Status:", current.status);

        console.log(
            "Discord API Headers:",
            JSON.stringify(
                Object.fromEntries(current.headers.entries())
            )
        );

        if (!current.ok) {
            return res.status(current.status).send(
                await current.text()
            );
        }

        const channel = await current.json();
        console.log("Discord PATCH Status:", response.status);

        console.log(
            "Discord PATCH Headers:",
            JSON.stringify(
                Object.fromEntries(response.headers.entries())
            )
        );
        const payload = {};

        // 変更がある項目のみ更新
        if (channel.name !== name) {
            payload.name = name;
        }

        if (channel.topic !== topic) {
            payload.topic = topic;
        }

        if (Object.keys(payload).length === 0) {
            return res.json({
                message: "No changes"
            });
        }

        const response = await fetch(url, {
            method: "PATCH",
            headers: headers,
            body: JSON.stringify(payload)
        });

        res.status(response.status).send(
            await response.text()
        );

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

app.listen(
    process.env.PORT || 10000,
    "0.0.0.0",
    () => {
        console.log("Discord Manager started!");
    }
);