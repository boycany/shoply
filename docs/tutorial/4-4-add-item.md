# 4-4 加入商品：同時送出時也不能算錯

## 要解決什麼問題

`POST /api/cart/items` 加入商品，同一個規格累加數量，不超過庫存。聽起來很簡單，直覺的寫法是「讀出來、算好、寫回去」：

```ts
const cart = await findById(cartId); // ① 讀：1 件
item.quantity += 1; // ② 算：1 + 1 = 2
await save(cart); // ③ 寫：2 件
```

一個人慢慢操作沒有問題。但使用者開了兩個分頁，或連點兩下，兩個請求就會交錯：

```
請求 A：讀到 1 ──── 算出 2 ──── 寫入 2
請求 B：   讀到 1 ──── 算出 2 ──── 寫入 2   ← A 加的那件不見了
```

B 讀取的時候 A 還沒寫入，所以兩個人都從 1 開始算。這叫**更新遺失**（lost update）。用這種寫法模擬同時加入，200 次有 149 次數量不對，而且完全沒有錯誤訊息。

## 解法一：讓資料庫自己加

不要說「把數量改成 2」，而是說「把數量加 1」。這很像 signal 的兩種寫法：

```ts
quantity.set(2); // 我算好了，直接改成 2
quantity.update((n) => n + 1); // 以你現在的值為準，加 1
```

MongoDB 的「加」是 `$inc`。它對**同一份文件**的更新會排隊，一個做完才做下一個，所以兩次都會算到。

## 解法二：把檢查放進更新的條件

庫存如果先用 JavaScript 檢查、再更新，中間一樣有時間差：兩個請求都檢查通過，加起來就超過庫存。所以條件要和更新**一起**交給資料庫，變成同一個動作。

**已經有這個規格：`increaseQuantity()`**

```ts
findOneAndUpdate(
  // 條件：有這個 sku，而且加完不會超過庫存
  { _id: cartId, items: { $elemMatch: { sku, quantity: { $lte: stock - quantity } } } },
  { $inc: { 'items.$.quantity': quantity } },
);
```

- **`$elemMatch`**：陣列裡要有**同一個**品項，同時符合兩個條件。
- **`$lte`**：小於等於。庫存 3、要加 2，目前就必須 ≤ 1。
- **`items.$`**：`$` 代表 `$elemMatch` 找到的那一個品項。

**還沒有這個規格：`appendItem()`**

```ts
findOneAndUpdate(
  // 條件：沒有任何一個品項是這個 sku
  { _id: cartId, 'items.sku': { $ne: sku } },
  { $push: { items: item } },
);
```

- **`$ne`**：不等於。用在陣列上，意思是「**沒有任何一個**等於它」，相當於 `items.every((item) => item.sku !== sku)`。
- **`$push`**：和陣列的 `push()` 一樣，加在最後面，**不會**檢查有沒有重複。所以才需要 `$ne` 把關，否則同時加入兩次，購物車就會出現兩行一樣的商品。

兩種更新都一樣：**條件不成立時什麼都不改，回傳 `null`**。

## 解法三：條件不成立時，重新來一次

`null` 的意思是：**你決定要走哪條路時，看到的資料已經過時了**。這時不能當作沒事（這次加入的商品會不見），也不必麻煩使用者重按，只要重新讀取、重新決定：

```ts
for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
  // ① 讀購物車
  // ② 檢查庫存，超過就 409
  // ③ 選一種更新；成功就 return，得到 null 就再來一圈
}
```

```
① 讀出購物車
② 合計超過庫存             → 409
③ 還沒有購物車             → createCart()，產生新的 ID
   已經有這個 sku          → increaseQuantity()
   有購物車，沒有這個 sku   → appendItem()
```

**絕大多數的時候，迴圈只跑一圈。** 以下是撞在一起時的情況。

### 例子一：兩個分頁同時第一次加入耳機

A 先成功，購物車有了耳機 1 件。

| B 的    | 讀到      | 走哪條路             | 結果                  |
| ------- | --------- | -------------------- | --------------------- |
| 第 1 圈 | 沒有耳機  | `appendItem()`       | 已經有耳機了 → `null` |
| 第 2 圈 | 耳機 1 件 | `increaseQuantity()` | 變成 2 件 → `return`  |

第 2 圈**走了不同的路**，所以要從「讀購物車」重新開始，不能只是再呼叫一次 `appendItem()`：耳機已經在裡面了，再試幾次條件都不會成立。

### 例子二：庫存 3 件，已經有 1 件，兩個分頁同時各加 2 件

A 先成功，購物車變成 3 件。

| B 的    | 讀到               | 庫存檢查        | 結果                                  |
| ------- | ------------------ | --------------- | ------------------------------------- |
| 第 1 圈 | 1 件（A 還沒寫入） | 1 + 2 = 3，通過 | 更新的條件是 ≤ 1，但現在是 3 → `null` |
| 第 2 圈 | 3 件               | 3 + 2 = 5，超過 | 409，迴圈結束                         |

從這個例子也看得出，為什麼庫存要檢查兩次：

|                   | 作用                                                    |
| ----------------- | ------------------------------------------------------- |
| JavaScript 的檢查 | 說出**原因**：庫存剩幾件、購物車已有幾件                |
| 更新的條件        | **真正擋住**超過庫存，不受時間差影響，但只會回傳 `null` |

### 為什麼最多 3 次

3 不是算出來的，換成別的小數字也可以：

- 不能是 1，那就等於沒有重試。
- 不能沒有上限，萬一程式有錯、條件永遠不成立，請求就永遠不會結束。
- 2 幾乎就夠了，連續兩次在幾毫秒的空檔中撞到，非常少見。多留一次比較保險。

`MAX_ATTEMPTS` 包含第一次，和 RxJS 的 `retry(2)` 一樣是最多執行 3 次。用完時回 503。

這種做法稱為**樂觀的並行控制**：先假設不會衝突，真的衝突了再重來。

### 三個機制各司其職

| 機制                       | 防止                         |
| -------------------------- | ---------------------------- |
| `$inc`                     | 兩次加入只算到一次           |
| `$ne`、`$elemMatch` 的條件 | 重複的行、超過庫存           |
| `for` 迴圈                 | 條件不成立時，這次的加入不見 |

## 驗證請求的內容（`cart-body.ts`）

TypeScript 的型別在執行時已經不存在，請求的內容可以是任何東西。MongoDB 以 `$` 開頭的運算子，可能被拿來攻擊：

```json
{ "productId": "p001", "sku": { "$ne": null }, "quantity": 1 }
```

如果直接把 `sku` 放進查詢條件，意思就從「這個規格」變成「任何規格」，這叫 **NoSQL injection**。`parseText()` 要求一定是字串，物件會得到 400。

另外，後端只取出認得的三個欄位。請求中多放一個 `price: 1` 也不會有作用，價格一律由後端查。

## 帶有代碼的錯誤（`api-exception.ts`）

```json
{
  "statusCode": 409,
  "code": "INSUFFICIENT_STOCK",
  "message": "Only 3 of \"p003-wht\" in stock; the cart holds 1.",
  "details": { "sku": "p003-wht", "availableStock": 3, "quantityInCart": 1 }
}
```

`message` 是給開發者看的英文，隨時可能改寫。前端依 `code` 判斷種類，再用 `details` 的數字組成中文或英文的提示。

## 自己動手看看

```bash
npm test -w api -- src/cart   # 購物車後端的全部測試
```

試試「同時送出」。打開網站，在 DevTools 的 Console 貼上：

```js
const add = () =>
  fetch('/api/cart/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId: 'p026', sku: 'p026-wht', quantity: 1 }),
  }).then((r) => r.json());
const count = (cart) => cart.items.find((i) => i.sku === 'p026-wht').quantity;

console.log('之前', count(await add()));
await Promise.all(Array.from({ length: 5 }, add)); // 同時送出 5 個
console.log('之後', count(await fetch('/api/cart').then((r) => r.json())));
```

「之後」應該剛好比「之前」多 5。

不開瀏覽器也可以用 `curl`，回應中的 `Set-Cookie` 就是購物車的 cookie：

```bash
curl -i -X POST localhost:3000/api/cart/items \
  -H 'Content-Type: application/json' \
  -d '{"productId":"p001","sku":"p001-blk-128","quantity":2}'
```

把 cookie 的值放進 `-H 'Cookie: shoply_cart=…'` 再執行一次，數量會變成 4。

## 確認理解

<details>
<summary>1. 庫存 3 件，購物車已有 1 件，兩個分頁同時各加 2 件，最後幾件？兩個請求各得到什麼？</summary>

3 件。先完成的成功（200），另一個得到 409，過程見例子二。

如果第二個請求晚一點才到，讀取時就已經是 3 件，那第 1 圈就會直接 409。

</details>

<details>
<summary>2. 把 <code>appendItem()</code> 的 <code>$ne</code> 條件拿掉，兩個分頁同時第一次加入耳機，購物車會變成什麼樣子？</summary>

兩行耳機，數量各 1。`$push` 不會檢查重複，兩次都成功。

總數剛好是對的，所以當下看不出問題，但其他程式都假設一個規格只有一行：改數量只會改到第一行，檢查庫存只看到第一行，移除則會兩行一起刪掉。

</details>

<details>
<summary>3. 第 1 圈的 <code>appendItem()</code> 得到 <code>null</code>，為什麼不直接再呼叫一次就好？</summary>

因為條件不會再成立：耳機已經在購物車裡了。要重新讀取，才知道該改走 `increaseQuantity()`。

</details>

## 補充

**碰到的困難**

- **一般的測試看不出更新遺失。** 測試一次只送一個請求，兩種寫法都會通過。所以另外寫了一個檢查，讓每個資料庫操作都隨機延遲，同時送出 2 到 5 個請求，重複 40 輪，再用錯誤的寫法跑一次，確認這個檢查真的抓得到問題。

**已知的限制**

- **第一次加入時同時送出兩次，會建立兩個購物車。** 兩個請求都還沒有 cookie，後端無法知道它們來自同一個人；瀏覽器只會留下其中一個 cookie，另一次加入的商品就不見了。前端以排隊送出解決（[4-7](4-7-cart-store.md)），只剩兩個分頁幾乎同時第一次加入時才會發生。
- **檢查庫存之後，商品仍可能被別人買走。** 購物車不保留庫存，真正的扣庫存會在結帳時處理，不在第一版的範圍。

**新增與修改的檔案**

| 檔案                                   | 內容                                                      |
| -------------------------------------- | --------------------------------------------------------- |
| `apps/api/src/cart/cart-body.ts`       | 檢查請求的內容                                            |
| `apps/api/src/cart/cart.service.ts`    | `addItem()` 與它用到的更新                                |
| `apps/api/src/cart/cart.controller.ts` | `POST /cart/items`，寫入 cookie                           |
| `apps/api/src/errors/api-exception.ts` | 帶有錯誤代碼的例外                                        |
| `packages/shared-types/src/`           | `AddCartItemRequest`、`MAX_QUANTITY_PER_ADD`、`ErrorCode` |

**與計劃不同的地方**

- **回傳 200，不是 201。** NestJS 的 `@Post()` 預設是 201（已建立新的資源），但這裡回傳的是修改後的購物車。
- **`details` 多了 `quantityInCart`。** 原本只有剩餘的庫存。使用者的購物車已經有 2 件、庫存 3 件，再加 2 件時，只說「剩 3 件」會讓人以為加 2 件沒問題。
- **`requestId` 還沒有。** 它要和階段 5 的 Exception Filter、階段 6 的紀錄一起做。
- **「一次最多 20 件」移到 `shared-types`**，前端的數量選單與後端的檢查使用同一個常數。
