# 4-2 以 httpOnly cookie 辨識訪客

目標：沒有登入，也能讓同一個瀏覽器每次都拿到自己的購物車。

## 新增的檔案

| 檔案（`apps/api/src/cart/`） | 內容                                      |
| ---------------------------- | ----------------------------------------- |
| `cart-cookie.ts`             | cookie 的名稱與設定，`CartCookie.write()` |
| `cart-cookie.spec.ts`        | 以真的 HTTP 請求檢查 `Set-Cookie`         |

## cookie 怎麼運作

```
1. 第一次加入商品
   瀏覽器 ── POST /api/cart/items ──────────────▶ 後端建立購物車
   瀏覽器 ◀─ Set-Cookie: shoply_cart=8f3a… ────── 後端

2. 之後的每一次請求，瀏覽器自動帶上
   瀏覽器 ── GET /api/cart ─ Cookie: shoply_cart=8f3a… ─▶ 後端找到同一個購物車
```

前端不需要寫任何程式：不用讀、不用存，也不用自己加進請求。

## 重點

### 讀取與寫入

NestJS 12.1 起內建 cookie，不需要網路上常見的 `cookie-parser` 套件。

```ts
// 讀取：沒有這個 cookie 時是 undefined
@Cookies(CART_COOKIE) cartId: string | undefined

// 寫入：需要原本的 response 物件
@Res({ passthrough: true }) response: unknown
this.cartCookie.write(response, cartId);
```

`passthrough: true` 很重要。NestJS 看到 `@Res()` 會以為你要自己送出回應，就不處理方法回傳的值，請求會一直等不到回應。加上它表示「我只是借用一下，回應還是由你送出」。

### 每個設定擋住什麼

| 設定              | 沒有的話                                                                       |
| ----------------- | ------------------------------------------------------------------------------ |
| `httpOnly`        | 網頁若被植入惡意程式，`document.cookie` 就能讀走購物車 ID                      |
| `sameSite: 'lax'` | 別的網站放一個表單送到 shoply，瀏覽器會帶上 cookie，購物車就被別人修改（CSRF） |
| `secure`          | 在未加密的網路上，cookie 會以明文傳送                                          |
| `path: '/api'`    | 載入每個 JS 與圖片時也都帶上，沒有用處                                         |
| `maxAge`          | 關閉瀏覽器後 cookie 就消失                                                     |

### 為什麼是獨立的 class

寫 cookie 需要 `HttpAdapterHost` 與 `ConfigService`，加入、修改、移除都會用到。放在一起，設定只寫一次，controller 只需要呼叫 `write()`。

## 碰到的困難

- **`maxAge` 的單位是秒。** Express 的 `res.cookie()` 是**毫秒**，網路上的範例大多是那一種。照抄會變成 14 天的 1000 倍，而且不會有錯誤訊息。測試直接檢查送出的 `Max-Age=1209600`（14 × 24 × 60 × 60）。
- **這一步還沒有真正的 API 可以測。** 測試中放了一個臨時的 controller，以 supertest 送出真的 HTTP 請求，檢查 `Set-Cookie` 的內容。如果只用假的物件檢查「有沒有呼叫 `setCookie`」，就看不出單位錯誤這類問題。

## 與計劃不同的地方

- 原本以為需要安裝 `cookie-parser`，查文件後發現已經內建，所以沒有新增套件。

## 自己看看

4-4 完成後，在瀏覽器加入一件商品，打開 DevTools → Application → Cookies，會看到 `shoply_cart` 與上面的設定。在 Console 輸入 `document.cookie` 則看不到它，這就是 `httpOnly` 的效果。
