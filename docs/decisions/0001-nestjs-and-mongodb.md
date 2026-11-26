# 0001. 技術選型：NestJS 與 MongoDB

- 狀態：已採用
- 日期：2026-11-26

## 背景

開發者的主要經驗是 Angular 前端，希望透過本專案學習後端，朝全端工程師發展。後端與資料庫的候選包括 NestJS、Go、Python，以及 PostgreSQL、MongoDB。

## 決定

- 後端使用 **NestJS**。
- 資料庫使用 **MongoDB**。

## 理由

- NestJS 的 module、依賴注入（DI）、decorator 寫法與 Angular 非常相似，開發者能把前端經驗直接遷移過來，學習曲線最平緩。
- 前端使用 Angular、後端使用 NestJS（底層預設為 Express）、資料庫使用 MongoDB，構成完整的 MEAN stack，與求職時常見的技術要求相符。
- 前後端都使用 TypeScript，可以共用型別定義。

## 替代方案

- **Go 或 Python**：前期需要花較多時間在語言本身，延後學習後端設計的進度。
- **PostgreSQL**：完整電商的訂單、付款、庫存等交易流程，關聯式資料庫較為常見；本專案第一版以商品目錄與購物車為主，屬於 MongoDB 的適用場景。
