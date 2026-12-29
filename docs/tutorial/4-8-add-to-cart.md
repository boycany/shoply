# 4-8 通知與「加入購物車」按鈕

## 要解決什麼問題

[4-7](4-7-cart-store.md) 的 store 已經能加入商品。但使用者按下按鈕之後，還需要知道三件事：有沒有在處理、成功了沒、失敗的原因。

```
按下按鈕 ─▶ 加入中… ─▶ CartStore.addItem()
                          ├─ 成功 ─▶ 通知「已加入購物車」
                          └─ 失敗 ─▶ 通知「庫存只剩 5 件，購物車已有 3 件。」
```

## 通知為什麼是一個 store

觸發通知的是商品頁，顯示通知的 `NotificationArea` 放在 `app.html`。兩者沒有父子關係，不能用 `input` / `output` 傳遞。共用一個 `NotificationStore`，任何地方都能呼叫：

```ts
this.notifications.show('info', '已加入購物車');
```

一次只有一則，新的取代舊的，也可以自己關閉。

## 倒數計時用 `switchMap`

`show()` 做了兩件**分開的**事：

```ts
patchState(store, { current: { id, kind, text }, _lastId: id }); // 1. 換掉畫面上的通知
store._dismissAfter(NOTIFICATION_DURATION[kind]); // 2. 開始倒數
```

倒數的部分：

```ts
switchMap((duration) => (duration === null ? NEVER : timer(duration))),
tap(() => store.dismiss()),
```

成功顯示 5 秒，錯誤 8 秒。新通知出現時，`switchMap` 取消上一個倒數，所以每一則都有完整的時間。

滑鼠或鍵盤焦點停在通知上時，`pause()` 送出 `null`，換成 `NEVER`（永遠不發出值的串流），倒數就停了。離開後重新計時（WCAG 2.2.1：使用者需要足夠的時間閱讀）。

## 等待中用 `aria-disabled`，不用 `disabled`

原生的 `disabled` 會讓按鈕**失去焦點**。用鍵盤的人按下 Enter 之後，焦點就跑掉了。

| 狀況   | 做法                   | 原因                       |
| ------ | ---------------------- | -------------------------- |
| 已售完 | `disabled`             | 本來就不能按               |
| 加入中 | `aria-disabled="true"` | 只是暫時的，要保留鍵盤焦點 |

`aria-disabled` 只是**告訴**螢幕閱讀器「現在不能按」，瀏覽器不會真的擋下點擊。所以 `addToCart()` 的開頭要自己檢查：

```ts
if (!product || !variant || this.isAdding()) {
  return;
}
```

## 錯誤訊息看 `code`，不看 `message`

後端的 `message` 是寫給開發者看的英文，隨時可能改寫，也沒有翻譯。`cartErrorMessage()` 依照 `code` 決定文字，庫存不足時，數字來自 `details`。遇到不認識的代碼，或根本連不上伺服器，顯示一般的「請稍後再試一次」。

## 讓螢幕閱讀器唸出通知

- `role="status"`：等目前的內容唸完才唸，用在成功。
- `role="alert"`：立刻打斷，用在錯誤。

這兩種元素只有在**內容改變時**才會被唸出來。如果元素連同文字一起出現，很多螢幕閱讀器不會唸。所以兩個空的容器一直都在頁面上，只有裡面的文字會出現和消失。

連續加入兩次，文字都是「已加入購物車」，畫面沒有改變就不會再唸一次。所以每則通知有自己的 `id`，`@for … track item.id` 會因此建立新的元素。

## 自己動手看看

```bash
npm test -w web -- --watch=false --include="**/notification.store.spec.ts"    # 5 個通過
npm test -w web -- --watch=false --include="**/product-detail-page.spec.ts"   # 23 個通過
```

在商品頁：

1. **成功**：加入商品，底部中間出現通知。把滑鼠停在上面超過 5 秒，它不會消失。
2. **等待中**：DevTools 的 Network 改成 `3G`，用 Tab 移到按鈕，按 Enter。按鈕顯示「加入中…」，焦點外框還在。
3. **失敗**：Network 改成 `Offline` 再加入一次，會看到錯誤通知。看完記得改回 `No throttling`。

## 確認理解

<details>
<summary>1. 把倒數的 <code>switchMap</code> 換成 <code>exhaustMap</code>，第一則通知顯示 4 秒後又加入一件商品，第二則會顯示多久？</summary>

大約 1 秒。第二則**會出現**，因為換掉通知的是 `patchState`，和 `exhaustMap` 無關。被忽略的是第二則的**倒數**，所以第一則的倒數在第 5 秒到期時，關掉的是畫面上的第二則。

```
0 秒          4 秒        5 秒
第一則出現 ── 第二則出現 ── 第一則的倒數到期，關掉第二則
```

</details>

<details>
<summary>2. 刪掉 <code>addToCart()</code> 裡的 <code>this.isAdding()</code> 檢查，在「加入中…」時又按一下會怎樣？</summary>

再加入一次同樣的數量。`concatMap` 不會忽略第二個，而是排隊，等第一個完成後照常送出。`concatMap` 保證順序，不負責判斷是不是重複；擋下重複是按鈕的責任。

</details>

## 補充

**通知放在底部中間，使用淺色**

一開始通知在右上角，使用和主要按鈕相同的深紫色。開發者實際使用後，改了兩件事：

- **位置改到畫面底部中間。** 原本會蓋住分類列，也擠在購物車圖示下面，反而看不清楚件數的變化。
- **背景改成淺紫色，加上陰影。** 在手機上，購物車頁捲到最底時，通知會疊在「前往結帳」上面，顏色相同時幾乎分不出來。深色塊在這個網站代表可以按的主要按鈕，通知用淺色就不會被當成按鈕。

移到底部之後，鍵盤焦點所在的按鈕可能被通知蓋住（WCAG 2.4.11）。`styles.css` 用 `scroll-margin-bottom` 讓瀏覽器多捲動一點。這個規則只套用在 `:focus-visible`（鍵盤操作）；第一次沒有加這個條件，結果用滑鼠點選靠近底部的規格時，頁面也會跳動。已經捲到最底時沒有空間可以再捲，通知仍然會暫時蓋住內容。

**碰到的困難**

- **瀏覽器測試攔截不到請求。** 測試想把 `/api/cart/items` 擋下來模擬斷線，卻沒有生效。原因是 3.5 的 locale interceptor 在網址後面加了 `?locale=zh-Hant`，測試的網址規則沒有包含它。這是測試的問題，程式不用改。
- **測試工具會等按鈕可以按。** Playwright 看到 `aria-disabled` 會自動等待，所以「連點」的測試其實是一次一次按。改成直接在頁面內觸發點擊，才真的測到連點只送出一個請求。

**新增與修改的檔案**（`apps/web/src/app/`）

| 檔案                                            | 內容                                    |
| ----------------------------------------------- | --------------------------------------- |
| `stores/notification.store.ts`                  | 目前的通知、顯示多久                    |
| `core/layout/notification/notification-area.ts` | 通知的畫面，整個網站只有一個            |
| `shared/cart-error-message.ts`                  | 把 API 的錯誤代碼換成使用者看得懂的文字 |
| `features/product-detail/product-detail-page.*` | 「加入購物車」按鈕                      |

**與計劃不同的地方**

- 錯誤訊息獨立成 `cart-error-message.ts`，因為 4-9 的購物車頁也會用到。

**目前的限制**

庫存不足時，商品頁的庫存數字（「僅剩 N 件」與數量選單）不會跟著更新，要重新整理。重新載入商品會讓已選的規格回到預設值，權衡之後先不處理；通知上已經有正確的庫存。
