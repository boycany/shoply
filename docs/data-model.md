# 資料模型

## 建模原則

MongoDB 與關聯式資料庫的思考方式不同：**先想頁面怎麼讀取資料，再決定資料怎麼儲存**。

遇到兩種資料之間的關聯時，在兩種存法之間選擇：

|                  | 嵌入（embed）              | 參照（reference）              |
| ---------------- | -------------------------- | ------------------------------ |
| 做法             | 子資料直接放進父文件       | 只儲存另一份文件的 ID          |
| 讀取             | 查詢一次就拿到全部         | 需要再查一次，或使用 `$lookup` |
| 單獨查詢子資料   | 不方便                     | 方便                           |
| 被多處共用的資料 | 每處各存一份，更新容易遺漏 | 只存一份，改一處即可           |
| 子資料數量       | 適合有上限的               | 可以無限增加                   |

判斷時問三個問題：

1. 子資料是否總是跟父資料一起顯示？
2. 是否需要單獨查詢子資料？
3. 子資料是否被多個父資料共用？

## Collections

| Collection   | 內容                 |
| ------------ | -------------------- |
| `products`   | 商品，規格嵌入其中   |
| `categories` | 分類                 |
| `carts`      | 購物車，品項嵌入其中 |
| `pages`      | 首頁，區塊嵌入其中   |

前端紀錄的儲存方式待定。

## 需要翻譯的文字

```ts
type LocalizedText = Record<Locale, string>; // { 'zh-Hant': '曜石黑', en: 'Obsidian Black' }
```

兩種語言存在同一筆資料中，都是必填。API 只回傳其中一種語言的字串。詳見 [ADR 0016](decisions/0016-multi-language-support.md)。

seed 中以 `text('曜石黑', 'Obsidian Black')` 填寫；兩種語言相同的文字（例如 `128GB`）只寫一次。漏寫英文時 seed 會失敗。

## Product

```ts
interface Product {
  _id: string;
  name: LocalizedText;
  brand: string; // 品牌名稱不翻譯
  promoText: LocalizedText | null; // 促銷標語
  description: LocalizedText;
  highlights: LocalizedText[]; // 商品賣點，seed 中每個商品三條
  images: string[]; // 圖片的網址，見下方
  categoryId: string; // 參照 categories
  price: number; // 售價，等於最低的規格價格
  originalPrice: number | null; // 原價，用來顯示劃線價
  tags: ProductTag[]; // 折價券、快速到貨等標籤
  variants: Variant[]; // 嵌入
  rating: number;
  reviewCount: number;
  soldCount: number;
  createdAt: string; // 依「最新」排序時使用
}

interface ProductTag {
  type: string; // 標籤種類清單待定
  label: LocalizedText;
}

interface Variant {
  sku: string; // 例如 "p001-black"
  options: Record<string, LocalizedText>; // key 固定用英文，例如 color、capacity
  price?: number; // 規格有不同價格時填寫，未填則使用 Product.price
  stock: number;
}
```

### 規格嵌入商品

規格總是與商品一起顯示、不需要單獨查詢、也不會被其他商品共用，因此嵌入商品文件。詳見 [ADR 0003](decisions/0003-embed-variants-in-product.md)。

每個規格是「一種選項組合」，例如「黑色 128G」與「黑色 256G」是兩筆，各有自己的 sku、價格與庫存。前端顯示選項按鈕時，從 `variants` 的 `options` 整理出選項群組。

`Product.price` 必須等於**最低的規格價格**：商品卡片顯示「NT$890 起」，列表依 `Product.price` 排序，兩者不一致時看起來會像排錯。seed 會檢查這條規則。

### 圖片放在前端

`images` 與首頁區塊的 `imageUrl` 儲存的是路徑，例如 `/images/products/headphones-1.webp`，沒有網域。檔案在 `apps/web/public/images/`，和網站一起部署，所以開發、預覽與正式環境都不用修改資料。之後換成圖片服務時，只要改成完整的網址，API 與前端都不受影響。

照片來自 Unsplash，每種商品三張，同種商品共用。來源、裁切的尺寸與壓縮的程度記錄在 `apps/web/scripts/download-images.mjs`；seed 的測試會檢查每個檔案都存在。

### 分類以 ID 參照

一個分類會被大量商品共用，分類改名時只需更新 `categories` 中的一筆，因此商品只儲存 `categoryId`。

## Category

```ts
interface Category {
  _id: string;
  name: LocalizedText;
  parentId: string | null; // 上一層分類；最上層為 null
  ancestors: string[]; // 由上而下的所有祖先分類 ID
}
```

範例（`name` 只列出中文）：

```json
{ "_id": "c-3c",       "name": "3C 家電",  "parentId": null,   "ancestors": [] }
{ "_id": "c-av",       "name": "影音設備", "parentId": "c-3c", "ancestors": ["c-3c"] }
{ "_id": "c-earphone", "name": "耳機",     "parentId": "c-av", "ancestors": ["c-3c", "c-av"] }
```

兩個欄位各有用途：

| 欄位        | 用途                                         | 查詢方式                                                        |
| ----------- | -------------------------------------------- | --------------------------------------------------------------- |
| `parentId`  | 列出某分類的直接子分類，例如導覽列的下拉選單 | `{ parentId: "c-3c" }`                                          |
| `ancestors` | 麵包屑導覽                                   | `{ _id: { $in: ancestors } }`，查詢一次                         |
| `ancestors` | 列出某大分類底下所有商品                     | 先查 `{ ancestors: "c-3c" }` 取得所有子分類，再查這些分類的商品 |

詳見 [ADR 0004](decisions/0004-category-parent-and-ancestors.md)。

## Cart

```ts
interface Cart {
  _id: string; // 存在訪客的 cookie 中
  items: CartItem[]; // 嵌入
  updatedAt: Date; // TTL 索引：14 天沒有修改就由 MongoDB 刪除
}

interface CartItem {
  productId: string;
  sku: string; // 指向商品中的某個規格；同一購物車內不重複
  quantity: number;
  priceWhenAdded: number; // 只用來提示價格變動，不用於計算金額
}
```

### 價格規則

- **金額一律以商品目前的價格計算。** 購物車不是承諾，價格以結帳當下為準。詳見 [ADR 0005](decisions/0005-cart-uses-current-price.md)。
- `priceWhenAdded` 只用來在購物車頁面提示「價格已變動」。
- 同一規格再次加入購物車時，數量累加，`priceWhenAdded` 更新為當下價格。

### 顯示購物車時要處理的情況

| 情況           | 處理方式                                       |
| -------------- | ---------------------------------------------- |
| 價格變動       | 以目前價格顯示與計算，並提示價格已變動         |
| 庫存不足、售完 | 品項標示為無法購買，不計入件數與小計           |
| 商品下架或刪除 | 品項顯示「此商品已下架」，不影響購物車其他內容 |

## HomePage

```ts
interface HomePage {
  _id: 'home'; // 整個 collection 只有這一筆
  sections: HomeSection[]; // 嵌入，依顯示的順序
}

type HomeSection = { _id: string } & (
  | { type: 'carousel'; slides: Slide[] }
  | {
      type: 'product-row';
      title: LocalizedText;
      sort: SortOption;
      categoryId: string | null;
      limit: number;
    }
  | { type: 'promo'; title: LocalizedText; text: LocalizedText; imageUrl: string; link: HomeLink }
  | { type: 'recently-viewed'; title: LocalizedText }
  | { type: 'recommendations'; title: LocalizedText }
);

interface Slide {
  _id: string;
  title: LocalizedText;
  text: LocalizedText;
  imageUrl: string;
  link: HomeLink;
}

interface HomeLink {
  label: LocalizedText;
  target: 'category' | 'product';
  targetId: string; // 分類或商品的 ID，不是網址
}
```

- **所有區塊嵌入同一筆文件**：總是一起讀取，數量有限，調整順序時只需要寫入一次。
- **每種區塊的欄位不同**，以 Mongoose 的 discriminator 處理：`type` 決定用哪一個 schema 檢查其他欄位。
- **商品列不儲存商品 ID，而是儲存條件**（排序、分類、數量），內容會跟著銷量與新品自動更新。
- **連結儲存目標，不儲存網址**：分類頁的網址是前端的事，之後改網址時不必修改資料。

seed 會檢查連結的分類與商品存在、文字都有翻譯。詳見 [ADR 0022](decisions/0022-home-page.md)。

## 資料庫欄位與 API 欄位

資料庫的主鍵是 `_id`，API 回傳時由後端轉換為 `id`。前端只會看到 `id`，也只用 `id` 呼叫 API。詳見 [ADR 0007](decisions/0007-expose-id-not-mongo-id.md)。
