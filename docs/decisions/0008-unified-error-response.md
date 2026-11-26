# 0008. 統一的錯誤回應格式

- 狀態：已採用
- 日期：2026-11-26

## 背景

NestJS 預設的錯誤回應為：

```json
{ "statusCode": 409, "message": "Insufficient stock", "error": "Conflict" }
```

以「購物車數量超過庫存」為例，前端希望顯示「此規格只剩 3 件」並把數量調整為 3，預設格式有以下問題：

1. 前端只能比對 `message` 文字判斷錯誤種類，後端修改訊息後前端會無聲地失效。
2. 缺少前端需要的資料（剩餘數量），前端必須再查詢一次。
3. `message` 的型別不固定：使用 `ValidationPipe` 驗證失敗時是字串陣列，其他錯誤是字串。

## 決定

所有錯誤統一回傳以下格式：

```ts
interface ErrorResponse {
    statusCode: number;
    code: string; // 固定的錯誤代碼，例如 INSUFFICIENT_STOCK
    message: string; // 一律為字串
    details?: Record<string, unknown>; // 依錯誤種類附上的資料
    requestId: string; // 對應後端 log 的追蹤編號
}
```

以 NestJS 的 **Exception Filter** 集中轉換，不在個別 API 中處理。於階段 5 實作。

## 理由

- `code` 讓前端以穩定的代碼判斷錯誤種類，不受訊息文字修改影響。
- `details` 讓前端不必再查詢一次就能顯示適當的提示。
- `message` 固定為字串，前端不需要判斷型別。
- `requestId` 讓前端回報錯誤時能對應到後端 log，是階段 6 可觀測性的基礎。

## 代價

- 需要維護錯誤代碼清單，並確保前後端一致。可放在共用型別套件中。

## 替代方案

- **沿用 NestJS 預設格式**：不需額外實作，但有上述三個問題。
