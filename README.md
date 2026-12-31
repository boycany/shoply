# Shoply

虛構品牌的電商網站，從資料建模、API 到前端都從零開始。

A mock e-commerce site built from scratch with Angular, NestJS and MongoDB, in Traditional Chinese and English.

**線上網站**：[shoply-lilac.vercel.app](https://shoply-lilac.vercel.app)（[English](https://shoply-lilac.vercel.app/en/)）

<p>
  <img src="docs/images/home-desktop.jpg" alt="首頁的桌面版：主視覺輪播" width="68%" />
  <img src="docs/images/home-mobile.jpg" alt="首頁的手機版：主視覺輪播與熱銷商品" width="21%" />
</p>

## 功能

- 首頁：輪播、熱銷與新品、推薦商品牆、最近瀏覽
- 分類、中英文搜尋、排序與分頁
- 購物車：不用登入，提示庫存與價格的變動
- 繁體中文與英文，可以只用鍵盤操作

結帳為 DEMO，不會真的成立訂單。

## 技術

| 範圍 | 使用                                        | 為什麼                                                                                                                               |
| ---- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 前端 | Angular 22、NgRx SignalStore、Tailwind CSS  | [SignalStore](docs/decisions/0014-signal-store-for-all-stores.md)、[Tailwind CSS](docs/decisions/0013-avion-design-with-tailwind.md) |
| 後端 | NestJS 12、MongoDB                          | [NestJS 與 MongoDB](docs/decisions/0001-nestjs-and-mongodb.md)                                                                       |
| Repo | npm workspaces，前後端共用 API 的型別       | [Monorepo](docs/decisions/0002-npm-workspaces-monorepo.md)                                                                           |
| 品質 | Vitest、ESLint、Prettier，commit 前自動檢查 | [ESLint 與 Prettier](docs/decisions/0010-eslint-for-all-workspaces.md)                                                               |

```mermaid
flowchart LR
  browser[瀏覽器] --> vercel["Vercel<br/>Angular"]
  vercel -->|"/api"| run["Cloud Run<br/>NestJS"]
  run --> atlas[("MongoDB<br/>Atlas")]
```

## 在本機執行

需要 Node.js 24（或 22.22.3 以上的 22 版）與 Docker。

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env   # 兩個檔案的密碼改成一樣
docker compose up -d
npm install
npm run seed
npm run dev:api                          # 另開一個終端機：npm run dev:web
```

打開 http://localhost:4200

## 開發方式

需求、設計決定與驗收由我負責，程式由我與 AI Agent 共同完成。
