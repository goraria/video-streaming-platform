# GorBox — triển khai Video qua Media

> OAuth update — 2026-11-13: all confidential SSO token exchanges use fixed `client_secret_basic` in code; there is no auth-method environment selector. Business APIs keep `Bearer` tokens. Public PKCE clients keep `none`. A registered Post client needs a native Basic replacement and coordinated ID/secret/binding cutover.

> Runtime update (2026-11-06): standalone workers have been replaced by Vercel Queues. Worker-specific instructions below are historical. Use `bun dev` and the setup in [Managed background processing](https://github.com/gorth-io/ecosystem/blob/main/docs/managed-background-en.md), including Queue credentials and Cron recovery. Existing cross-service OAuth grants still apply.

Ngày kiểm chứng: 29/10/2026. Phạm vi sửa: Video, Media, Resource, Discovery và Insight. Không sửa ứng dụng khác, SSO hoặc các package dùng chung.

## Kết quả và giới hạn nghiệm thu

Đã triển khai luồng UGC miễn phí: tạo channel/draft → upload riêng tư qua Media → xử lý MP4/thumbnail → xác nhận kết quả → xuất bản ngay hoặc theo lịch → xem, lưu tiến độ và tương tác. Không thêm quảng cáo, thu tiền hay payout creator.

Code, migration và các kiểm thử dưới đây đã chạy. **Chưa thể coi là đã nghiệm thu upload/playback production từ đầu đến cuối**: môi trường đang kiểm tra chưa có confidential backend credentials, storage credentials/profile và FFmpeg/FFprobe. Test cloud dùng Neon thật nhưng giả lập ranh giới Media/Insight; không thay thế việc thử file thật trên thiết bị thật.

| Nhóm                    | Đã triển khai                                                                                                                                                                                    | Giới hạn còn lại                                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog/channel         | Feed DB thật; lọc loại, ngôn ngữ, category và nội dung mọi lứa tuổi; kiểm tra trạng thái chủ kênh, thời gian xuất bản, Media binding, parent series/season và Insight policy                     | Tổng số candidate feed tính trước moderation; trang có thể ít phần tử hơn limit. Chưa có tìm kiếm creator theo nickname trong form cấp quyền                          |
| Quyền                   | Owner/admin/editor được sửa; viewer chỉ preview; quyền thành viên kiểm tra lại trong transaction; thu hồi quyền và optimistic version; private/draft không lộ cho guest; unlisted không lên feed | URL đã ký có thể tiếp tục dùng tới khi hết hạn; không thể thu hồi byte đã tải xuống                                                                                   |
| Studio                  | Tạo channel, draft, sửa metadata, upload có tiến độ/hủy, retry processing, theo dõi trạng thái, xuất bản/lên lịch/xóa, quản lý thành viên và episode                                             | Form quản lý thành viên/series hiện dùng UUID; chưa phải giao diện quản trị hàng loạt                                                                                 |
| Xử lý                   | Media kiểm tra đúng app/video/owner/private bucket; FFprobe đo input và output; preset MP4 tối đa 1280×720 + thumbnail WebP; chỉ ready sau khi đủ kết quả                                        | Tối đa 512 MiB và 2 giờ; chưa tạo nhiều rendition/HLS/DASH hoặc CDN packaging                                                                                         |
| Player                  | VideoJS, tốc độ, fullscreen/PiP, phụ đề WebVTT; resume, retry; tự xin URL mới khi tua/lỗi do chữ ký hết hạn, giữ vị trí/tốc độ                                                                   | Chưa chạy ma trận trình duyệt/mobile với file thật; HLS engine còn nhưng output mới hiện là MP4, không tuyên bố adaptive streaming đã được tạo                        |
| History/view            | Resume theo tài khoản, xóa history riêng, cộng watch time theo delta, sequence chống ghi lặp, credit giới hạn theo thời gian server                                                              | View là tài khoản đăng nhập đủ thời lượng, tối đa một lần/video/ngày; guest không tăng count. Đây không phải hệ phát hiện bot hoàn chỉnh                              |
| Search/recommendation   | Discovery giữ index riêng tư; Video hydrate ID và kiểm quyền nguồn hiện tại; đồng bộ upsert/delete qua outbox; lọc ngôn ngữ; gợi ý theo channel/tag/title/type/language                          | Search lấy tối đa 100 video candidate và 100 series; chưa có ML cá nhân hóa hoặc đánh giá relevance bằng người dùng thật                                              |
| Playlist/series/caption | Playlist cá nhân và thứ tự atomic; series/season/episode cùng kênh, next episode; kiểm quyền từng video; upload/đọc/chọn WebVTT                                                                  | Chưa có quản trị season/series nâng cao hoặc công cụ biên tập phụ đề trên timeline                                                                                    |
| Tương tác/an toàn       | Resource quản lý comment/reaction/follow/bookmark/share/report; kiểm quyền nguồn ở API trực tiếp và saved collection; comment rate limit; Insight chặn nội dung/chủ thể bị hạn chế               | Không có test moderation/notification provider production với nhiều dịch vụ đang chạy thật                                                                            |
| Thông báo/telemetry     | Outbox bền vững, lease/fencing/checkpoint/backoff; thông báo chủ kênh và subscriber theo preference; QoE startup/rebuffer/error có giới hạn và idempotency                                       | QoE được ghi là `client_reported`; email/push thật phụ thuộc provider và worker Notify đã cấu hình                                                                    |
| Offline/live/OTT        | Bỏ dữ liệu/timer download giả; trang download thông báo rõ chưa khả dụng. Các demo history/download chuyển tới trang thật                                                                        | Chưa có offline cache, live ingest/Chat live integration, DRM hoặc subscription playback. Đây là các phần P2 chưa được triển khai, không quảng bá như chức năng đã có |

## Mux, Faker và dữ liệu cũ

- Runtime đang được build không còn import Mux/Mux Data, Mux player, URL phát Mux hoặc env Mux. Manifest bỏ các dependency Mux và Faker; sử dụng HlsJsVideo/VideoJS cho nguồn Media.
- Loại bỏ bộ sinh Faker và dữ liệu production nối từ fixture; các page chính đọc API/DB. Artwork fallback chỉ là ảnh thay thế khi thiếu ảnh, không sinh bản ghi catalog.
- Không sửa lịch sử migration/snapshot hoặc cây `pkg/` đã lưu trữ. Chúng có thể còn tên Mux; metadata optional peer của dependency upstream cũng có thể còn tên này. Chúng không phải tích hợp runtime đang dùng. Không chỉnh `node_modules`.
- Migration đánh dấu legacy provider asset cần upload lại, chuyển provider hiện hành sang `media`; video ready chưa có Media binding được đưa về draft/preparing. Không xóa hàng loạt catalog nhập trước đây hoặc thông tin khôi phục.
- Kiểm tra Neon cho thấy 2.548 movie nhập từ trước, ngoài 10 movie seed mới. Chúng không được coi là Faker và không bị xóa chỉ để đạt số lượng seed. Chưa có video ready trong DB sau khi chuyển sang Media; feed rỗng là đúng cho tới khi có upload thật đã xử lý/xuất bản.

## Database và seed đã chạy

Đã áp dụng `database/migrations/20261029-video-media.sql` trên Neon hiện tại. Script so sánh cấu trúc các bảng identity/session trước và sau migration trong cùng transaction; cấu trúc đó không đổi.

Thêm version, Media asset binding, view count projection và nội dung VTT vào các bảng nghiệp vụ hiện có. Chỉ thêm ba bảng điều phối do Video sở hữu:

| Bảng                     | Mục đích                                                                      |
| ------------------------ | ----------------------------------------------------------------------------- |
| `video_playback_session` | Phiên xem, sequence, credit thời lượng, hạn 6 giờ                             |
| `video_view_dedup`       | Khóa chống cộng view lặp theo user/video/ngày                                 |
| `video_delivery_outbox`  | Điều phối công việc liên dịch vụ, không phải bản sao event ledger của Insight |

Drizzle schema đã khai báo tương ứng để migration và mô hình hiện hành thống nhất. Không thêm bản sao các bảng Media asset/job, Resource interaction, Notify, Discovery index, Insight moderation, Billing hay Payment vào Video DB.

Seed có UUID xác định, chạy lại không nhân đôi. Đã kiểm tra số lượng trực tiếp trên Neon:

| Loại seed                 |    Số lượng |
| ------------------------- | ----------: |
| Video thường              |          10 |
| Short                     |          10 |
| Movie                     |          10 |
| Episode                   |          10 |
| Channel, series, season   | 10 mỗi loại |
| Category, tag, playlist   | 10 mỗi loại |
| Caption, chapter          | 10 mỗi loại |
| Local contributor profile |          10 |

Tổng 40 video draft/preparing, nội dung mô tả/caption gốc. Không sinh asset, lượt xem hoặc giao dịch giả. Contributor seed bị suspended, không có SSO account/session và không đăng nhập được. Muốn dùng chúng làm nội dung phát thật cần quản trị lại chủ sở hữu bằng quy trình phù hợp, upload file thật qua Media rồi xuất bản.

## Bảy service được dùng thế nào

| Service   | Vai trò trong Video                                                                            |
| --------- | ---------------------------------------------------------------------------------------------- |
| Media     | Upload S3 ký sẵn, credentials theo app, processing job, variant và URL phát/thumbnail riêng tư |
| Resource  | Comment/reaction, bookmark/Watch later, follow/subscriber, share/report; Source ACL là Video   |
| Discovery | Index nội dung và search candidate, đồng bộ qua outbox                                         |
| Notify    | Nhận publication event, preference, fanout và delivery theo cơ chế sẵn có                      |
| Insight   | Moderation policy, publication/view/QoE event và audit/analytics API sẵn có                    |
| Billing   | BFF/API có sẵn được giữ tương thích; không gate nội dung miễn phí bằng subscription            |
| Payment   | BFF/API có sẵn được giữ tương thích; không tạo giao dịch hoặc thu tiền để xem video            |

Không gọi Billing/Payment giả để tuyên bố có luồng trả phí. Test hai service xác nhận logic/contract hiện có, không xác nhận thanh toán sandbox/thật. API mới của bốn service còn lại dùng namespace Video và không thay đổi policy dành cho Task/Chat/Reader/Social; các bộ regression hiện có được chạy lại.

## Cấu hình cần thêm trước khi chạy thật

### 1. Backend Video

Điền trong env server của Video (`.env.local` khi phát triển, secret settings của deployment khi deploy); không đưa secret vào biến `NEXT_PUBLIC_*`:

```dotenv
NEXT_OAUTH_CLIENT_ID=<confidential-video-backend-client-hien-co>
NEXT_OAUTH_CLIENT_SECRET=<secret-cua-client-do>

AWS_ENDPOINT_URL_S3=<https-s3-origin>
AWS_ACCESS_KEY_ID=<private-key>
AWS_SECRET_ACCESS_KEY=<private-secret>
AWS_REGION=ap-southeast-1
AWS_BUCKET=<bucket-thuc-te>
```

Region phải khớp storage provider. `.env.example` liệt kê audience của bảy service tại 5052–5058; thay bằng origin HTTPS thực tế khi deploy. `NEXT_PUBLIC_AUTH_URL` phải trỏ tới SSO đang dùng, ví dụ `https://gorth-auth.vercel.app`. Giữ nguyên các biến client/session phục vụ đăng nhập đang hoạt động.

Backend tái sử dụng confidential client qua native Better Auth OAuth helpers; không thêm worker client ID, cron secret hoặc HMAC riêng. **Không chỉnh luồng đăng nhập để khắc phục thiếu backend credentials.**

### 2. Quyền OAuth trong SSO

Cấu hình resource/scope cho các confidential client hiện có qua công cụ quản trị SSO. Code không tự cấp quyền và không sửa DB SSO trong đợt này.

| Caller                            | Audience đích                                              | Scope tối thiểu                                 |
| --------------------------------- | ---------------------------------------------------------- | ----------------------------------------------- |
| Video backend                     | Media origin                                               | `video:media:delegate`                          |
| Video backend                     | Resource origin                                            | `video:resource:read`                           |
| Video backend                     | Discovery origin                                           | `video:discovery:write`                         |
| Video backend                     | Notify origin                                              | `video:notification:publish`                    |
| Video backend                     | Insight origin                                             | `video:insight:publish`, `video:insight:policy` |
| Video worker, cùng client backend | `NEXT_PUBLIC_APP_URL` của Video                            | `video:dispatch`                                |
| Media backend                     | URL chính xác `<video-origin>/internal/storage/credential` | `storage:video:credential`                      |

Token backend có TTL tối đa 600 giây; riêng credentials endpoint tối đa 120 giây. Issuer/JWKS/audience/type/scope và machine identity được kiểm bằng native Better Auth modules. Endpoint credentials từ chối browser context, cookie, user-session token và sai audience. Chỉ cấp storage scope cho confidential client Media được quản lý; client thông thường không được cấp scope này.

### 3. Media và storage profile

Trong env server Media: điền `NITRO_OAUTH_CLIENT_ID`, `NITRO_OAUTH_CLIENT_SECRET` của **Media client hiện có**, phương thức auth tương ứng; đặt `NITRO_FFMPEG_PATH`/`NITRO_FFPROBE_PATH` nếu binary không nằm trên PATH.

Operator có quyền Media `master`, context application `video`, đăng ký `POST /media/storage-profile`:

```json
{
  "bucketName": "actual-video-bucket",
  "endpoint": "https://actual-storage-origin",
  "region": "ap-southeast-1",
  "credentialsUrl": "https://actual-video-origin/internal/storage/credential",
  "enabled": true
}
```

Metadata chỉ có endpoint, bucket, region, credentials URL; không có access key/secret. Tạo Media bucket riêng tư với bucketName khớp `AWS_BUCKET`, cho phép video và giới hạn 512 MiB. Bucket thực tế phải private; đặt CORS chỉ cho các Video origin cần dùng, cho phép upload PUT/đọc GET/HEAD và các header Content-Type/Range, expose ETag/Content-Range/Accept-Ranges theo provider.

Video chỉ nhận Media asset ID đã xác minh; không nhận URL nguồn/key/endpoint tùy ý từ browser. Media xác minh đúng application, resource ID, uploader subject, private bucket và object/job variant trước khi ký. URL phát/thumbnail hết hạn sau 120 giây; Video kiểm lại quyền khi xin chữ ký mới.

### 4. Resource và worker

Đặt `NITRO_VIDEO_URL` trong env Resource bằng origin Video thực tế; production dùng HTTPS. Đây là địa chỉ callback quản lý tập trung cho Source ACL, không lấy URL từ browser.

Chạy các process worker tách khỏi serverless request:

```sh
# Video: tự xin token video:dispatch bằng confidential client đang có
# Queue consumer runs with bun dev; no separate worker command.
# Có thể chạy một vòng để kiểm tra scheduler
# Queue consumer runs with bun dev; no separate worker command.

# Media, trong repository media-storage
# Queue consumer runs with bun dev; no separate worker command.
# Queue consumer runs with bun dev; no separate worker command.
```

Máy Media worker cần FFmpeg và FFprobe. Môi trường kiểm tra hiện chưa có hai binary này. Worker Video đối soát processing, lịch publish và outbox; worker Media thực thi transcode/thumbnail. Notify cần worker/provider của chính Notify nếu bật giao email/push.

History được dọn sau 180 ngày, playback session sau 6 giờ, dedup cũ sau 31 ngày khi worker Video chạy. Outbox retry có backoff/lease và ngưỡng lỗi; cần giám sát các job hết lượt thử. Không tuyên bố có SLA nếu chưa triển khai giám sát/worker liên tục.

## Kiểm thử và bằng chứng

| Bộ kiểm tra            |               Kết quả |
| ---------------------- | --------------------: |
| Video Vitest local     | 124 test đạt, 22 file |
| Video Vitest trên Neon |           30 test đạt |
| Media                  |          103 test đạt |
| Resource               |          123 test đạt |
| Discovery              |           50 test đạt |
| Insight                |           64 test đạt |
| Notify                 |           51 test đạt |
| Billing                |           40 test đạt |
| Payment                |           44 test đạt |
| Tổng                   |          629 test đạt |

Cloud test tạo user nghiệp vụ/channel/video/playlist với UUID riêng rồi xóa fixture do chính nó tạo; không tạo tài khoản SSO, không sửa session flow. Bao phủ draft/private/unlisted/public, viewer/editor/revocation, version conflict, publish validation, caption, playlist/episode order, Source moderation, session ownership, wall-clock credit, dedup view, cộng watch time, resume/account isolation, clear history, QoE và soft delete.

Machine-token test dùng chữ ký/JWKS giả lập để kiểm native verifier với sai issuer/audience/scope/type/TTL/user identity/browser context. Chưa có bằng chứng issuance và grant configuration trên SSO production. Test processing giả lập boundary; chưa đo transcode thực tế hoặc startup/rebuffer trên máy người dùng.

Video production build bằng `pnpm exec next build --webpack` đã đạt. Bốn service thay đổi build Nitro đạt; typecheck source và test types được kiểm tra. Nitro có cảnh báo upstream về code-splitting debug name và optional `pg-native`; build vẫn thành công.

Đối chiếu SHA-256 của 22 file bảo vệ: 21 file giữ nguyên byte; `utils/formatter.ts` chỉ đổi tên/import UI type để bỏ `video-faker`, không đổi logic auth. Các file login/session/SSO được theo dõi giữ nguyên.

Lệnh chạy lại trong Video:

```sh
pnpm test
pnpm typecheck
pnpm test:cloud
pnpm db:migrate-video
pnpm db:seed-video
pnpm exec next build --webpack
```

Migration và seed đã chạy; không cần dùng `db:push` rộng để áp thay đổi này. Các thao tác cloud được thực hiện trong phạm vi người dùng đã cho phép. Không deploy, gửi email/push hay thu tiền thật trong đợt kiểm tra.

## Việc chưa thể kết luận hoàn tất

Để nghiệm thu production cần cấu hình các mục trên, upload một MP4/WebM/MOV thật, chạy worker, xác nhận output/thumbnail/subtitle, publish, xem bằng account khác và guest, thử thu hồi quyền/xóa khi đang phát, kiểm retry khi dịch vụ gián đoạn và kiểm thông báo thật. Hiện chưa chạy được chuỗi đó vì thiếu cấu hình/binary; không thay kết quả này bằng test mock.

Các phần P2 chưa có: offline thực, live ingest + Chat integration, DRM/OTT trả phí, adaptive rendition ladder, ML recommendation, công cụ creator/season quản trị nâng cao. Báo cáo này phân biệt rõ chúng với phần đã triển khai và kiểm thử; không đánh dấu toàn bộ audit là production-complete.
