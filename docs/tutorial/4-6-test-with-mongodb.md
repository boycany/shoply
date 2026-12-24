# 4-6 以真的 MongoDB 測試

目標：確認購物車的 API 在真的 MongoDB 上也正確，特別是單元測試看不到的部分。

## 為什麼還需要這一步

單元測試用假的物件代替資料庫，只能確認「程式送出了什麼更新」，不能確認「MongoDB 收到後真的這樣做」。以下幾件事只有真的資料庫才能證明：

- `items.$` 改到的是正確的品項
- 同時送出的更新真的會排隊
- TTL 索引真的建立了

## 執行

```bash
docker compose up -d
npm run build:types
npm run test:e2e -w api
```

測試使用同一個 MongoDB 裡的**另一個資料庫** `shoply-e2e`，自己寫入商品，結束時整個刪除，不會動到開發用的 `shoply`。

| 測試（`apps/api/test/cart.e2e-spec.ts`） | 對應的步驟 |
| ---------------------------------------- | ---------- |
| 加入、修改、移除，金額與件數正確         | 4-3～4-5   |
| 兩個訪客的購物車互不影響                 | 4-2        |
| 同時送出 10 次，數量是 11，沒有遺失      | 4-4        |
| 同時第一次加入同一個規格，只有一行       | 4-4        |
| 庫存 3 件，同時送出 5 次，只有 3 次成功  | 4-4        |
| 商品降價後，顯示目前的價格與降價提示     | 4-3        |
| 拒絕以 MongoDB 運算子代替 sku            | 4-4        |
| 不使用瀏覽器自己指定的購物車 ID          | 4-2        |
| TTL 索引存在，期限是 14 天               | 4-1        |

## 看 TTL 索引真的刪除購物車

自動化測試只確認索引存在，因為 MongoDB 約每 60 秒才清理一次，放進測試會太慢。想親眼確認，可以手動試一次：

1. 執行 `npm run dev:api`，用 [4-4](4-4-add-item.md) 最後的 `curl` 加入一件商品。
2. 進入資料庫，帳號是根目錄 `.env` 中的 `MONGO_ROOT_USER`，密碼會在執行後詢問：

   ```bash
   docker exec -it shoply-mongo mongosh -u <帳號> -p --authenticationDatabase admin shoply
   ```

3. 把剛才的購物車改成 15 天前：

   ```js
   db.carts.updateMany(
     {},
     { $set: { updatedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) } },
   );
   db.carts.countDocuments(); // 1
   ```

4. 等一到兩分鐘，再執行一次 `db.carts.countDocuments()`，會變成 0。

## 撰寫測試時要注意的地方

- **先設定環境變數，再載入 `AppModule`。** `ConfigModule.forRoot()` 在檔案被載入時就會讀取設定，所以測試用動態的 `await import()`，等資料庫名稱換好之後才載入。
- **測試中的 app 不會執行 `main.ts`**，要自己加上 `/api` 前綴。沒有前綴的話，cookie 的 `Path=/api` 不符合網址，瀏覽器（這裡是 `request.agent`）就不會送回 cookie，每次都像新的訪客。
- **刪除資料庫前先確認名稱**，避免設定錯誤時刪到開發用的資料。
