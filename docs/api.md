# API 規格

本文件記錄 API 的設計決定。實作時如有調整，需同步更新本文件。

## 共通規則

### 路徑前綴

所有 API 都在 `/api` 底下，例如 `GET /api/categories`。本文件以下列出的路徑省略這個前綴。詳見 [ADR 0011](decisions/0011-api-prefix-and-dev-proxy.md)。

### 欄位命名

回傳資料一律使用 `id`，不外洩 MongoDB 的 `_id`。前端也只使用 `id` 呼叫 API，轉換由後端負責。詳見 [ADR 0007](decisions/0007-expose-id-not-mongo-id.md)。

### 語言

有文字內容的 API（商品、分類）接受 `locale` 參數，例如 `GET /products/p001?locale=en`：

| `locale`         | 回傳的語言 |
| ---------------- | ---------- |
| 沒有帶，或空字串 | 繁體中文   |
| `zh-Hant`        | 繁體中文   |
| `en`             | 英文       |
| 其他，或重複帶   | 400        |

只影響商品與分類的文字；`message` 等給開發者看的說明固定是英文。詳見 [ADR 0016](decisions/0016-multi-language-support.md)。

### 分頁格式

分頁 API 統一回傳：

```ts
interface Page<T> {
  items: T[];
  total: number; // 符合條件的總筆數
  page: number; // 從 1 開始
  pageSize: number;
}
```

推薦商品牆也使用 `GET /products` 的分頁（見 [ADR 0022](decisions/0022-home-page.md)），不另外設計 API。

### 錯誤回應格式

所有錯誤統一回傳：

```ts
interface ErrorResponse {
  statusCode: number;
  code: string; // 固定的錯誤代碼，前端以此判斷錯誤種類
  message: string; // 一律為字串，給開發者看的說明
  details?: Record<string, unknown>; // 依錯誤種類附上前端需要的資料
  requestId: string; // 對應後端 log 的追蹤編號
}
```

範例：

```json
{
  "statusCode": 409,
  "code": "INSUFFICIENT_STOCK",
  "message": "Insufficient stock",
  "details": { "sku": "p001-black", "availableStock": 3, "quantityInCart": 2 },
  "requestId": "a1b2c3"
}
```

由 NestJS 的 Exception Filter 統一轉換，於階段 5 實作。購物車的 API 已經先回傳 `code`、`message` 與 `details`，還沒有 `requestId`。詳見 [ADR 0008](decisions/0008-unified-error-response.md)。

下文各 API 列出的錯誤代碼為初版命名，實作時可調整。

## 商品

### `GET /products/:id`

取得單一商品。

- 參數：`locale`（見[語言](#語言)）
- 回傳：`Product`
- 錯誤：`404 PRODUCT_NOT_FOUND`

### `GET /products`

分頁的商品列表，以 query 參數篩選。沒有任何參數時回傳第 1 頁的一般列表，**不會一次回傳全部商品**。

| 參數         | 說明                                                                                                                                               |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `q`          | 關鍵字搜尋，最多 100 字。比對名稱、品牌、分類名稱與說明；以空白分開的每個詞都要符合。見 [ADR 0019](decisions/0019-product-search-and-relevance.md) |
| `categoryId` | 分類篩選，包含該分類所有層級的子分類商品                                                                                                           |
| `locale`     | 回傳的語言（見[語言](#語言)）                                                                                                                      |
| `ids`        | 以逗號分隔的商品 ID，最多 50 個。依傳入順序回傳，略過不存在的 ID。不能與 `locale` 以外的參數一起使用，否則回 400                                   |
| `sort`       | `relevance`（預設；沒有關鍵字時依銷量）、`price-asc`、`price-desc`、`newest`                                                                       |
| `page`       | 頁碼，預設 1                                                                                                                                       |
| `pageSize`   | 每頁筆數，預設 20，最多 60                                                                                                                         |

- 回傳：`Page<Product>`
- 錯誤：`400 VALIDATION_FAILED`（參數不合法，例如 `ids` 超過 50 個）

參數的檢查規則（`apps/api/src/products/product-query.ts`）：

- 沒給或空字串（例如 `?page=`）時使用預設值。
- `page`、`pageSize` 只接受由數字組成的字串，`0`、`1.5`、`1e2`、`' 2 '` 等都回 400。
- 同一個參數出現兩次（例如 `?page=1&page=2`）回 400。
- 不認得的參數（例如行銷工具加上的 `utm_source`）直接忽略。
- 頁碼超過最後一頁時不是錯誤，回傳空的 `items`。
- `categoryId` 不存在時不是錯誤，回傳空的 `items`，`total` 為 0。
- 錯誤回應的格式在階段 5 統一（`code: VALIDATION_FAILED`）；在那之前是 NestJS 預設的 400 格式。

## 分類

### `GET /categories`

取得所有分類，以扁平陣列回傳。前端需要樹狀結構時自行組成。詳見 [ADR 0009](decisions/0009-flat-category-list.md)。

- 參數：`locale`（見[語言](#語言)）
- 回傳：`Category[]`

### `GET /categories/:id`

取得單一分類。

- 參數：`locale`（見[語言](#語言)）
- 回傳：`Category`
- 錯誤：`404 CATEGORY_NOT_FOUND`

## 購物車

以 httpOnly cookie 辨識訪客，網址中不帶購物車 ID。詳見 [ADR 0006](decisions/0006-cart-identified-by-httponly-cookie.md)。

修改購物車的 API 皆回傳**更新後的整個購物車**，前端不需要再查詢一次。

第一次加入商品時才建立購物車，14 天沒有修改就刪除。cookie 的設定、數量與庫存的規則見 [ADR 0021](decisions/0021-cart-rules.md)。

三支修改的 API 與 `GET /cart` 都接受 `locale` 參數（見[語言](#語言)），決定回傳的商品名稱與規格的語言。

### `GET /cart`

取得目前訪客的購物車。還沒有購物車時，回傳沒有品項的購物車。

每個品項以 `availability` 表示能否購買，只有 `available` 計入 `totalQuantity` 與 `subtotal`：

| `availability`       | 意思                 | 名稱、價格、庫存等欄位 |
| -------------------- | -------------------- | ---------------------- |
| `available`          | 可以購買             | 有                     |
| `insufficient-stock` | 有庫存，但比數量少   | 有                     |
| `out-of-stock`       | 售完                 | 有                     |
| `discontinued`       | 商品或規格已經不存在 | 沒有                   |

- 回傳：`Cart`

### `POST /cart/items`

加入商品。同一 sku 已在購物車中時，累加數量。

- Body：`{ productId: string; sku: string; quantity: number }`，`quantity` 是 1 到 20 的整數。累加後的合計可以超過 20，但不能超過庫存
- 回傳：`Cart`（200），並重新設定 cookie 的期限
- 錯誤：
  - `400 VALIDATION_FAILED`
  - `404 PRODUCT_NOT_FOUND`：商品不存在，或商品沒有這個 sku
  - `409 INSUFFICIENT_STOCK`：`details` 是 `{ sku, availableStock, quantityInCart }`
  - `503`：購物車同時被多個請求修改，重試後仍無法加入

### `PATCH /cart/items/:sku`

修改品項數量。

- Body：`{ quantity: number }`，修改後的數量，至少 1，不能超過庫存。要移除時使用 `DELETE`
- 回傳：`Cart`
- 錯誤：
  - `400 VALIDATION_FAILED`
  - `404 CART_ITEM_NOT_FOUND`：購物車沒有這個 sku，或沒有購物車
  - `404 PRODUCT_NOT_FOUND`：商品已下架，只能移除
  - `409 INSUFFICIENT_STOCK`：`details` 與加入商品時相同

### `DELETE /cart/items/:sku`

移除品項，已下架的也可以移除。

- 回傳：`Cart`
- 錯誤：`404 CART_ITEM_NOT_FOUND`

## 其他

### `GET /home`

取得首頁的區塊，依顯示的順序。詳見 [ADR 0022](decisions/0022-home-page.md)。

- 參數：`locale`（見[語言](#語言)）
- 回傳：`HomeSection[]`，依 `type` 有不同的欄位（型別在 `packages/shared-types/src/home.model.ts`）

| `type`            | 欄位                                            |
| ----------------- | ----------------------------------------------- |
| `carousel`        | `slides`：`title`、`text`、`imageUrl`、`link`   |
| `product-row`     | `title`、`products`（`Product[]`，不會是空的）  |
| `promo`           | `title`、`text`、`imageUrl`、`link`             |
| `recently-viewed` | `title`；商品由前端以 `GET /products?ids=` 取得 |
| `recommendations` | `title`；商品由前端以 `GET /products` 取得      |

`link` 是 `{ label, target, targetId }`，`target` 為 `category` 或 `product`。網址由前端決定。

- 沒有商品的 `product-row` 不會出現在回應中。
- 資料庫沒有首頁的資料時回 500，log 會提示執行 `npm run seed`。

### `GET /health`

回報 API 能不能正常工作，部署後的檢查與監控使用。

- 回傳：`{ status: 'ok' }`（200），代表 API 正在執行，資料庫也有回應
- 錯誤：`503`，資料庫在 2 秒內沒有回應。原因只寫在 log，不放進回應，因為可能包含資料庫的位址

路徑不使用常見的 `/healthz`：Cloud Run 保留了部分以 `z` 結尾的路徑。

### `POST /logs`

接收前端的錯誤與行為紀錄。

- Body：待定，於階段 6 設計。
