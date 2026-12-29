# 4-3 讀取購物車：組合目前的價格與庫存

## 要解決什麼問題

[4-1](4-1-cart-schema.md) 決定只存四個欄位，但畫面需要名稱、圖片、單價、庫存與小計。`GET /api/cart` 要把**購物車存的東西**，和**商品現在的資料**組合起來。

```
Controller  從 cookie 讀出購物車 ID
    ↓
Service     ① 查購物車 → [{ sku, quantity, priceWhenAdded }, …]
            ② 查商品   → [{ name, price, variants, … }, …]
    ↓
toCart()    組合兩者，算出價格變動、能否購買、小計
```

分工和前端很像：controller 像元件，只負責收發；service 負責拿資料；`toCart()` 像 `computed()`，只做計算。

## 只查一次商品

直覺的寫法是在迴圈裡逐一查詢：

```ts
for (const item of items) {
  await this.productsService.findById(item.productId); // ✗
}
```

10 種商品就要查 1 次購物車加 10 次商品，這叫 **N+1 查詢問題**。改成先收集 ID，再一次查完：

```ts
const productIds = [...new Set(items.map((item) => item.productId))];
const products = await this.productsService.findByIds(productIds);
```

`findByIds()` 用的是 MongoDB 的 `$in`：**欄位的值符合清單中任何一個就算**。

```ts
find({ _id: { $in: ['p001', 'p003'] } });

// 相當於
products.filter((product) => ['p001', 'p003'].includes(product._id));
```

使用 `$in` 要注意：

- **不保證順序**：傳入 `['p003', 'p001']`，可能先回傳 `p001`。
- **找不到的直接略過**：不會報錯，也不會用 `null` 佔位。

所以 `toCart()` 先把商品做成 `Map`，再依購物車的順序用 ID 去找。找不到的，就是已下架。

`Set` 只是避免送出重複的 ID，真正避免 N+1 的是「一次查完」。

## 規則寫成純函式

「純函式」的結果只由參數決定，不讀寫任何外部的東西：

```ts
toCart(items, products, locale) → Cart
```

想測「庫存 5 件、要買 6 件」，準備兩個陣列就好，不需要資料庫，也不需要假的 service。

每個品項會得到一個狀態：

| `availability`       | 條件                     | 計入小計 |
| -------------------- | ------------------------ | -------- |
| `available`          | 庫存足夠                 | 是       |
| `insufficient-stock` | 有庫存，但比要買的少     | 否       |
| `out-of-stock`       | 庫存是 0                 | 否       |
| `discontinued`       | 商品或這個規格已經不存在 | 否       |

小計用的是**現在的價格**，不是 `priceWhenAdded`：

```ts
const unitPrice = variant.price ?? product.price; // 規格有自己的價格就用它
```

`priceChange` 只表示**方向**（`none`、`decreased`、`increased`），讓前端決定顯示哪一句話。差了多少錢，由前端用 `priceWhenAdded` 與 `unitPrice` 相減。

## 讓型別擋住錯誤

已下架的品項沒有名稱與價格，所以 `CartItem` 是兩種型別的聯集，以 `availability` 區分：

```ts
type CartItem = ListedCartItem | DiscontinuedCartItem;

item.name; // ✗ 編譯錯誤：可能是已下架的品項
if (item.availability !== 'discontinued') {
  item.name; // ✓
}
```

這叫**可辨識聯集**（discriminated union）。4-9 寫購物車頁時，忘記處理已下架的情況就無法編譯。

## `Cache-Control: no-store`

`/api/cart` 對每個人都是同一個網址，內容卻不同。如果中間有快取把某人的回應存起來，下一個人就會看到別人的購物車。`no-store` 要求任何地方都不要保存。

## 自己動手看看

```bash
npm test -w api -- cart.mapper   # 13 個通過
```

把 AirBeat 耳機（`p003`）加入購物車，再到 mongosh（或 Compass 右上角的 **Open MongoDB shell**）修改商品，每改一次就重新整理購物車頁：

```js
db.products.updateOne({ _id: 'p003' }, { $set: { price: 3990 } });
// 「比加入時便宜 NT$1,000」，小計也跟著變

db.products.updateOne({ _id: 'p003' }, { $set: { 'variants.$[].stock': 0 } });
// 「已售完，目前無法購買」，不計入小計
```

看完執行 `npm run seed` 恢復商品，購物車不受影響。

想在 Compass 的查詢欄試 `$in`，只要填條件的部分：

```js
{
  _id: {
    $in: ['p003', 'p001', 'p999'];
  }
}
```

## 確認理解

<details>
<summary>1. 手機 2 件（加入時 24,900，現在 22,900，庫存 12）、耳機 1 件（4,990，庫存 0），<code>totalQuantity</code>、<code>subtotal</code> 與手機的 <code>priceChange</code> 是什麼？</summary>

`2`、`45800`、`'decreased'`。小計是 22,900 × 2，售完的耳機不計入。

</details>

<details>
<summary>2. 購物車有 3 個品項，其中兩個是同一支手機的不同顏色。讀取一次總共查幾次資料庫？送出幾個商品 ID？</summary>

2 次：一次查購物車，一次查商品。送出 2 個 ID。

不管有幾個品項都是 2 次。沒有 cookie 時是 0 次，購物車是空的時候是 1 次。

</details>

<details>
<summary>3. <code>$in: ['p001', 'p001']</code> 會回傳幾筆？</summary>

1 筆。`$in` 是拿每個商品去問「你在清單裡嗎」，`p001` 這個商品只有一個，清單裡寫幾遍都一樣。

</details>

## 補充

**碰到的困難**

- **測試全部通過，型別檢查卻失敗。** `filter` 之後，TypeScript 仍然認為裡面可能有已下架的品項：

  ```ts
  const available = cartItems.filter((item) => item.availability === 'available');
  available.map((item) => item.unitPrice); // ✗ unitPrice 不存在
  ```

  它只有在「條件成立**若且唯若**是某個型別」時才會自動縮小。這裡條件不成立時，品項仍可能是 `ListedCartItem`（例如售完），所以它不敢推論。解法是寫一個明確的型別守衛：

  ```ts
  function isAvailable(item: CartItem): item is ListedCartItem {
    return item.availability === 'available';
  }
  ```

- **為什麼測試沒有抓到？** Vitest 執行前只會把型別拿掉，不檢查型別。所以除了 `npm test`，也要執行 `tsc` 或 `nest build`。

**新增與修改的檔案**

| 檔案                                        | 內容                          |
| ------------------------------------------- | ----------------------------- |
| `packages/shared-types/src/cart.model.ts`   | API 回傳的 `Cart`、`CartItem` |
| `apps/api/src/cart/cart.mapper.ts`          | `toCart()`                    |
| `apps/api/src/cart/cart.service.ts`         | 查資料庫，再交給 `toCart()`   |
| `apps/api/src/cart/cart.controller.ts`      | `GET /cart`                   |
| `apps/api/src/products/products.service.ts` | 新增 `findByIds()`            |

**與計劃不同的地方**

- **`CartItem` 改成兩種型別的聯集**，原因如上。
- **拿掉 `Cart.updatedAt`。** 沒有畫面需要它，而且還沒建立購物車的訪客沒有這個時間可以回傳。
- **規格被移除、商品還在時，也當作已下架。** 對使用者來說兩者相同，都是買不到。
