# 4-2 以 httpOnly cookie 辨識訪客

## 要解決什麼問題

沒有登入，後端怎麼知道「這是誰的購物車」？

答案是把購物車的 ID 放進 **cookie**。瀏覽器會保存它，之後每次呼叫 API 都自動帶上：

```
第一次加入商品
  瀏覽器 ── POST /api/cart/items ─────────▶ 後端建立購物車 8f3a…
  瀏覽器 ◀─ Set-Cookie: shoply_cart=8f3a… ─ 後端

之後每一次
  瀏覽器 ── GET /api/cart ───────────────▶ 後端用 8f3a… 找到購物車
            Cookie: shoply_cart=8f3a…
```

和前端常見的「JWT 放 `localStorage`，再用 interceptor 加上」比較：

|                     | `localStorage` + interceptor | cookie                 |
| ------------------- | ---------------------------- | ---------------------- |
| 誰存                | 前端                         | 瀏覽器，依後端的指示   |
| 誰帶上              | 前端的 interceptor           | 瀏覽器自動             |
| JavaScript 讀得到嗎 | 可以                         | 設定 `httpOnly` 就不行 |

所以前端的 `CartApi` 裡，沒有任何處理購物車 ID 的程式。

## 每個設定的用途

```ts
httpOnly: true,
sameSite: 'lax',
secure: NODE_ENV === 'production',
path: '/api',
maxAge: CART_LIFETIME_SECONDS,
```

| 設定              | 作用                                                                   |
| ----------------- | ---------------------------------------------------------------------- |
| `httpOnly`        | 網頁中的 JavaScript 讀不到，被植入惡意程式時 ID 不會被偷走             |
| `sameSite: 'lax'` | 其他網站送出的修改請求不會帶上它（CSRF，見下一節）                     |
| `secure`          | 只透過 HTTPS 傳送；開發時的 localhost 沒有 HTTPS，所以只在正式環境開啟 |
| `path: '/api'`    | 只有 API 請求才帶上，載入 JS 與圖片時不帶                              |
| `maxAge`          | 保留 14 天；沒有的話，關閉瀏覽器就消失                                 |

## CSRF 是什麼

**CSRF（跨站請求偽造）**：別的網站趁你不知情，用你的身分送出請求。它利用的正是「瀏覽器自動帶上 cookie」。

```
1. 你登入 bank.com，瀏覽器存了 cookie
2. 又打開 evil.com，頁面藏了一個表單，自動 POST 到 bank.com/transfer
3. 瀏覽器自動帶上 bank.com 的 cookie，銀行以為是你本人
```

壞人從頭到尾不知道 cookie 的內容，只是讓你的瀏覽器替他送出請求。所以 `httpOnly` 擋不住它，要靠 `sameSite`：

| 從別的網站發起的請求       | `none` | `lax` | `strict` |
| -------------------------- | ------ | ----- | -------- |
| `POST` 表單、`fetch`、圖片 | 帶     | 不帶  | 不帶     |
| 點連結跳轉過來（`GET`）    | 帶     | 帶    | 不帶     |

`lax` 放行跳轉，是為了讓使用者從搜尋結果點進來時，仍然是登入的狀態。代價是一個前提：**`GET` 只能讀取，不能修改資料**。我們的加入、修改、移除分別是 `POST`、`PATCH`、`DELETE`。

兩個設定用一句話區分：

> `httpOnly` 防止網頁中的惡意 JavaScript **讀取** cookie；`sameSite` 防止外部網站**利用**你的 cookie 送出修改的請求。

## DevTools 看得到 ID，還安全嗎

安全。DevTools 看到的是**你自己的** cookie，在你自己的電腦上。要防的是別人拿到它：

| 別人的方法             | 擋住它的是                  |
| ---------------------- | --------------------------- |
| 在網頁植入惡意程式讀取 | `httpOnly`                  |
| 在公共網路上偷看       | `secure`，傳輸過程是加密的  |
| 猜一個 ID              | 隨機的 UUID，組合多到猜不到 |

`httpOnly` 只限制網頁裡的 JavaScript，不限制瀏覽器自己的工具。它也不是萬能的：被植入的惡意程式雖然讀不到 ID，仍然可以在你的頁面上直接呼叫 API。

## 對照程式

**`cart-cookie.ts`** 與 controller：

```ts
// 讀取：沒有這個 cookie 時是 undefined
@Cookies(CART_COOKIE) cartId: string | undefined

// 寫入：需要原本的 response 物件
@Res({ passthrough: true }) response: unknown
this.cartCookie.write(response, cartId);
```

- **`passthrough: true`**：NestJS 看到 `@Res()`，會以為你要自己送出回應，就不處理方法的回傳值，請求會一直等下去。加上它表示「我只借用一下，回應還是由你送出」。
- **`CartCookie` 是獨立的 class**：加入、修改、移除都要寫 cookie，設定只寫一次。

## 自己動手看看

```bash
npm test -w api -- cart-cookie   # 4 個通過
```

打開網站與 DevTools 的 **Network**：

1. 加入一件商品，點 `items` 請求，在 Response Headers 找 `Set-Cookie`，對照上面的設定。開發環境沒有 `Secure` 是正常的。
2. 重新整理，點 `cart` 請求：Request Headers 有 `Cookie`，但**沒有** `Set-Cookie`。這就是「只看不改，不會延長 14 天」（[4-1](4-1-cart-schema.md)）。

在 Console 輸入 `document.cookie` 看不到它，但這**不能**證明 `httpOnly` 有效：頁面的路徑是 `/`，光是 `path: '/api'` 就讓它不會出現。要確認的話，看 `Set-Cookie` 裡有沒有 `HttpOnly`。

## 確認理解

<details>
<summary>1. 一般視窗加了 3 件商品，用無痕視窗打開同一個網站，header 顯示幾件？</summary>

0 件，圖示旁邊沒有數字。無痕視窗有自己獨立的 cookie，後端沒收到 `shoply_cart`，就當成新的訪客。

</details>

<details>
<summary>2. 假設 cookie 永遠不過期，20 天沒動購物車，再打開網站會看到什麼？</summary>

空的購物車。cookie 還在，但資料庫的購物車已經被 TTL 索引刪除了，後端找不到就回傳空的，不會報錯。

再次加入商品時，會建立**新 ID** 的購物車，不沿用 cookie 裡的舊 ID。cookie 的內容可以被人修改，如果瀏覽器給什麼就用什麼，壞人可以先選好一個自己知道的 ID，想辦法放進你的瀏覽器。

</details>

<details>
<summary>3. 如果「移除品項」做成 <code>GET /api/cart/remove?sku=…</code>，壞人放一個連結騙你點，會怎樣？</summary>

品項會被移除。點連結是跳轉的 `GET`，`lax` 會放行並帶上 cookie。問題出在用 `GET` 修改資料。

</details>

## 補充

**碰到的困難**

- **`maxAge` 的單位是秒。** Express 的 `res.cookie()` 是**毫秒**，網路上的範例大多是那一種。照抄會變成 14 天的 1000 倍，而且沒有錯誤訊息。所以測試送出真的 HTTP 請求，直接檢查 `Max-Age=1209600`，而不是檢查「有沒有呼叫寫入的函式」。
- **這一步還沒有真正的 API 可以測**，所以測試中放了一個臨時的 controller。

**新增的檔案**（`apps/api/src/cart/`）：`cart-cookie.ts`、`cart-cookie.spec.ts`。

**與計劃不同的地方**：原本以為要安裝 `cookie-parser`，查文件後發現 NestJS 12.1 起已經內建。
