# 4-3 讀取購物車：組合目前的價格與庫存

目標：`GET /api/cart` 回傳購物車，包含商品**目前**的名稱、價格、庫存，以及小計。這是整個購物車的核心規則。

## 新增與修改的檔案

| 檔案                                        | 內容                                |
| ------------------------------------------- | ----------------------------------- |
| `packages/shared-types/src/cart.model.ts`   | API 回傳的 `Cart`、`CartItem`       |
| `apps/api/src/cart/cart.mapper.ts`          | 純函式 `toCart()`，所有規則都在這裡 |
| `apps/api/src/cart/cart.service.ts`         | 查資料庫，再交給 `toCart()`         |
| `apps/api/src/cart/cart.controller.ts`      | `GET /cart`                         |
| `apps/api/src/products/products.service.ts` | 新增 `findByIds()`                  |

## 資料怎麼流動

```
Controller   從 cookie 讀出購物車 ID，解析 locale
    ↓
Service      ① 用 ID 查購物車     → [{ sku, quantity, priceWhenAdded }, …]
             ② 一次查出所有商品   → [{ name, price, variants, … }, …]
    ↓
toCart()     組合兩者，算出價格變動、能否購買、小計（不碰資料庫）
```

## 重點

### 把規則寫成純函式

「純函式」是指結果只由參數決定，不讀寫任何外部的東西：

```ts
toCart(items, products, locale) → Cart
```

好處是測試不需要資料庫，也不需要假的 service。想測「庫存 5 件、要買 6 件」，只要準備兩個陣列。`cart.mapper.spec.ts` 用這個方式測完所有的規則。

### 只查一次商品

直覺的寫法是在迴圈中逐一查詢：

```ts
for (const item of items) {
  const product = await this.productsService.findById(item.productId); // ✗
}
```

購物車有 10 個品項，就要查 1 次購物車加 10 次商品，這叫做 **N+1 查詢問題**。改成先收集所有 ID，用 `$in` 一次查完：

```ts
const productIds = [...new Set(items.map((item) => item.productId))]; // Set 去掉重複
const products = await this.productsService.findByIds(productIds);
```

`$in` 不保證回傳的順序，也會略過不存在的 ID，所以 `toCart()` 先把商品做成 `Map`，再依購物車的順序查找。

### 四種狀態

| `availability`       | 條件                     | 計入小計 |
| -------------------- | ------------------------ | -------- |
| `available`          | 庫存足夠                 | 是       |
| `insufficient-stock` | 有庫存，但比要買的少     | 否       |
| `out-of-stock`       | 庫存是 0                 | 否       |
| `discontinued`       | 商品或這個規格已經不存在 | 否       |

### 讓型別擋住錯誤

已下架的品項沒有名稱與價格。原本的型別規定 `name: string` 一定存在，等於要後端編一個值。改成兩種型別的聯集，以 `availability` 區分：

```ts
type CartItem = ListedCartItem | DiscontinuedCartItem;

item.name; // ✗ 編譯錯誤：可能是已下架的品項
if (item.availability !== 'discontinued') {
  item.name; // ✓
}
```

前端之後寫購物車頁時，忘記處理已下架的情況就無法編譯。這種寫法叫做**可辨識聯集**（discriminated union）。

### `Cache-Control: no-store`

`/api/cart` 對每個人都是同一個網址，內容卻不同。如果中間有快取把某個人的回應存起來，下一個人就會看到別人的購物車。`no-store` 要求任何地方都不要保存。

## 碰到的困難

- **測試全部通過，型別檢查卻失敗。**

  ```ts
  const available = cartItems.filter((item) => item.availability === 'available');
  available.map((item) => item.unitPrice); // ✗ unitPrice 不存在
  ```

  `filter` 之後，TypeScript 仍然認為裡面可能有已下架的品項。它只有在「條件成立**若且唯若**是某個型別」時才會自動縮小：這裡條件不成立時，品項仍可能是 `ListedCartItem`（例如售完），所以它不敢推論。解法是寫一個明確的型別守衛：

  ```ts
  function isAvailable(item: CartItem): item is ListedCartItem {
    return item.availability === 'available';
  }
  ```

- **為什麼測試沒有抓到？** Vitest 執行前只會把型別拿掉，不檢查型別。所以除了 `npm test`，也要執行 `tsc` 或 `nest build`。

## 與計劃不同的地方

- **`CartItem` 改成兩種型別的聯集**，原因如上。
- **拿掉 `Cart.updatedAt`。** 沒有畫面需要它，而且還沒建立購物車的訪客沒有這個時間可以回傳。
- **規格被移除、商品還在時，也當作已下架。** 計劃只提到整個商品被刪除；對使用者來說兩者相同，都是買不到，所以用同一種狀態。

## 自己看看

`npm run dev:api` 之後打開 <http://localhost:3000/api/cart>，會看到空的購物車：

```json
{ "items": [], "totalQuantity": 0, "subtotal": 0 }
```
