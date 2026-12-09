# Transaction（資料庫交易）

本筆記使用英文 Transaction，避免與電商的「交易」（買賣）混淆。

## Transaction 是什麼

**一組相關的修改，要嘛全部生效，要嘛全部不算，不會停在中間。**

最經典的例子是轉帳：

```
步驟 1：從 A 的帳戶扣 1,000 元   ✅
步驟 2：在 B 的帳戶加 1,000 元   ❌ 系統當機
```

- **沒有 Transaction**：A 的錢扣了，B 卻沒收到，1,000 元憑空消失。
- **有 Transaction**：步驟 2 失敗，整筆 Transaction 取消，A 的錢根本沒被扣。

## 為什麼電商需要 Transaction

電商有很多「必須一起成功」的操作，例如：

- 扣庫存，同時建立訂單
- 使用折價券，同時把折價券標記為已使用
- 付款成功，同時更新訂單狀態

只完成其中一半，就會出現「庫存扣了、訂單卻沒成立」或「折價券被用掉、訂單卻沒有折扣」這類錯誤。

## Transaction 怎麼做到「失敗時復原」

Transaction 的復原，**不是**事後把舊資料找回來，而是**舊資料從頭到尾都沒被改過**。

用 Git 分支來比喻：

```
沒有 Transaction：直接在 main 上改
  main：刪掉舊檔案 → 已經生效，大家都看到了
  main：加入新檔案 → 失敗
  結果：舊的沒了，新的也沒進來

有 Transaction：開一個分支來改
  開分支 tx
  tx：刪掉舊檔案   ← main 完全沒動，別人看到的還是舊檔案
  tx：加入新檔案
    ├─ 成功 → 合併回 main，一次生效
    └─ 失敗 → 刪掉分支 tx，main 從頭到尾沒被改過
```

Transaction 進行中的修改只存在於這筆 Transaction 自己的「分支」裡，其他人看不到。全部步驟成功後才一次「合併」，任何一步失敗就直接丟掉。

## 用 shoply 的 seed script 對照

seed script 會先清空 `categories`，再寫入新的分類：

```ts
await categoryModel.deleteMany({});
await categoryModel.insertMany(categories);
```

假設 `insertMany` 失敗（例如兩筆分類的 ID 重複），每個時間點其他人查詢時會看到：

| 時間點              | 沒有 Transaction     | 有 Transaction                           |
| ------------------- | -------------------- | ---------------------------------------- |
| 開始前              | 18 筆                | 18 筆                                    |
| `deleteMany` 之後   | **0 筆**（真的刪了） | **18 筆**（刪除只存在於 Transaction 中） |
| `insertMany` 失敗後 | **0 筆**             | Transaction 取消，**18 筆**              |

## 單一文件的修改本來就是完整的

MongoDB 對**單一文件**的修改，本身就保證「全部生效或全部不算」，不需要 Transaction。例如同時修改一份商品文件裡的價格和某個規格的庫存，不會只改了一半。

只有**同時修改多份文件**（或多個 collection）時，才需要 Transaction。這也是把規格嵌入商品文件的好處之一：修改同一個商品的資料，永遠只動到一份文件。見 [ADR 0003](../decisions/0003-embed-variants-in-product.md)。

## MongoDB 的限制：多文件 Transaction 需要 replica set

### Replica set 是什麼

一組 MongoDB 伺服器，彼此保存同一份資料的副本：

```
         寫入
          ↓
     ┌─────────┐
     │ Primary │  ← 唯一接受寫入的伺服器
     └─────────┘
       ↙     ↘    自動同步
┌───────────┐ ┌───────────┐
│ Secondary │ │ Secondary │  ← 保存完整的副本
└───────────┘ └───────────┘
```

主要目的是**高可用性**：Primary 壞掉時，一台 Secondary 會自動接手，服務不會中斷。它**不是**為了 Transaction 而存在的備份。

### 為什麼 Transaction 需要它

這是 MongoDB 實作上的選擇，不是 Transaction 在概念上一定需要多台伺服器。

Replica set 有一個機制叫 **oplog（操作紀錄）**：Primary 把每一筆寫入記錄下來，Secondary 讀這份紀錄來同步。MongoDB 的多文件 Transaction 建立在這套機制上。單機模式（standalone）沒有 oplog，所以不支援多文件 Transaction。

### 開發環境的做法

不需要真的開好幾台伺服器。可以把**單一台 MongoDB 設定成只有一個成員的 replica set**：它依然只有一台，但具備 oplog，就能使用 Transaction。

| 概念            | 目的                               | 比喻                                 |
| --------------- | ---------------------------------- | ------------------------------------ |
| **Replica set** | 伺服器掛了也不停機                 | 同一份資料存在好幾台電腦上，隨時同步 |
| **Transaction** | 多個步驟要嘛全部成功、要嘛全部不算 | 先在分支上改，確定沒問題才合併       |

## 在 shoply 的應用

- **目前（seed script）**：shoply 的 MongoDB 是單機模式，無法使用多文件 Transaction。seed script 用「**先準備並驗證好資料，再執行刪除**」來降低風險：`buildCategories()` 在 `deleteMany` 之前執行，資料有錯時會先丟出錯誤，資料庫不會被清空。但這擋不住**寫入階段**的失敗，例如 `insertMany` 本身出錯。seed 只在開發環境執行，這個風險可以接受。
- **之後（獨立庫存管理階段）**：扣庫存與建立訂單必須使用 Transaction。屆時會把 `compose.yaml` 的 MongoDB 改成單成員的 replica set。見 [專案計畫](../plan.md)。
