# 4-9 購物車頁

## 要解決什麼問題

讀取和修改在 [4-7](4-7-cart-store.md) 都做好了。`/cart` 這一頁的難處在**各種狀況**：庫存變少、價格改變、商品下架、修改失敗。

```
CartPage（呼叫 CartStore、顯示通知）
   │ [item] [pending]        ▲ (quantityChange) (remove)
   ▼                         │
CartItemRow（只顯示，並回報使用者想做什麼）
```

`CartItemRow` 不認識 `CartStore`，所以測試時給它一個 `item` 就好，不用準備 API。

## 進入頁面時重新讀取

```ts
constructor() {
  this.cart.reload();
}
```

`CartStore` 在網站開啟時讀過一次，之後庫存和價格都可能改變。`reload()` 期間仍然顯示舊的內容，不會閃爍。

## 每種狀況看到什麼

| 狀況         | 畫面                                 | 計入小計     |
| ------------ | ------------------------------------ | ------------ |
| 可以購買     | 單價、數量、合計                     | 是           |
| 庫存少於數量 | 「庫存只剩 N 件，請調整數量」        | 否           |
| 已售完       | 「已售完，目前無法購買」，不能改數量 | 否           |
| 已下架       | 只有「此商品已下架」和移除按鈕       | 否           |
| 價格改變     | 「比加入時便宜／貴 NT$N」            | 依現在的價格 |

有任何品項不計入時，小計下方會說明「不包含目前無法購買的商品」。不計入的品項也不顯示合計，避免使用者加總之後發現對不起來。

`CartItem` 是可辨識聯集（見 [4-3](4-3-read-cart.md)），所以樣板必須先排除 `discontinued`，才能讀取名稱和價格，否則編譯失敗。

## 數量選單：先顯示使用者選的，失敗就還原

選單的數字有兩個來源：購物車裡的數量，以及使用者剛選、還沒確認的數量。這正是 `linkedSignal` 適合的情況：可以 `set()`，來源改變時又會重新計算。

```ts
quantity = linkedSignal({
  source: () => ({ quantity: this.item().quantity, pending: this.pending() }),
  computation: (source, previous) =>
    source.pending && previous ? previous.value : source.quantity,
});
```

- **等待中**：保留使用者選的數字。快速選了 3 再選 4 時，第一個回應（3）不會讓選單跳回去。
- **等待結束**：採用購物車的數量。

以「原本是 2，改成 5，但庫存不足」為例：

| 時間點     | `item().quantity` | `pending` | 選單顯示 |
| ---------- | ----------------- | --------- | -------- |
| 開始       | 2                 | false     | 2        |
| 使用者選 5 | 2                 | true      | 5        |
| 後端拒絕   | 2                 | false     | **2**    |

購物車的數量從頭到尾都是 2，因為 store 只有在成功時才換掉購物車。`pending` 變回 `false` 時，選單重新計算，自然回到 2。所以不需要另外寫還原的程式。

### 數量超過庫存時

購物車有 5 件，庫存只剩 3 件，選單只有 1～3。原生的 `<select>` 找不到對應的選項，就會顯示不正確的數字。所以另外加一個「5」的選項，顯示但不能再選。

## 移除之後，焦點去哪裡

按下移除後，按鈕會跟著整列消失，焦點也不見了，用鍵盤的人要從頁面最上面重新開始。所以把焦點移到標題「購物車」：

```ts
this.heading().nativeElement.focus({ preventScroll: true });
```

- `tabindex="-1"`：程式可以把焦點移過去，按 Tab 不會停在那裡。
- `preventScroll`：避免畫面跳動。
- 標題放在 `@switch` **外面**，移除最後一件、畫面換成「購物車是空的」時，它也還在。

其他無障礙的處理：

- 「移除」按鈕的名稱包含商品和規格，例如「移除 Nova X5 曜石黑 / 128GB」。只聽到五次「移除」分不出是哪一個。
- 小計使用 `aria-live="polite"`，改數量之後會唸出新的金額。
- 圖片和名稱是同一個連結，圖片對鍵盤與螢幕閱讀器隱藏，不需要按兩次 Tab。

## 自己動手看看

```bash
npm test -w web -- --watch=false --include="**/cart-page.spec.ts"       # 11 個通過
npm test -w web -- --watch=false --include="**/cart-item-row.spec.ts"   # 14 個通過
```

1. **數量選單**：DevTools 的 Network 改成 `3G`，同一個商品快速選 3 再選 4。那一列變淡，選單一直停在 4。
2. **庫存不足**：把 p003 加入 3 件，在 Compass 把該規格的庫存改成 1，再重新整理購物車頁。會看到「庫存只剩 1 件」，小計也不包含它。
3. **移除**：用鍵盤 Tab 到「移除」，按 Enter，再按一次 Tab。焦點從標題的下一個連結繼續，不會回到頁面最上面。

看完記得把 Network 改回 `No throttling`，並執行 `npm run seed` 還原庫存。

## 確認理解

<details>
<summary>1. 數量原本是 2，改成 5，後端回傳 409。選單最後顯示多少？是誰讓它變成這個數字的？</summary>

2，由 `linkedSignal` 還原。購物車的數量一直是 2，`pending` 變回 `false` 時重新計算，就採用它。

不是因為重新載入。409 時 store 確實會 `reload()`，但目的是更新**庫存**等過時的資訊。如果是斷線或 500，不會重新載入，選單一樣會回到 2。

</details>

<details>
<summary>2. 如果把標題放進 <code>@case ('ready')</code> 裡面，什麼時候會出問題？</summary>

- 載入中、空的、錯誤這三種狀態都看不到標題。
- 移除**最後一件**商品時，畫面從 `ready` 換成 `empty`，標題跟著消失，剛移過去的焦點也不見了。

</details>

## 補充

**碰到的困難**

- **NgOptimizedImage 的 `priority`。** Angular 提醒第一張圖片是 LCP（最大內容繪製），應該優先載入。第一次的做法是 `[priority]="$first"`，結果移除第一列之後，第二列變成第一列，`priority` 改變，Angular 直接丟出錯誤。解法是讓每一列記住最初的值，仍然用 `linkedSignal`。
- **手機版的合計忽左忽右。** 金額短的排在數量旁邊，長的換到下一行。改成一律獨立一行，並加上「合計」。
- **同一個翻譯 ID 出現兩種空白。** 路由標題是 `"購物車"`，HTML 換行之後變成 `" 購物車 "`，工具視為不同的文字。頁面標題改用自己的 ID。

**新增與修改的檔案**（`apps/web/src/app/`）

| 檔案                             | 內容                                             |
| -------------------------------- | ------------------------------------------------ |
| `features/cart/cart-page.*`      | 頁面：各種狀態、小計、呼叫 `CartStore`、顯示通知 |
| `features/cart/cart-item-row.*`  | 一個品項：只顯示，並回報使用者想做什麼           |
| `features/cart/cart-skeleton.ts` | 載入中的灰色方塊                                 |
| `shared/ui/quantity-select/`     | 目前的數量可以超過上限                           |
| `app.routes.ts`                  | `/cart`                                          |

**與計劃不同的地方**

- Avion 沒有移除按鈕，我們加上文字按鈕。
- Avion 的手機版沒有每列的合計，我們保留，因為數量常常不是 1。
- 規格直接顯示「曜石黑 / 128GB」，不加「顏色：」，所以不需要搬動 `option-labels.ts`。
