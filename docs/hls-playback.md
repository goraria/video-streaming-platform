# Existing HLS playback

## Required backend policy configuration

HLS bypasses Media transcoding, not moderation. Public catalog/detail/playback must still query Insight using a confidential backend OAuth client. Configure `NEXT_OAUTH_INSIGHT_AUDIENCE` (local example: `http://localhost:5058`), `NEXT_OAUTH_CLIENT_ID`, `NEXT_OAUTH_CLIENT_SECRET` and the existing token endpoint method. The client must already be registered at SSO for the Insight resource and `video:insight:policy` scope. The public Generic OAuth login client cannot replace it. Restart the app after configuration.

`insight_policy_not_configured` returns 503 when these required settings are absent. Server logs `[video/platform/config]` list missing/invalid variable names only, never credential values. This does not authorize skipping policy checks or returning an empty moderation response. Configuration of the actual confidential client is an operator prerequisite; code does not create SSO clients or read private env files.

## Registering HLS sources

GorBox supports existing HTTPS `.m3u8` sources alongside Media uploads. No schema migration or auth change is needed.

1. Configure server `NEXT_VIDEO_HLS_ORIGINS` with exact, trusted public HTTPS origins, comma separated, for example `https://cdn.example.com,https://video.example.com`. Restart the app after changes. Empty configuration rejects HLS registration/delivery. Only operators should configure this list; it authorizes server GET requests to these destinations.
2. Open Creator Studio as a channel editor/owner or app administrator. In the HLS form, enter a URL or leave it blank to reuse the newest saved `video_asset.url`. Supply the actual duration in seconds (1–7200).
3. Select **Validate HLS source**. The backend checks edit permission and version before probing, then checks them again in the transaction. Existing Media-backed videos cannot be replaced through this endpoint.
4. Registration sets the video to **ready + draft**, never public automatically. Publish with the existing publish controls. Existing imported draft/errored rows remain unchanged until explicitly registered/published.

The probe permits HTTPS, exact configured origins and a .m3u8 pathname (query signatures permitted). URL userinfo/fragments and redirects are rejected. GET is bounded to 10 seconds and 256 KiB; the body must start with #EXTM3U and contain a media-segment or variant declaration. This validates the entry manifest, not all segments, variant playlists, encryption keys, codec support or actual duration. Duration is editor-supplied metadata, not an FFmpeg measurement.

Catalog, channel counts, search/recommendation candidates and scheduled publication accept ready external-HLS assets in addition to Media references. Playback still checks video/channel/account visibility and moderation policy before exposing the URL. History, view deduplication, QoE and session renewal use the existing playback flow.

The legacy asset-provider enum only contains `media`; external sources are distinguished by protected `video_asset.metadata.source = "external-hls"` and ready status. Registration creates a new asset record, retaining old records, and invalidates previously registered HLS records for the same video. It never treats an arbitrary old URL/errored asset as playable automatically. URLs are absent from public catalog/detail DTOs and returned only at the authorized delivery boundary.

The browser loads HLS directly using the existing HlsJsVideo player. The CDN must allow browser access to manifests, segments and keys; this implementation does not proxy arbitrary segment URLs. Once delivered, a public external URL cannot be revoked at the CDN by the app; private playback needs CDN-side access enforcement. The 120-second delivery TTL is an application recheck interval, not a claim that the upstream URL is signed or renewed. Expired upstream signatures require an updated source URL.

Verification: full Vitest suite passed 145 tests / 25 files; typecheck passed. Manifest/URL tests and mocked service tests cover origin admission, size/status failures, signed query preservation, denied editors, version conflicts, refusal to replace Media, failed probe without mutation, and draft registration. Registration also queues the existing publication event so downstream policy/index state follows the return to draft. Actual CDN/browser playback and cloud activation of imported records have not been performed. Production build could not be verified: the first run could not fetch Google Fonts; the network-enabled retry hit a Turbopack/PostCSS sandbox error binding a child-process port (EPERM).
