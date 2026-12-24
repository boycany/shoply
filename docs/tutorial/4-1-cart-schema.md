# 4-1 購物車的 schema 與自動過期

目標：定義購物車在資料庫中的樣子，並讓 14 天沒有修改的購物車自動刪除。

## 新增的檔案

| 檔案（`apps/api/src/cart/`） | 內容                                  |
| ---------------------------- | ------------------------------------- |
| `cart.constants.ts`          | 保留期限 `CART_LIFETIME_SECONDS`      |
| `schemas/cart.schema.ts`     | `CartEntity`、`CartItemEntity` 與索引 |
| `cart.module.ts`             | 註冊 schema，並加入 `AppModule`       |

## 重點

### 只存查不到的資料

購物車的品項只有四個欄位：

```ts
{ productId: 'p001', sku: 'p001-blk-128', quantity: 2, priceWhenAdded: 24900 }
```

名稱、圖片、價格、庫存都**不存**，因為商品資料裡已經有了。存兩份的話，商品改價或改名時，購物車裡的就會過時。讀取時再查商品，拿到的一定是目前的資料（4-3 會做）。

`priceWhenAdded` 是唯一的例外：「加入當時的價格」事後查不到，所以要存。它只用來提示價格變動，不能拿來算錢（[ADR 0005](../decisions/0005-cart-uses-current-price.md)）。

### 嵌入，而不是另開 collection

用[資料模型](../data-model.md)的三個問題判斷：品項總是跟購物車一起顯示、不需要單獨查詢、不會被其他購物車共用，所以嵌入成 `items` 陣列。

嵌入還有一個好處：**MongoDB 修改單一文件時是原子的**，不會有「改到一半」的狀態。4-4 處理同時加入時會用到這一點。

### `_id` 是字串

MongoDB 預設的 `ObjectId` 包含時間與遞增的數字，可以推測。購物車的 `_id` 會放進 cookie，知道的人就能使用這個購物車，所以改用隨機的 UUID（4-2 產生）。

### TTL 索引：讓資料庫自己刪除

```ts
CartSchema.index({ updatedAt: 1 }, { expireAfterSeconds: CART_LIFETIME_SECONDS });
```

一般的索引用來加快查詢，TTL（time to live）索引多了一個作用：MongoDB 每隔約 60 秒檢查一次，刪除 `updatedAt` 超過 14 天的文件。不需要另外寫排程。

`updatedAt` 必須是日期型別，**沒有這個欄位的文件永遠不會被刪除**，所以設為必填，測試也檢查了這一點。

## 要注意的地方

- **之後想改成其他天數，不能只改常數。** MongoDB 已經有 `updatedAt` 的索引時，不接受用不同的 `expireAfterSeconds` 再建立一次，要先刪除舊的索引。`npm run seed` 的 `syncIndexes()` 只處理商品與分類，不包含購物車。
- **Mongoose 只在寫入整份文件時檢查 `min: 1` 這類規則。** 之後用 `findOneAndUpdate` 直接修改時不會檢查，所以數量要在 API 層先驗證（4-4）。

## 與計劃不同的地方

沒有。
