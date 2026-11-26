import nextEnv from "@next/env"
import postgres from "@gorth-com/structure/cores/postgres"
import { fileURLToPath } from "node:url"
nextEnv.loadEnvConfig(fileURLToPath(new URL("../", import.meta.url)), true)
const { databaseUrl } = await import("../utils/environment.ts")
if (!databaseUrl) throw new Error("DATABASE_URL is required")
const db = postgres(databaseUrl, {
    max: 1,
    prepare: false,
    connect_timeout: 10,
    onnotice() { },
})
const id = (kind, n) =>
    `5eedb0a0-0000-4000-8000-${String(kind * 1000 + n).padStart(12, "0")}`
const themes = [
    "Bình minh bên sông",
    "Một ngày trong xưởng gốm",
    "Khu vườn trên mái nhà",
    "Ghi chép về bầu trời",
    "Con đường tới thư viện",
    "Nhịp sống ở bến nước",
    "Câu chuyện của chiếc lá",
    "Âm thanh buổi sớm",
    "Đi qua mùa mưa",
    "Những ô cửa đón nắng",
]
try {
    await db.begin(async (tx) => {
        for (let n = 1; n <= 10; n++) {
            const title = themes[n - 1],
                uid = id(1, n),
                channel = id(2, n),
                series = id(3, n),
                season = id(4, n)
            // Local seed profiles are explicitly suspended and have no SSO account or session.
            await tx`INSERT INTO "user"(id,external_user_id,email,name,username,status,metadata) VALUES(${uid},${"gorbox-seed-v1-" + n},${"gorbox-seed-" + n + "@example.invalid"},${"GorBox original author " + n},${"gorbox_seed_" + n},'suspended',${JSON.stringify({ seed: "gorbox-v1", login: false })}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO channel(id,owner_user_id,name,handle,description) VALUES(${channel},${uid},${"GorBox original studio " + n},${"gorbox-original-" + n},'Original seed collection; uploads must be supplied through Media before publication.') ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO channel_member(channel_id,user_id,role) VALUES(${channel},${uid},'owner') ON CONFLICT DO NOTHING`
            await tx`INSERT INTO series(id,channel_id,title,slug,description,visibility) VALUES(${series},${channel},${title},${"gorbox-series-" + n},'Original GorBox seed series. Not a copied commercial title.','draft') ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO season(id,series_id,number,title,visibility) VALUES(${season},${series},1,${"Mùa đầu tiên — " + title},'draft') ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO category(id,name,slug) VALUES(${id(5, n)},${"Chủ đề " + n},${"gorbox-topic-" + n}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO tag(id,name,slug) VALUES(${id(6, n)},${"Góc nhìn " + n},${"gorbox-tag-" + n}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO playlist(id,owner_user_id,channel_id,name,visibility) VALUES(${id(7, n)},${uid},${channel},${"Tuyển tập " + n},'private') ON CONFLICT(id) DO NOTHING`
            for (const [kind, type] of [
                [10, "video"],
                [11, "short"],
                [12, "movie"],
                [13, "episode"],
            ]) {
                const vid = id(kind, n)
                await tx`INSERT INTO video(id,channel_id,type,title,description,slug,language_code,age_rating,visibility,status) VALUES(${vid},${channel},${type},${title + " — " + type},${"Kịch bản gốc: " + title + ". Một đoạn phim về quan sát, học hỏi và chăm sóc những điều bình dị. Chưa gắn file Media; đây là draft lưu thật, không phải video mẫu có thể phát."},${"gorbox-" + type + "-" + n},'vi','all','draft','preparing') ON CONFLICT(id) DO NOTHING`
                await tx`INSERT INTO video_tag(video_id,tag_id) VALUES(${vid},${id(6, n)}) ON CONFLICT DO NOTHING`
                await tx`INSERT INTO video_category(video_id,category_id) VALUES(${vid},${id(5, n)}) ON CONFLICT DO NOTHING`
            }
            await tx`INSERT INTO short(id,video_id) VALUES(${id(14, n)},${id(11, n)}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO movie(id,video_id,tagline,metadata) VALUES(${id(15, n)},${id(12, n)},'Một câu chuyện gốc dành cho GorBox',${JSON.stringify({ seed: "gorbox-v1", original: true })}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO episode(id,series_id,season_id,video_id,number) VALUES(${id(16, n)},${series},${season},${id(13, n)},1) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO playlist_video(playlist_id,video_id,position,added_by_user_id) VALUES(${id(7, n)},${id(10, n)},0,${uid}) ON CONFLICT DO NOTHING`
            await tx`INSERT INTO video_caption(id,video_id,language_code,label,url,status,vtt) VALUES(${id(17, n)},${id(10, n)},'vi','Tiếng Việt',${"/catalog/video/" + id(10, n) + "/caption/vi"},'ready',${"WEBVTT\n\n00:00:00.000 --> 00:00:01.000\n" + title + "\n"}) ON CONFLICT(id) DO NOTHING`
            await tx`INSERT INTO video_chapter(id,video_id,title,start_seconds,position) VALUES(${id(18, n)},${id(10, n)},'Mở đầu',0,0) ON CONFLICT(id) DO NOTHING`
        }
    })
    console.log(
        "Seeded 10 original records per content type (video, short, movie, episode), channel, series, season, category, tag, playlist, caption and chapter. Videos remain draft until verified Media uploads exist; no fake assets, views or service data were created."
    )
} catch (error) {
    console.error("Video seed failed", {
        code: /^[A-Z0-9_]+$/.test(error?.code ?? "") ? error.code : "unknown",
    })
    process.exitCode = 1
} finally {
    await db.end()
}
