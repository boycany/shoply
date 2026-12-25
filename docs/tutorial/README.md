# 實作筆記

每個步驟實際上怎麼做、為什麼這樣寫、碰到什麼困難，以及哪裡和原本的計劃不同。

- **決定與理由**寫在 [ADR](../decisions/)，**規格**寫在 [API 規格](../api.md)與[資料模型](../data-model.md)。這裡只連過去，不重複，記錄的是實作的過程與觀念。
- 內容以寫下當時的程式為準。之後程式有修改時，以程式與 ADR 為準。

## 階段 4：購物車

| 步驟                             | 主題                                                             |
| -------------------------------- | ---------------------------------------------------------------- |
| [4-1](4-1-cart-schema.md)        | 購物車的 schema 與自動過期（TTL 索引）                           |
| [4-2](4-2-visitor-cookie.md)     | 以 httpOnly cookie 辨識訪客                                      |
| [4-3](4-3-read-cart.md)          | `GET /cart`：純函式、N+1 查詢、可辨識聯集                        |
| [4-4](4-4-add-item.md)           | `POST /cart/items`：同時送出的請求、條件式更新、驗證輸入         |
| [4-5](4-5-change-remove-item.md) | `PATCH`、`DELETE /cart/items/:sku`：冪等、只更新需要的部分       |
| [4-6](4-6-test-with-mongodb.md)  | 以真的 MongoDB 測試（含執行方式）                                |
| [4-7](4-7-cart-store.md)         | 前端的 `CartStore`：以後端的回答為準、排隊送出修改               |
| [4-8](4-8-add-to-cart.md)        | 通知元件與「加入購物車」按鈕：螢幕閱讀器、等待中的按鈕、錯誤訊息 |
| [4-9](4-9-cart-page.md)          | 購物車頁：各種狀況的畫面、數量的還原、移除後的焦點               |
| [4-10](4-10-final-check.md)      | 最後驗證：檢查了什麼、為什麼要在資料改變之後測試                 |

## 階段 4.5：首頁

| 步驟                              | 主題                                                       |
| --------------------------------- | ---------------------------------------------------------- |
| [4.5-1](4.5-1-home-sections.md)   | 首頁區塊的資料模型：discriminator、儲存條件而不是結果      |
| [4.5-2](4.5-2-get-home.md)        | `GET /home`：由後端組合資料，避免瀑布式的請求              |
| [4.5-3](4.5-3-home-page.md)       | 首頁骨架：依 `type` 選擇元件、為什麼 store 放在全站        |
| [4.5-4](4.5-4-carousel.md)        | 輪播：原生捲動與 scroll snap、兩個來源的狀態、`inert`      |
| [4.5-5](4.5-5-promo.md)           | 促銷區塊：新增一種區塊需要改哪些地方                       |
| [4.5-6](4.5-6-recommendations.md) | 推薦商品牆：`IntersectionObserver`、`exhaustMap`、回到原位 |
| [4.5-7](4.5-7-recently-viewed.md) | 最近瀏覽：`localStorage`、`$in` 的順序、scroll anchoring   |
| [4.5-8](4.5-8-final-check.md)     | 最後驗證                                                   |
