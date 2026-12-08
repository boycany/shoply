# 0010. 統一使用 ESLint 與 Prettier，並在 commit 前自動檢查

- 狀態：已採用
- 日期：2026-12-08

## 背景

專案建立初期，三個 workspace 的程式碼品質工具各不相同：

| Workspace               | Linter | Prettier 設定                 |
| ----------------------- | ------ | ----------------------------- |
| `apps/web`              | 沒有   | 行寬 100、單引號              |
| `apps/api`              | oxlint | 預設行寬 80、單引號           |
| `packages/shared-types` | 沒有   | 沒有，實際為 4 格縮排、雙引號 |

同一個 repo 裡並存三種格式，也沒有工具強制 repo 的邊界，例如 `shared-types` 不能依賴任何框架。

## 決定

- **Linter 統一使用 ESLint**，整個 repo 共用根目錄的一份 `eslint.config.mjs`：
  - 所有檔案套用 JavaScript 與 typescript-eslint 的推薦規則。
  - TypeScript 檔案另外開啟三條需要型別資訊的 Promise 規則：`no-floating-promises`、`no-misused-promises`、`await-thenable`。
  - `apps/web` 套用 angular-eslint 的 TypeScript、模板與無障礙規則。
  - 以 `no-restricted-imports` 強制 repo 邊界：`shared-types` 不引用任何外部套件；兩個 app 只能透過 `@shoply/shared-types` 共用程式碼，不能互相引用原始碼。
  - 最後套用 `eslint-config-prettier`，關閉與 Prettier 衝突的格式規則。
- **Prettier 統一在根目錄設定**：行寬 100、單引號，HTML 以 Angular 解析。第三方 skills 與編譯產物不格式化。
- **commit 前自動檢查**：以 husky 加上 lint-staged，對 staged 的檔案執行 ESLint 與 Prettier。測試不在 pre-commit 執行，留給 CI。

## 理由

- **一套工具、一份設定**：規則集中在根目錄，不需要分別維護。
- **angular-eslint 能檢查 Angular 模板**，例如 selector 前綴與無障礙規則；這是 oxlint 做不到的。
- **以工具強制邊界**：`no-restricted-imports` 讓 `AGENTS.md` 中的邊界規則不只是文字約定。開發者在 mocking-momoshop 中已用 ESLint 強制資料夾的依賴方向，可以沿用經驗。
- **commit 前自動檢查**讓格式與 lint 問題在進入 repo 前就被修正或擋下；lint-staged 只檢查 staged 的檔案，速度快。

## 代價

- **ESLint 比 oxlint 慢**，最慢的是需要型別資訊的規則，因為要先啟動 TypeScript 的型別分析。以目前的規模，檢查整個 repo 約 4 秒，影響不大。
- **flat config 中，同一條規則出現在多個區塊時，後面的區塊會整個取代前面的設定**，不會合併。`no-restricted-imports` 的共用規則因此抽成常數，在各 app 的區塊中展開。
- pre-commit hook 會讓每次 commit 多花幾秒。

## 替代方案

- **全部使用 oxlint**：速度最快，但無法檢查 Angular 模板，前端最需要的部分反而檢查不到。
- **web 使用 ESLint、api 使用 oxlint**：各自使用最適合的工具，但要維護兩套工具與設定方式。

## 重新評估的條件

當專案規模成長到 lint 時間明顯影響開發或 CI 時，先量測實際花費的時間，再評估是否改用 oxlint。
