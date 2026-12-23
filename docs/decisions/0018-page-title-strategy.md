# 0018. 頁面標題：自訂 TitleStrategy，資料載入後由頁面更新

- 狀態：已採用
- 日期：2026-12-23

## 背景

瀏覽器分頁的標題要統一成「[頁面標題] | Shoply」，例如「首頁 | Shoply」「找不到頁面 | Shoply」。有些頁面的標題要等資料回來才知道，例如商品頁要顯示「[商品名稱] | Shoply」，之後的分類頁也要顯示分類名稱。

Angular 路由的 `title` 可以是字串，也可以是 resolver 函式（`ResolveFn<string>`）。Router 在導覽結束時，交給 `TitleStrategy` 服務把標題寫到分頁上。

## 決定

- **自訂 `ShoplyTitleStrategy`**（`core/title/`），繼承 `TitleStrategy`，負責加上「 | Shoply」。路由沒有 `title` 時只顯示「Shoply」。
- 在 `app.config.ts` 以 `{ provide: TitleStrategy, useExisting: ShoplyTitleStrategy }` 取代 Angular 預設的策略。
- **路由的 `title` 只寫固定的字串**，要等資料的頁面也先給一個預設標題，例如商品頁是「商品」。
- **頁面拿到資料後呼叫 `setPageTitle()`** 更新標題，例如商品頁在商品載入後設定商品名稱。
- **只有 query 參數改變時，保留頁面設定的標題**（2026-12-23 補充）。列表換頁或換排序時，Router 會再次套用路由的標題，但分類名稱沒有變，頁面不會重新設定；所以策略記住目前路徑的標題，路徑改變時才清掉。

## 理由

- **格式只寫在一個地方**：固定標題與動態標題都經過同一個策略，之後要改格式或配合多語系（階段 3.5），只需要改一處。
- **不用 title resolver**：resolver 會在導覽時自己去拿資料，頁面的 store 又會再拿一次，**同一份資料打兩次 API**；而且 resolver 完成之前 Angular 不會切換頁面，使用者點了連結會覺得沒有反應，頁面的骨架畫面也沒有機會出現。
- **先顯示預設標題**：導覽一結束分頁標題就會更新，不會停在上一頁的標題。
- **`useExisting` 而不是 `useClass`**：`useClass` 會另外建立一個實例，Router 與頁面用的就不是同一個；之後若在策略中加入狀態（例如切換語系時重新套用目前的標題），兩邊會不同步。

## 代價

- 要等資料的頁面需要自己記得呼叫 `setPageTitle()`，路由設定中看不出最後的標題。
- 資料載入前會短暫顯示預設標題（「商品 | Shoply」）。

## 替代方案

- **路由的 title resolver**：設定集中在路由，但有上述打兩次 API 與導覽卡住的問題。若 resolver 與頁面共用快取可以避免重複請求，但會讓資料流程變複雜。
- **每個頁面自己呼叫 `Title.setTitle()`**：最簡單，但格式分散在各頁面，固定標題的頁面也都要寫一次。
