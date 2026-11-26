# 0002. 以 npm workspaces 建立 monorepo

- 狀態：已採用
- 日期：2026-11-26

## 背景

專案包含 Angular 前端與 NestJS 後端，需要決定兩者放在同一個 repo 或分開，以及使用什麼工具管理。

## 決定

使用 **npm workspaces** 建立 monorepo：

```
shoply/
├── apps/
│   ├── web/      # Angular 前端
│   └── api/      # NestJS 後端
└── packages/     # 前後端共用的套件
```

## 理由

- 前後端都使用 TypeScript，放在同一個 repo 可以共用型別定義，API 的型別只需維護一份。
- npm workspaces 是 npm 內建功能，只負責三件事：把套件集中安裝到根目錄、整個 repo 共用一份 lockfile、讓子專案互相引用。概念單純，學習時看得清楚底層運作。

## 代價

- npm workspaces 遇到版本衝突時，會把不同版本分別安裝到子專案的 `node_modules`。前後端共用的工具（例如 Vitest）應維持相同版本。

## 替代方案

- **Nx**：功能更完整（快取、依賴圖、程式碼產生器），但會自動處理許多細節，學習時不易看清楚底層在做什麼。
- **分成兩個 repo**：前後端獨立部署較單純，但共用型別需要額外發佈套件。
