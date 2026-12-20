# 0014. 前端的 store 一律使用 signalStore

- 狀態：已採用
- 日期：2026-12-20

## 背景

前端開始需要保存狀態：分類資料要在 header、之後的分類頁和商品頁的麵包屑共用；header 的分類選單有自己的開關狀態，還有延遲展開、取消等規則。

`CategoriesStore` 一開始是用一般的 Angular 服務撰寫：`@Injectable` 加上 `rxResource` 與 `computed()`。它只是載入一次、組成樹狀結構的唯讀資料，這樣寫已經足夠。討論時開發者提出改用 `@ngrx/signals` 的 `signalStore`，於是比較了兩種寫法。

## 決定

- **所有 store 一律使用 `signalStore`**，不以一般服務撰寫。
- **依狀態屬於誰決定範圍**：
  - 多個頁面共用的資料：`{ providedIn: 'root' }`，放在 `stores/`（例如 `CategoriesStore`）。
  - 單一頁面或元件的 UI 狀態：提供在該元件的 `providers`，檔案放在元件旁邊（例如 `core/layout/header/category-menu.store.ts`），隨元件建立與銷毀。
- **store 不碰 DOM**。DOM 事件與查找由元件處理，再呼叫 store 的方法。
- **頁面或元件需要狀態時，先評估是否抽成 store**，把 template 與狀態邏輯分開，列出優劣後由開發者決定。簡單的開關可以留在元件；有延遲、取消、多種觸發方式等規則時，通常應放進 store。
- 依賴方向、禁止以 class 撰寫 store、store 不碰 DOM，由 ESLint 檢查（見 `eslint.config.mjs`）。

## 理由

- **整個專案只有一種 store 寫法**：看到 `stores/` 或 `*.store.ts` 就知道結構，不需要先判斷這個 store 是哪一種。
- **狀態受到保護**：`withState` 的狀態只能透過 store 自己的方法以 `patchState` 修改；`_` 開頭的成員不會出現在對外的型別中。
- **規則可以單獨測試**：例如分類選單的延遲與取消規則，在 store 的測試中以假計時器驗證，不需要模擬 DOM 事件。
- **可組合的 feature**：之後的購物車有新增、修改、刪除、與伺服器同步等狀態轉換，可以用 `withState`、`withMethods` 及自訂 feature 組合。
- **作品集**：開發者的履歷列有 ngrx/signals 的經驗，本專案提供實際的使用範例。

## 代價

- 簡單的唯讀 store 會多一些樣板：例如 `CategoriesStore` 要用 `withProps` 包住 resource，再用兩個 `withComputed`（後面的 feature 才拿得到前面的成員）。
- 多一個執行時期的相依套件 `@ngrx/signals`。
- 元件層級的 store 多一個檔案與一層間接呼叫。

## 替代方案

- **依複雜度選擇**：唯讀、從伺服器載入一次的資料用一般服務，有狀態轉換的才用 `signalStore`。程式碼最精簡，但專案中會有兩種 store 寫法，需要額外的判斷規則，新的 store 也容易不知道該用哪一種。
- **全部用一般服務加上 signal**：不需要額外套件，但狀態的保護與規則的組合都要自行實作，購物車這類較複雜的 store 會逐漸重新發明 `signalStore` 已提供的功能。
