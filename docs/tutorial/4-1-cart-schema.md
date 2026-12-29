# 4-1 購物車的 schema 與自動過期

## 要解決什麼問題

購物車要存在資料庫。這一步先回答兩個問題，還沒有 API，畫面也看不到變化：

1. 每個品項要存哪些欄位？
2. 訪客不用登入，離開之後就不再回來，留下的購物車誰來刪？

## 只存查不到的資料

品項只有四個欄位：

```ts
{ productId: 'p001', sku: 'p001-blk-128', quantity: 2, priceWhenAdded: 24900 }
```

名稱、圖片、價格、庫存都**不存**，因為商品資料裡已經有了。存兩份的話，商品改名或改價時，購物車裡的就會過時。這和前端用 `computed()`，而不是多開一個 signal 自己同步，是同一個道理：**能推導出來的，就不要另外存**。

`priceWhenAdded` 是例外：「加入當時的價格」事後查不到，所以要存。它只用來提示「比加入時便宜」，不能拿來算錢（[ADR 0005](../decisions/0005-cart-uses-current-price.md)）。

## 讓資料庫自己刪除：TTL 索引

```ts
CartSchema.index({ updatedAt: 1 }, { expireAfterSeconds: CART_LIFETIME_SECONDS });
```

一般的索引用來加快查詢。加上 `expireAfterSeconds` 就變成 TTL（time to live）索引：MongoDB 約每 60 秒檢查一次，刪除 `updatedAt` 超過 14 天的文件。不需要另外寫排程。

分工是這樣的：

- **`updatedAt` 什麼時候改變**，由我們的程式決定：只有修改購物車時才更新。
- **什麼時候刪除**，由 MongoDB 決定：它只比較時間，不知道有沒有人來看過。

所以每天打開來看、卻從來不修改的購物車，第 15 天還是會消失：

```
第 1 天     加入商品      updatedAt = 第 1 天
第 2～14 天  只打開來看     updatedAt 還是第 1 天
第 15 天    超過 14 天    被 MongoDB 刪除
```

不讓「查看」也延長，是因為 header 在每次打開網站時都會讀取購物車。如果查看也算，每次讀取都要多寫入一次資料庫。

## 對照程式

**`schemas/cart.schema.ts`**

```ts
@Schema({ _id: false }) // 用 sku 就能找到品項，不需要 Mongoose 自動加的 _id
export class CartItemEntity { … }

@Schema({ collection: 'carts', versionKey: false })
export class CartEntity {
  @Prop({ type: String, required: true }) _id: string;
  @Prop({ type: [CartItemSchema], default: [] }) items: CartItemEntity[];
  @Prop({ required: true }) updatedAt: Date;
}
```

- **`_id` 是字串**：MongoDB 預設的 `ObjectId` 包含時間與遞增的數字，可以推測。購物車的 `_id` 會放進 cookie，知道的人就能使用這個購物車，所以改用隨機的 UUID（4-2 使用，4-4 產生）。
- **`items` 嵌入，不另開 collection**：品項總是跟購物車一起顯示、不需要單獨查詢、不會被別人共用（[資料模型](../data-model.md)的三個問題）。另外，MongoDB 修改單一文件時不會停在一半，4-4 會用到這一點。
- **`items` 要寫出 `type`**：`number`、`Date` 這種簡單的型別，Nest 可以自己推斷；陣列在執行時看不出裡面裝什麼，要明確告訴它。
- **`updatedAt` 必填**：沒有這個欄位的文件，TTL 索引永遠不會刪除。

**`cart.constants.ts`**：`CART_LIFETIME_SECONDS` 獨立成常數，因為 cookie（4-2）也使用同一個期限，兩者才會一起到期。

**`cart.module.ts`**：`MongooseModule.forFeature()` 註冊 schema，之後的 service 才能注入 model。

## 自己動手看看

```bash
npm test -w api -- cart.schema   # 4 個通過
```

在 Compass 打開 `carts`，**Indexes** 分頁會看到 `updatedAt` 的索引標示為 TTL。用 mongosh 的話：

```js
db.carts.getIndexes(); // expireAfterSeconds: 1209600，也就是 14 天
db.carts.findOne(); // 品項只有四個欄位
```

想親眼看到 MongoDB 刪除購物車，步驟在 [4-6](4-6-test-with-mongodb.md)。

## 確認理解

<details>
<summary>1. 商品改了名稱，已經在購物車裡的品項顯示舊名稱還是新名稱？</summary>

新名稱。購物車只存 `productId`，每次讀取時才去 `products` 查名稱。

</details>

<details>
<summary>2. 第 13 天改了一次數量，購物車什麼時候會被刪除？</summary>

從第 13 天重新算 14 天。`updatedAt` 變成第 13 天，之前的時間就不重要了。

</details>

## 補充

**要注意的地方**

- **之後想改成其他天數，不能只改常數。** 同一個索引已經存在時，MongoDB 不接受不同的 `expireAfterSeconds`，要先刪除舊的索引。`npm run seed` 的 `syncIndexes()` 不包含購物車。
- **`min: 1` 不是每次都會檢查。** Mongoose 預設只在寫入整份文件時檢查，用 `findOneAndUpdate` 修改時不會，所以數量要在 API 層先驗證（4-4）。

**新增的檔案**（`apps/api/src/cart/`）：`cart.constants.ts`、`schemas/cart.schema.ts`、`cart.module.ts`。

**與計劃不同的地方**：沒有。
