# 4-4 加入商品：同時送出時也不能算錯

目標：`POST /api/cart/items` 加入商品，同一個規格累加數量，不超過庫存。第一次加入時建立購物車。

## 新增與修改的檔案

| 檔案                                   | 內容                                                      |
| -------------------------------------- | --------------------------------------------------------- |
| `apps/api/src/cart/cart-body.ts`       | 檢查請求的內容                                            |
| `apps/api/src/cart/cart.service.ts`    | `addItem()` 與它用到的更新                                |
| `apps/api/src/cart/cart.controller.ts` | `POST /cart/items`，寫入 cookie                           |
| `apps/api/src/errors/api-exception.ts` | 帶有錯誤代碼的例外                                        |
| `packages/shared-types/src/`           | `AddCartItemRequest`、`MAX_QUANTITY_PER_ADD`、`ErrorCode` |

## 最重要的觀念：同時送出的請求

直覺的寫法是「讀出來、算好、寫回去」：

```ts
const cart = await findById(cartId); // ① 讀：數量 1
item.quantity += 1; // ② 算：1 + 1 = 2
await save(cart); // ③ 寫：數量 2
```

一個人慢慢操作沒有問題。但使用者連點兩下，或開了兩個分頁，兩個請求就會交錯：

```
請求 A：讀到 1 ─────────── 寫入 2
請求 B：      讀到 1 ─────────── 寫入 2     ← 加了兩次，數量卻只多 1
```

後寫入的蓋掉先寫入的，這叫做**更新遺失**（lost update）。用這種寫法模擬同時加入兩次，200 次中有 149 次數量不對，而且完全沒有錯誤訊息。

### 解法：讓資料庫自己計算

不要告訴資料庫「數量改成 2」，而是「數量加 1」：

```ts
findOneAndUpdate(
  { _id: cartId, items: { $elemMatch: { sku, quantity: { $lte: stock - quantity } } } }, // 條件
  { $inc: { 'items.$.quantity': quantity } }, // 加
);
```

MongoDB 對**同一份文件**的更新會排隊，一個做完才做下一個，所以兩次 `$inc` 都會算到。

- **`$inc`**：在目前的值上增加，不需要先知道目前是多少。
- **`$elemMatch`**：陣列中要有「**同一個**元素」同時符合兩個條件：是這個 sku，而且加完不超過庫存。
- **`items.$`**：`$` 代表剛才 `$elemMatch` 找到的那一個元素。

### 把檢查也放進條件裡

庫存的檢查如果寫在 JavaScript，同樣會有時間差：兩個請求都檢查通過，然後都加上去，合計就超過庫存。放進更新的條件，檢查與修改就是**同一個動作**。條件不符合時什麼都不會改，回傳 `null`。

### 完整的流程

```
讀出購物車（只用來決定要用哪一種更新）
 ├─ 合計超過庫存        → 409
 ├─ 還沒有購物車        → 建立，產生新的 ID
 ├─ 已經有這個 sku      → increaseQuantity()，$inc
 └─ 有購物車，沒有這個 sku → appendItem()，$push

更新回傳 null，代表讀出之後被別的請求改過 → 重新開始，最多 3 次
```

`appendItem()` 的條件是 `'items.sku': { $ne: sku }`（還沒有這個 sku）。兩個請求同時加入一個新的規格時，只有一個 `$push` 會成功；另一個得到 `null`，重新讀取後發現已經有了，改用 `$inc`。沒有這個條件，購物車裡就會出現兩行一樣的商品。

這種做法稱為**樂觀的並行控制**：假設通常不會衝突，真的衝突時再重試。

## 驗證請求的內容

TypeScript 的型別只存在於編譯時，請求的內容可以是任何東西，所以要在執行時檢查。

除了格式錯誤，還有**安全**的問題。JSON 可以放物件：

```json
{ "productId": "p001", "sku": { "$ne": null }, "quantity": 1 }
```

如果直接把 `sku` 放進 MongoDB 的條件，它就不再是一個值，而是「sku 不是 null」這個查詢，會符合任何規格。這叫做 **NoSQL injection**。`parseText()` 要求一定是字串，物件會得到 400。

另外，後端只取出認得的三個欄位。請求中多放一個 `price: 1` 也不會有作用，價格一律由後端查。

## 帶有代碼的錯誤

```json
{
  "statusCode": 409,
  "code": "INSUFFICIENT_STOCK",
  "message": "Only 3 of \"p003-wht\" left, 1 of them already in the cart.",
  "details": { "sku": "p003-wht", "availableStock": 3, "quantityInCart": 1 }
}
```

`message` 是給開發者看的英文，隨時可能改寫。前端依 `code` 判斷種類，再用 `details` 的數字組成中文或英文的提示。

## 碰到的困難

- **只有讀取和更新還不夠，需要重試。** 一開始只想到「有就加、沒有就新增」，但在判斷「沒有」之後、新增之前，另一個請求可能已經新增了。更新的條件會擋住重複，但這次的加入就會消失，所以要重新開始。
- **一般的測試看不出更新遺失。** 測試一次只送一個請求，兩種寫法都會通過。所以另外寫了一個檢查，讓每個資料庫操作都隨機延遲，同時送出 2 到 5 個請求，重複 40 輪，再用錯誤的寫法跑一次，確認這個檢查真的抓得到問題。

## 已知的限制

- **第一次加入時同時送出兩次，會建立兩個購物車。** 兩個請求都還沒有 cookie，後端無法知道它們來自同一個人；瀏覽器只會留下後收到的 cookie，另一次加入的商品就不見了。前端會在送出時停用按鈕（4-8），避免連點。
- **檢查庫存之後，商品仍可能被別人買走。** 購物車不保留庫存，真正的扣庫存會在結帳時處理，不在第一版的範圍。

## 與計劃不同的地方

- **回傳 200，不是 201。** NestJS 的 `@Post()` 預設是 201（已建立新的資源），但這裡回傳的是修改後的購物車。
- **`details` 多了 `quantityInCart`。** 原本只有剩餘的庫存。使用者的購物車已經有 2 件、庫存 3 件，再加 2 件時，只說「剩 3 件」會讓人以為加 2 件沒問題。
- **`requestId` 還沒有。** 它要和階段 5 的 Exception Filter、階段 6 的紀錄一起做。
- **「一次最多 20 件」移到 `shared-types`**，前端的數量選單與後端的檢查使用同一個常數。

## 自己看看

`npm run dev:api` 之後：

```bash
curl -i -X POST localhost:3000/api/cart/items \
  -H 'Content-Type: application/json' \
  -d '{"productId":"p001","sku":"p001-blk-128","quantity":2}'
```

回應中的 `Set-Cookie` 就是購物車的 cookie。把它的值放進 `-H 'Cookie: shoply_cart=…'` 再執行一次，數量會變成 4。
