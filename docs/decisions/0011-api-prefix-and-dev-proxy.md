# 0011. API 使用 `/api` 前綴，開發時以 proxy 連接前端

- 狀態：已採用
- 日期：2026-12-19

## 背景

開發時前端跑在 `localhost:4200`，後端跑在 `localhost:3000`。埠號不同，瀏覽器就視為不同的來源（origin），預設會擋下前端讀取後端的回應（CORS 限制）。

## 決定

- 後端以 `app.setGlobalPrefix('api')` 讓所有 API 都在 `/api` 底下。
- 前端以 Angular 開發伺服器的 proxy（`apps/web/proxy.conf.json`）把 `/api` 開頭的請求轉送到後端。前端只呼叫自己的 `/api`。

## 理由

- **沒有 CORS 問題**：對瀏覽器來說，前端只跟 `localhost:4200` 溝通，全程同一個來源。
- **前綴讓頁面路由和 API 不會衝突**：`/products/p001` 是 Angular 的商品頁，`/api/products/p001` 是回傳 JSON 的 API。沒有前綴的話，proxy 無法分辨請求要的是畫面還是資料。
- **購物車的 httpOnly cookie 最單純**：同一個來源時，不需要處理 CORS 憑證與跨站 cookie 的限制。見 [ADR 0006](0006-cart-identified-by-httponly-cookie.md)。
- 開發環境的網址結構與「同一個網域、以路徑區分」的部署方式一致。

## 代價

- e2e 測試以 `Test.createTestingModule` 建立 app，不會執行 `main.ts`，因此測試中的 app 沒有 `/api` 前綴。撰寫 API 的 e2e 測試時，需要在測試裡套用相同的設定。
- proxy 只存在於開發環境。正式環境需要另一個能依路徑轉送的入口，例如反向代理或雲端平台的轉址規則。

## 替代方案

- **後端開啟 CORS，允許前端的來源**：不需要 proxy，但帶 cookie 的請求要額外設定允許憑證，cookie 的 `SameSite` 設定也會更複雜。
- **以子網域部署**（例如 `api.shoply.com`）：前後端可以完全獨立部署，但同樣需要處理 CORS 與跨來源 cookie。正式環境最後採用同一個網域，由 Vercel 轉送 `/api`，見 [ADR 0023](0023-deployment.md)。
